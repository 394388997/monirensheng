# L2 · 后端引擎核心

> 加载：涉及 data_models / SRV 结算 / math_utils / random_gen / game_factory / ai_narration / progression。

## 文件

```
backend/engine/
├── data_models.py       ← Pydantic 数据结构
├── math_utils.py        ← 纯函数（无状态）
├── random_gen.py        ← 确定性随机数
├── srv_engine.py        ← 核心结算引擎（10 步）
├── game_factory.py      ← 状态机 + 存档 + 命运推送
├── ai_narration.py      ← AI 叙事（Mock 实现）
└── progression_engine.py ← tag 年龄自动推进
```

## 数据模型

### 枚举

| 枚举 | 值 | 用途 |
|------|---|------|
| `GamePhase` | INIT / GAOKAO / UNIVERSITY / MAIN_LOOP / GAME_OVER | 游戏阶段 |
| `LifeStage` | GAOKAO_PREP / UNIVERSITY / EARLY_CAREER / MID_CAREER / LATE_CAREER / RETIREMENT | 人生阶段 |
| `Intent` | CAREER(💼搏杀场) / FAMILY(🏠避风港) / SELF(🌌自留地) / RANDOM(🎲随波流) / PROMOTION(📈晋升积累) | 玩家意图 |
| `CritTier` | NONE / MINOR(2x) / MAJOR(4x) / PERFECT(8x) | 暴击层级 |

### SVector

```python
DIM_KEYS = ["W", "S_val", "T", "E", "I", "IQ"]
# W=财富 S_val=社会 T=时间 E=情感 I=认同 IQ=智商(静态,仅暴击判定)
# 范围 [0,100]，经 clamp_value() 钳制
```

### GameState
`s_vector`, `tags`, `age`, `phase`, `life_stage`, `education`, `career_level`, `intent`, `seed`, `step_count`, `event_history`, `triggered_once_events`

### EventDefinition & EventMechanics
- `EventDefinition`：event_id, event_name, pool, conditions (TriggerCondition), effects (EventMechanics), outcomes, narrative
- `EventMechanics`：s_requirements, yield_formula, cost_formula, dimension_weights
- `TriggerCondition`：age_range, tag_required, tag_forbidden, life_stage, s_vector_min/max

## 数学函数 (`math_utils.py`)

纯函数，无副作用，无随机：

| 函数 | 签名 | 说明 |
|------|------|------|
| `R(base, invest)` | `(float, float) → float` | 收益率 |
| `V(dim, invest)` | `(float, float) → float` | 维度变化量 |
| `M_yield(base, invest)` | `(float, float) → float` | 产出乘数 |
| `M_cost(base, invest)` | `(float, float) → float` | 消耗乘数 |
| `clamp_value(v)` | `(float) → float` | 钳制 [0,100] |
| `calculate_foresee_rate(...)` | → float | 预览成功率 |
| `calculate_crit_base_rate(...)` | → float | 暴击基础概率 |
| `calculate_crit_preview(...)` | → Dict | 暴击预览 |

## 随机数 (`random_gen.py`)

- **`SeededRandom(seed)`**：Python `random.Random(seed)`，确定性序列
- **`LayeredRandom(master_seed)`**：SeededRandom 之上叠加事件级/步骤级 seed 派生 → `derive(seed, event_id, step)`
- **禁止** `random.random()` 直接调用，必须走 LayeredRandom

## SRV 结算 (`srv_engine.py`)

10 步闭环：
1. 投入度校验 (s_requirements)
2. 维度权重
3. 基础收益率 R(base, invest)
4. 暴击判定 (IQ + 随机)
5. 各维度变化量 V(dim, invest) × crit
6. 消耗 M_cost
7. 产出 M_yield
8. 新状态应用 + clamp
9. 标签更新 (modifier_engine)
10. EventRecord 生成

输出：`SettlementResult(new_state, record, game_over, game_over_reason)`
预览：`calculate_foresee(state, event_def, invest, rng)` → `ForeseeResult`（不消耗随机）

## 状态机与存档 (`game_factory.py`)

- **`GameFactory`**：创建新游戏（初始化 SVector, seed, tags）
- **`SaveManager(db_path)`**：SQLite WAL，单表 `saves`：
  ```sql
  saves(game_id TEXT PK, character_name TEXT, seed INTEGER,
        state_json TEXT, created_at, updated_at, is_finished BOOL)
  ```
  `init_db()` `save()` `load()` `list_saves()` `delete()`
- **`FatePush`**：推送命运通知

## AI 叙事 (`ai_narration.py`)

- `AIProvider(ABC)` → `generate_narrative(context) → str`
- `MockAIProvider`：模板驱动（非 LLM）
- `AIProviderWithFallback`：主 + fallback 链
- `NarrationTrigger`：根据事件类型/状态变化触发

## 初始化流程 (`main.py` lifespan)

```
LayeredRandom(42) → EventSystem → CareerRegistry → FamilyRegistry
→ SocialRegistry → TagModifierEngine → ProgressionEngine
→ SRVEngine(modifier, progression) → TagManager → Scheduler
→ GameFactory → SaveManager → AIProvider
→ 注入 app.state
```
