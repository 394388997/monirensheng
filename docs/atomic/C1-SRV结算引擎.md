# C1: SRV+ 核心结算引擎 — 10步闭环原子分解

## 定位
引擎的核心。接收一个事件+投入度，输出新状态+回忆记录。**唯一有权修改属性存档的模块**。

## 原子性证明
- **依赖**：A1(数学函数) + A2(随机数) + B1(数据模型)
- **无IO依赖**：纯计算，不读文件不写数据库
- **确定性**：给定相同输入+相同RNG状态，输出完全确定

---

## 引擎总入口

```python
class SRVEngine:
    def __init__(self, rng: "LayeredRandom"):
        self.rng = rng
    
    def settle(self, state: GameState, event: EventDefinition, 
               effort: float, step: int) -> SettlementResult:
        """
        完整结算闭环 Step0~10
        
        Args:
            state: 当前游戏状态（含S_vector, age, tags等）
            event: 选中的事件定义
            effort: 玩家投入度 e ∈ [0.1, 1.0]
            step: 当前步数
        
        Returns:
            SettlementResult: 包含新状态、回忆记录、是否GameOver、旁白触发标记
        """
```

---

## 逐步分解与逻辑批判

### Step 0: 时间推进

```python
def _step0_time_advance(self, state: GameState, event: EventDefinition):
    """时间推进：年龄增加"""
    state.age += event.mechanics.time_cost_years  # 若字段缺省则为0
    # 同时推进life_stage检查
    state.life_stage = self._determine_life_stage(state.age)
```

#### 逻辑批判
- ✅ 简单无歧义
- ⚠️ **审查问题**：如果time_cost_years=0（即无时间消耗事件如软性天意），年龄不增长——这符合设计
- ⚠️ **审查问题**：life_stage的自动判定规则需要明确：
  ```python
  def _determine_life_stage(self, age: float) -> LifeStage:
      if age < 18: return LifeStage.GAOKAO_PREP
      elif age < 22: return LifeStage.UNIVERSITY
      elif age < 28: return LifeStage.EARLY_CAREER
      elif age < 40: return LifeStage.MID_CAREER
      elif age < 55: return LifeStage.LATE_CAREER
      else: return LifeStage.RETIREMENT
  ```
- ⚠️ **但事件可以覆盖**：事件的 `outcomes.on_success_set_life_stage` 可以强制设置life_stage（如毕业事件设置UNIVERSITY→EARLY_CAREER）

---

### Step 1: 命运掷骰

```python
def _step1_fate_dice(self, event: EventDefinition, effort: float, step: int) -> bool:
    """命运掷骰：判定事件成功/失败"""
    rate = min(
        event.mechanics.success_cap,
        event.mechanics.base_success_rate + event.mechanics.effort_bonus_max * math.sqrt(effort)
    )
    is_success = self.rng.chance("fate_dice", step, rate)
    return is_success, rate
```

#### 逻辑批判
- ✅ sqrt(e) 确保投入度边际递减：从0.1到0.5提升很大，从0.5到1.0提升有限
- ✅ success_cap 封顶防止100%成功率，保留不确定性
- ⚠️ **审查**：rate的计算没有考虑当前属性状态。例如一个I(认同)很低的人，成功率是否应该受影响？——当前设计不在Step1考虑，而是通过Step2的代价放大间接体现。这是设计选择，不是缺陷
- ⚠️ **审查**：base_success_rate=0.4, bonus_max=0.25, e=1.0时 rate=min(cap,0.4+0.25)=0.65。人生不如意十之八九，65%最高成功率合理

---

### Step 2: 结算强制代价（先扣）

```python
def _step2_force_cost(self, s_current: SVector, event: EventDefinition, 
                      effort: float) -> SVector:
    """结算强制代价：使用当前状态计算，先扣"""
    s_temp = s_current.clone()
    for dim, raw_cost in event.mechanics.cost.items():
        # raw_cost是负值（如-12）
        actual = raw_cost * M_cost(effort) * V(getattr(s_current, dim))
        setattr(s_temp, dim, getattr(s_temp, dim) + actual)
    return s_temp  # 允许临时超限
```

#### 逻辑批判
- ✅ 使用s_current（而非s_temp）的V(x)是正确的——用"扣之前"的状态评估脆弱度
- ✅ 允许临时超限：s_temp可能低于0或高于100，Step5会统一钳制
- ⚠️ **审查**：如果cost为空（纯正面事件），s_temp = s_current。这是OK的——不是所有事都有代价
- ⚠️ **边界测试**：如果s_current.W=5, cost.W=-10, V(5)=1.86, M_cost(1.0)=1.5, actual=-10×1.5×1.86=-27.9, s_temp.W=5-27.9=-22.9。钳制后W=0。这可能导致Step8崩盘判定触发——正确，这正是"雪上加霜"机制

---

### Step 3: 结算事件结果

```python
def _step3_event_outcome(self, s_temp: SVector, event: EventDefinition,
                         effort: float, is_success: bool) -> SVector:
    """结算事件结果：基于s_temp（已扣代价）"""
    s_result = s_temp.clone()
    
    if is_success:
        yield_map = event.mechanics.yield_on_success
        for dim, raw_yield in yield_map.items():
            actual = raw_yield * M_yield(effort) * R(getattr(s_temp, dim))
            setattr(s_result, dim, getattr(s_result, dim) + actual)
    else:
        yield_map = event.mechanics.yield_on_fail
        for dim, raw_penalty in yield_map.items():
            # 注意：失败时使用 M_cost（而非M_yield）和 V（而非R）
            actual = raw_penalty * M_cost(effort) * V(getattr(s_temp, dim))
            setattr(s_result, dim, getattr(s_result, dim) + actual)
    
    return s_result
```

#### 逻辑批判
- ✅ 成功用R(x)（收益阻力），失败用V(x)（损耗脆弱度）——语义完全对应
- ✅ 成功用M_yield，失败用M_cost——拼命成功收益高，拼命失败代价更大
- ⚠️ **关键审查**：yield_on_fail中的raw_penalty通常是负值（惩罚）。但M_cost和V都>0，所以actual仍为负值。正确
- ⚠️ **遗漏检查**：yield_on_fail中可能有正值的dim吗（塞翁失马）？——设计上可以，例如"创业失败"可能让你I(认同)下降但S_val上升（获得经验/人脉）。需要确认raw值的正负是事件作者的责任
- ⚠️ **边界测试**：yield_on_success为空时（纯代价无收益的事件），直接跳过，s_result=s_temp。这存在于危机事件中——你只能减少损失

---

### Step 4: 全局场修正 — 岁月侵蚀 + 木桶连带

```python
def _step4_global_field(self, s_result: SVector, age: float) -> SVector:
    """全局场修正：岁月侵蚀 + 木桶连带"""
    
    # 4a. 岁月侵蚀
    # T, E, I 基础年衰减
    base_decay = 0.5  # 每步(0.4年)的基础衰减
    for dim in ["T", "E", "I"]:
        decay = base_decay * (1 + age / 100)
        setattr(s_result, dim, getattr(s_result, dim) - decay)
    
    # W 通胀侵蚀（固定比例，不叠加年龄系数）
    s_result.W -= s_result.W * 0.02
    
    # S_val 不衰减
    
    # 4b. 木桶连带
    if s_result.T < 20:
        s_result.E -= (20 - s_result.T) * 0.3
    if s_result.I < 15:
        s_result.T -= (15 - s_result.I) * 0.2
    if s_result.E < 15:
        s_result.I -= (15 - s_result.E) * 0.15
    
    return s_result  # 注意：此时可能大量维度<0
```

#### 逻辑批判
- ✅ 年龄越大衰减越快（age/100项）
- ⚠️ **审查问题**：base_decay=0.5/步（每0.4年）。这意味着一年的衰减约1.25。从18岁到60岁（42年=105步），累计侵蚀约105×0.5×(1+39/100)=105×0.5×1.39=73点。这意味着不积极经营的话，属性会自然跌到很低——**这是设计意图**：人生如逆水行舟
- ⚠️ **审查问题**：通胀2%/步（每0.4年）。一年通胀约5%。这意味着如果不赚钱，42年财富缩水到约(0.98)^105=12%。——这个通胀率偏高，但强化了"必须不断赚钱"的紧迫感。可配置化
- ⚠️ **木桶连带顺序**：如果T<20导致E下降，然后E<15又导致I下降——**连锁反应**。先判断T再判断E再判断I的顺序是合理的：时间不足→情感受损→自我怀疑。但不能循环（I<15→T下降→T可能更低→E再降...）。当前设计没有循环——I→T的连带之后不重新检查T→E。**需要在实现中明确只执行一轮**，否则有无限循环风险
- ⚠️ **关键问题**：木桶连带中的属性变化用的应该是S_result的当前值（已被岁月侵蚀修改），这是正确的

---

### Step 5: 硬钳制

```python
def _step5_hard_clamp(self, s_result: SVector) -> SVector:
    """硬钳制：[0, 100]"""
    for dim in ["W", "S_val", "T", "E", "I"]:
        v = getattr(s_result, dim)
        setattr(s_result, dim, max(0.0, min(100.0, v)))
    return s_result
```

#### 逻辑批判
- ✅ 最简单、最没有歧义的步骤
- ⚠️ **位置审查**：钳制在Step4之后Step6之前。这意味着：
  - Step4的岁月侵蚀可能导致负值→在此被钳制
  - Step6会在钳制后的值基础上恢复——但如果钳制前已经为0，钳制后为0，恢复从0开始。这是正确的

---

### Step 6: 自然时间恢复

```python
def _step6_natural_recovery(self, s_final: SVector, tags: Set[str]) -> SVector:
    """自然时间恢复（双轨制核心）"""
    t_recovery_base = 2.0
    workaholic_penalty = 0.5 if "workaholic" in tags else 0
    balanced_bonus = 1.0 if "balanced_life" in tags else 0
    t_recovery = t_recovery_base * (1 - workaholic_penalty + balanced_bonus)
    
    s_final.T = max(0.0, min(100.0, s_final.T + t_recovery))
    return s_final
```

#### 逻辑批判
- ✅ 使用**已有**标签(上一步产生的)，而非本步可能产生的新标签。这是故意的滞后效应——行为改变后需要时间才能真正恢复
- ⚠️ **审查**：workaholic的惩罚系数0.5意味着T恢复减半，balanced_life的奖励1.0意味着恢复翻倍（2.0→3.0~4.0）。这两个标签互斥吗？不互斥——一个人可以同时有workaholic和balanced_life吗？逻辑上矛盾。但标签系统可能短暂共存：如果workaholic刚被移除而balanced_life刚被添加。此时 net = 1-0.5+1.0 = 1.5，恢复=3.0。这代表"刚脱离工作狂开始平衡生活"的过渡状态。**实际上合理**——不过需要在标签系统中确保两者不能长期共存
- ✅ T_recovery仅作用于T维度，其他维度不自然恢复——需要事件来修复

---

### Step 7: 标签涌现扫描

```python
def _step7_tag_emergence(self, s_final: SVector, state: GameState, 
                          event: EventDefinition, is_success: bool) -> Set[str]:
    """标签涌现扫描"""
    tags = state.tags.copy()
    
    # 基于属性阈值的标签
    tag_checks = [
        ("overworked", s_final.T < 25, s_final.T >= 40),
        ("burnout", s_final.T < 15 and state.consecutive_workaholic >= 2,
         s_final.T >= 30 and state.consecutive_rest >= 3),
        ("identity_crisis", s_final.I < 20, s_final.I >= 40 and state.consecutive_rest >= 2),
        ("lonely", s_final.E < 20, s_final.E >= 40),
    ]
    
    for tag_name, add_cond, remove_cond in tag_checks:
        if add_cond and tag_name not in tags:
            tags.add(tag_name)
        if remove_cond and tag_name in tags:
            tags.discard(tag_name)
    
    # 基于行为序列的标签
    # workaholic: 连续3次选择高强度工作事件
    if "高强度" in event.event_name or event.risk_level == "high":
        state.consecutive_workaholic += 1
        state.consecutive_rest = 0
    else:
        state.consecutive_workaholic = 0
        state.consecutive_rest += 1
    
    if state.consecutive_workaholic >= 3:
        tags.add("workaholic")
    if state.consecutive_rest >= 2 and "workaholic" in tags:
        tags.discard("workaholic")
    
    if state.consecutive_rest >= 3:
        tags.add("balanced_life")
    if state.consecutive_workaholic >= 1 and "balanced_life" in tags:
        tags.discard("balanced_life")
    
    # 事件指定的标签变更
    outcomes = event.outcomes
    if is_success:
        for t in outcomes.on_success_add_tags: tags.add(t)
        for t in outcomes.on_success_remove_tags: tags.discard(t)
    else:
        for t in outcomes.on_fail_add_tags: tags.add(t)
        for t in outcomes.on_fail_remove_tags: tags.discard(t)
    
    return tags
```

#### 逻辑批判
- ⚠️ **关键顺序审查**：Step7在Step6（恢复）之后执行。workaholic/balanced_life标签在什么时间点被检查？
  - Step6的恢复使用"旧"标签
  - Step7根据S_final和本步行为更新标签
  - 这种顺序造成**标签更新有一步延迟**——本步的行为要到下一步的Step6才影响恢复
  - 这是设计意图，不是缺陷
- ⚠️ **并发标签**：workaholic和balanced_life理论上互斥但短暂可能共存。审查发现：balanced_life在consecutive_rest>=3时添加，workaholic在consecutive_workaholic>=1时移除balanced_life。如果玩家正好走到rest=3→添加balanced_life，但workaholic还在（因为没走到workaholic移除条件consecutive_rest>=2）。此时balanced_life添加**后**马上检查workaholic移除条件（rest>=2成立），移除workaholic。但Step7的同一次执行中，balanced_life的添加发生在workaholic移除之前还是之后？——**取决于代码执行顺序**。需要确保：先处理行为计数→再检查添加条件→再检查移除条件
- ⚠️ **标签持久性**：`married`标签一旦添加，只在离婚事件时移除。但离婚事件在事件池中可能永远不被触发——已婚标签永远不会消失。这是否合理？——合理，结婚是永久状态
- ⚠️ **缺失的标签**：`employed`, `has_child`, `retired` 这些关键身份标签怎么产生？——应该通过事件outcomes添加

---

### Step 8: 崩盘红线判定

```python
@dataclass
class RedlineResult:
    game_over: bool
    reason: str = ""

def _step8_redline(self, s_final: SVector, step: int) -> RedlineResult:
    """崩盘红线判定"""
    # W < 5 → 破产风险
    if s_final.W < 5:
        p = (5 - s_final.W) / 10  # W=0→p=0.5, W=4→p=0.1
        if self.rng.chance("redline_dice", step, p):
            return RedlineResult(game_over=True, reason="bankruptcy")
    
    # I < 5 → 精神崩溃风险
    if s_final.I < 5:
        p = (5 - s_final.I) / 10
        if self.rng.chance("redline_dice", step, p):
            return RedlineResult(game_over=True, reason="mental_breakdown")
    
    return RedlineResult(game_over=False)
```

#### 逻辑批判
- ✅ 概率公式：W=4时p=0.1，W=0时p=0.5。属性越低越危险，但不会100%
- ⚠️ **逻辑问题**：如果W=0，每次步进都有50%概率GameOver。玩家可以苟很久（期望值2步），也可能下步就崩。这就是**赌命**——设计意图
- ⚠️ **遗漏**：崩盘判定只检查W和I。T=0, E=0, S_val=0不会直接导致GameOver——但会通过木桶连带影响其他维度。这是设计选择
- ⚠️ **GameOver导致流程终止**：一旦返回game_over=True，Step9和10不执行。本次结算的回忆记录不会被保存——**这是有意的**，结局不需要回忆记录，结局有专门的AI总结

---

### Step 9: 生成回忆记录

```python
def _step9_generate_record(self, state: GameState, event: EventDefinition,
                           effort: float, is_success: bool,
                           s_before: SVector, s_after: SVector) -> EventRecord:
    """生成回忆记录"""
    record = EventRecord.from_settlement(
        event_id=event.event_id,
        event_name=event.event_name,
        effort=effort,
        success=is_success,
        s_before=s_before,
        s_after=s_after,
        tags=state.tags,
        choice_template=event.choice_summary_template
    )
    record.age = state.age
    return record
```

#### 逻辑批判
- ✅ 最多20条——旧记录自动被清理（在state层面管理，见GameState模型）
- ⚠️ **审查**：s_before应保存结算前状态快照。这个快照在Step0开始前就应备份

---

### Step 10: 写入存档 → 由StateManager负责

这一步不在此模块——SRV引擎只输出新状态，不写任何持久化存储。

---

## 完整流程调用

```python
@dataclass
class SettlementResult:
    new_state: GameState
    record: EventRecord
    game_over: bool
    game_over_reason: str = ""
    should_trigger_narration: bool = False
    narration_context: Optional[Dict] = None

def settle(self, state: GameState, event: EventDefinition,
           effort: float, step: int) -> SettlementResult:
    
    # 克隆状态（结算前快照）
    s_before = state.s_vector.clone()
    tags_before = state.tags.copy()
    
    # Step 0: 时间推进
    self._step0_time_advance(state, event)
    
    # Step 1: 命运掷骰
    is_success, rate = self._step1_fate_dice(event, effort, step)
    
    # Step 2: 强制代价
    s_temp = self._step2_force_cost(state.s_vector, event, effort)
    
    # Step 3: 事件结果
    s_result = self._step3_event_outcome(s_temp, event, effort, is_success)
    
    # Step 4: 全局场修正
    s_result = self._step4_global_field(s_result, state.age)
    
    # Step 5: 硬钳制
    s_final = self._step5_hard_clamp(s_result)
    
    # Step 6: 自然恢复（使用旧标签）
    s_final = self._step6_natural_recovery(s_final, tags_before)
    
    # Step 7: 标签涌现（基于S_final和新行为）
    new_tags = self._step7_tag_emergence(s_final, state, event, is_success)
    state.tags = new_tags
    
    # Step 8: 崩盘判定
    redline = self._step8_redline(s_final, step)
    
    if redline.game_over:
        # GameOver → 不生成记录，直接返回
        state.s_vector = s_final
        state.phase = GamePhase.GAME_OVER
        return SettlementResult(
            new_state=state,
            record=None,
            game_over=True,
            game_over_reason=redline.reason
        )
    
    # Step 9: 生成回忆
    record = self._step9_generate_record(state, event, effort, is_success, s_before, s_final)
    state.event_log.insert(0, record)
    if len(state.event_log) > 20:
        state.event_log.pop()
    
    # 更新状态
    state.s_vector = s_final
    state.increment_step()
    
    # 是否需要触发AI旁白
    should_narrate = event.narration_trigger
    
    return SettlementResult(
        new_state=state,
        record=record,
        game_over=False,
        should_trigger_narration=should_narrate,
        narration_context={
            "event_id": event.event_id,
            "event_name": event.event_name,
            "is_success": is_success,
            "age": state.age,
            "s_final": s_final.to_dict(),
            "tags": list(new_tags),
            "effort": effort
        } if should_narrate else None
    )
```

---

## 逻辑闭合总评

| 步骤 | 闭合状态 | 风险点 |
|------|---------|--------|
| Step0 | ✅ 闭合 | — |
| Step1 | ✅ 闭合 | rate仅依赖事件定义+投入度，不参考属性 |
| Step2 | ✅ 闭合 | 使用s_current的V(x)，而非s_temp的 |
| Step3 | ✅ 闭合 | 成功用R+yield，失败用V+cost |
| Step4 | ✅ 闭合 | 木桶连带需确保单轮执行，不循环 |
| Step5 | ✅ 闭合 | — |
| Step6 | ✅ 闭合 | 使用旧标签，有一拍滞后 |
| Step7 | ⚠️ 需注意 | 添加/移除顺序依赖代码执行顺序 |
| Step8 | ✅ 闭合 | 只有W和I触发，概率式判定 |
| Step9 | ✅ 闭合 | — |
| Step10 | ✅ 闭合 | 由外部持久化 |

## 依赖
- A1(数学函数)
- A2(随机数生成器)
- B1(数据模型)

## 被依赖
- D1(调度器阶段四)
- H1(游戏API)
