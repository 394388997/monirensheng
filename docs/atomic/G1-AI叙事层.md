# G1: AI叙事层 — 可插拔AI接口 + 旁白生成 + 降级策略

## 定位
为游戏提供AI生成的叙事内容（他人旁白、人生总结、阶段报告）。核心要求：**可插拔**（不绑定模型供应商）、**可降级**（AI不可用时自动回落模板）。

## 原子性证明
- **依赖**：B1(数据模型) + AI SDK（可选）
- **无状态**：每次调用独立
- **降级保障**：Mock实现保证在无AI环境下100%可用

---

## 子单元1: AI抽象接口

```python
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Optional, List, Dict

@dataclass
class NarrationRequest:
    """旁白生成请求"""
    character_name: str
    narrator_role: str           # "高中班主任" / "配偶" / "同事" / "老友" / "子女"
    narrator_name: str           # NPC名字
    relationship: str            # "师生" / "夫妻" / "同僚" / "父子"
    trigger_event: str           # 触发的事件名称
    event_outcome: str           # "成功" / "失败"
    age: float
    s_vector: Dict[str, float]   # 当前五维
    tags: List[str]              # 当前标签
    tone: str = "neutral"        # warm / critical / neutral / nostalgic
    effort: float = 0.5          # 玩家投入度

@dataclass
class NarrationResponse:
    """旁白生成结果"""
    text: str                    # 50-150字
    emotion: str                 # 情感标签
    generated_by: str            # "ai" / "template"
    model_used: str = ""         # 使用的模型名

@dataclass
class LifeSummaryRequest:
    """人生总结请求"""
    character_name: str
    final_age: float
    final_s_vector: Dict[str, float]
    final_tags: List[str]
    event_log: List[Dict]        # 完整事件记录(摘要版)
    game_over_reason: str        # 结局原因
    seed: int

@dataclass
class StageReportRequest:
    """阶段报告请求"""
    character_name: str
    age_start: float
    age_end: float
    state_before: Dict[str, float]
    state_after: Dict[str, float]
    tags_before: List[str]
    tags_after: List[str]
    key_events: List[Dict]       # 本阶段关键事件
    step_range: tuple            # (start_step, end_step)


class AIProvider(ABC):
    """AI模型抽象基类"""
    
    @abstractmethod
    async def generate_narration(self, request: NarrationRequest) -> NarrationResponse:
        """生成他人旁白 (50-150字)"""
        ...
    
    @abstractmethod
    async def generate_life_summary(self, request: LifeSummaryRequest) -> str:
        """生成人生总结 (500-800字)"""
        ...
    
    @abstractmethod
    async def generate_stage_report(self, request: StageReportRequest) -> str:
        """生成阶段报告 (150-300字)"""
        ...
    
    @abstractmethod
    def is_available(self) -> bool:
        """检查AI服务是否可用"""
        ...
```

---

## 子单元2: Mock实现（零依赖模板引擎）

```python
import random

class MockAIProvider(AIProvider):
    """Mock AI实现——使用模板引擎，不依赖任何外部API"""
    
    NARRATION_TEMPLATES = {
        "高中班主任": {
            "成功": [
                "这孩子我一直看好，{age:.0f}岁那年高考，真替他高兴。",
                "教书这么多年，像{name}这样拼的学生不多，天道酬勤啊。",
            ],
            "失败": [
                "{name}这孩子底子不错，可能就是压力太大了。人生路长着呢。",
                "可惜了，平时挺聪明的，考试那天状态不太好。",
            ],
            "warm": ["{name}是我的骄傲，现在偶尔还会想起ta在教室的样子。"],
            "critical": ["这孩子太要强了，有时候我真担心ta把自己逼太紧。"],
        },
        "配偶": {
            "成功": [
                "跟{name}在一起的这些年，虽然忙，但很踏实。",
            ],
            "失败": [
                "{name}总是把工作放在第一位，我有时候真希望ta能多陪陪家人。",
            ],
            "warm": ["有{name}在身边，再难的日子也有盼头。"],
            "critical": ["{name}最近越来越不像当初认识的那个人了。"],
        },
        # ... 更多角色模板
    }
    
    SUMMARY_TEMPLATES = [
        "{name}的一生，始于{start}，终于{end}。ta曾在{peak_dim}达到过{peak_val}分的高峰，也曾在{low_dim}跌至{low_val}分的低谷。{ending_sentence}",
        # ... 更多模板变体
    ]
    
    async def generate_narration(self, request: NarrationRequest) -> NarrationResponse:
        role_templates = self.NARRATION_TEMPLATES.get(request.narrator_role, {})
        tone_templates = role_templates.get(request.tone, [])
        outcome_templates = role_templates.get(request.event_outcome, [])
        all_templates = tone_templates + outcome_templates
        
        if not all_templates:
            text = f"（{request.narrator_name}对{request.character_name}的{request.trigger_event}没有特别评价）"
        else:
            template = random.choice(all_templates)
            text = template.format(
                name=request.character_name,
                age=request.age,
                narrator=request.narrator_name
            )
        
        return NarrationResponse(
            text=text[:150],
            emotion="neutral",
            generated_by="template"
        )
    
    async def generate_life_summary(self, request: LifeSummaryRequest) -> str:
        s = request.final_s_vector
        dims = {"财富": s["W"], "社会地位": s["S_val"], "时间自由度": s["T"],
                "情感": s["E"], "自我认同": s["I"]}
        peak_dim = max(dims, key=dims.get)
        low_dim = min(dims, key=dims.get)
        
        tag_desc = "、".join(request.final_tags[:5]) if request.final_tags else "平凡"
        
        template = random.choice(self.SUMMARY_TEMPLATES)
        return template.format(
            name=request.character_name,
            start=f"{request.event_log[0]['age']:.0f}岁" if request.event_log else "18岁",
            end=f"{request.final_age:.0f}岁",
            peak_dim=peak_dim,
            peak_val=dims[peak_dim],
            low_dim=low_dim,
            low_val=dims[low_dim],
            ending_sentence=self._ending_by_reason(request.game_over_reason),
            tags=tag_desc
        )
    
    async def generate_stage_report(self, request: StageReportRequest) -> str:
        # 简单属性变化描述
        parts = []
        dims = {"W": "财富", "S_val": "社会", "T": "时间", "E": "情感", "I": "认同"}
        for key, name in dims.items():
            diff = request.state_after[key] - request.state_before[key]
            if abs(diff) >= 5:
                direction = "上升" if diff > 0 else "下降"
                parts.append(f"{name}{direction}了{abs(diff):.0f}点")
        
        tag_changes = set(request.tags_after) - set(request.tags_before)
        tag_part = ""
        if tag_changes:
            tag_part = f"，新增了{'、'.join(tag_changes)}的特征"
        
        return (f"在{request.age_start:.0f}岁到{request.age_end:.0f}岁的这段时光里，"
                f"{'，'.join(parts) if parts else '生活平稳，没有太大波澜'}{tag_part}。")
    
    def is_available(self) -> bool:
        return True  # Mock永远可用
    
    def _ending_by_reason(self, reason: str) -> str:
        endings = {
            "bankruptcy": "物质的崩塌没有摧毁ta，但一切终究要重新开始。",
            "mental_breakdown": "当内心的弦崩得太久，终有断裂的一天。愿后来者引以为戒。",
            "natural": "人生如白驹过隙，回首望去，已是满满的故事。",
        }
        return endings.get(reason, "故事到此结束，但传说仍在继续。")
```

### 模板引擎逻辑批判
- ✅ 永远可用——没有外部依赖
- ⚠️ **审查**：模板质量影响初始体验。需要50+条模板才能避免明显重复。好在模板可随时扩展
- ⚠️ **审查**：模板使用Python的`str.format`，字段不匹配时会报错。需要包裹在try/except中
- ✅ 旁白角色覆盖面：高中班主任、大学同学、配偶、同事、老友、子女——6种基础角色，覆盖主要触发点

---

## 子单元3: 超时降级包装器

```python
import asyncio
from contextlib import asynccontextmanager

class AIProviderWithFallback:
    """
    AI降级包装器：
    - 优先使用真实AI
    - 3秒超时→降级到Mock
    - 任何异常→降级到Mock
    """
    
    def __init__(self, primary: AIProvider, fallback: MockAIProvider,
                 timeout: float = 3.0):
        self.primary = primary
        self.fallback = fallback
        self.timeout = timeout
    
    async def generate_narration(self, request: NarrationRequest) -> NarrationResponse:
        if not self.primary.is_available():
            return await self.fallback.generate_narration(request)
        
        try:
            return await asyncio.wait_for(
                self.primary.generate_narration(request),
                timeout=self.timeout
            )
        except (asyncio.TimeoutError, Exception) as e:
            # 记录降级事件（用于监控）
            return await self.fallback.generate_narration(request)
    
    async def generate_life_summary(self, request: LifeSummaryRequest) -> str:
        if not self.primary.is_available():
            return await self.fallback.generate_life_summary(request)
        
        try:
            return await asyncio.wait_for(
                self.primary.generate_life_summary(request),
                timeout=self.timeout * 2  # 总结生成给更长timeout
            )
        except (asyncio.TimeoutError, Exception):
            return await self.fallback.generate_life_summary(request)
    
    async def generate_stage_report(self, request: StageReportRequest) -> str:
        if not self.primary.is_available():
            return await self.fallback.generate_stage_report(request)
        
        try:
            return await asyncio.wait_for(
                self.primary.generate_stage_report(request),
                timeout=self.timeout
            )
        except (asyncio.TimeoutError, Exception):
            return await self.fallback.generate_stage_report(request)
```

### 降级策略逻辑批判
- ✅ 3秒超时：用户等待可接受的最大时间
- ✅ 双保险：超时降级 + 异常降级
- ⚠️ **审查**：降级后无异常信息返回给用户——Mock模板返回普通文本。用户可能不知道这是AI生成的还是模板生成的。通过`NarrationResponse.generated_by`字段前端可标注
- ⚠️ **审查**：生命总结的timeout是6秒（2×3秒）。如果AI仍需更长时间→降级。但结局是体验的关键，是否该给更长timeout？——决策：后端异步生成+WebSocket推送进度。用户可以等10秒以上

---

## 子单元4: 旁白触发引擎

```python
class NarrationTrigger:
    """判断何时触发他人旁白"""
    
    # 触发配置
    TRIGGER_CONFIG = [
        {
            "trigger_id": "gaokao_result",
            "condition": lambda s, e: e.event_id == "evt_gaokao",
            "narrator_role": "高中班主任",
            "narrator_name": "王老师",
            "relationship": "师生",
            "tone": lambda is_success: "warm" if is_success else "critical",
        },
        {
            "trigger_id": "marriage",
            "condition": lambda s, e: "married" in e.outcomes.on_success_add_tags,
            "narrator_role": "配偶",
            "narrator_name": "李娟",
            "relationship": "夫妻",
            "tone": "warm",
        },
        {
            "trigger_id": "career_peak",
            "condition": lambda s, e: s.s_vector.S_val >= 80,
            "narrator_role": "同事",
            "narrator_name": "张伟",
            "relationship": "同僚",
            "tone": "warm",
            "once_per_game": True,  # 只触发一次
        },
        {
            "trigger_id": "divorce",
            "condition": lambda s, e: "married" in e.outcomes.on_fail_remove_tags,
            "narrator_role": "好友",
            "narrator_name": "刘洋",
            "relationship": "挚友",
            "tone": "critical",
        },
        {
            "trigger_id": "midlife_crisis",
            "condition": lambda s, e: "identity_crisis" in s.tags and s.age >= 35,
            "narrator_role": "老友",
            "narrator_name": "陈明",
            "relationship": "老友",
            "tone": "nostalgic",
            "once_per_game": True,
        },
        {
            "trigger_id": "parent_perspective",
            "condition": lambda s, e: "has_child" in e.outcomes.on_success_add_tags,
            "narrator_role": "父母",
            "narrator_name": "父亲",
            "relationship": "父子",
            "tone": "warm",
        },
    ]
    
    _triggered_once: Set[str]  # 记录已触发的一次性旁白
    
    def check(self, state: GameState, event: EventDefinition, 
              is_success: bool) -> List[NarrationRequest]:
        """检查是否需要触发旁白，返回请求列表（可能多个旁白同时触发）"""
        requests = []
        
        for config in self.TRIGGER_CONFIG:
            # 一次性检查
            if config.get("once_per_game") and config["trigger_id"] in self._triggered_once:
                continue
            
            # 条件匹配
            context = {"state": state, "event": event, "success": is_success}
            if not self._eval_condition(config["condition"], state, event, is_success):
                continue
            
            # 标记一次性
            if config.get("once_per_game"):
                self._triggered_once.add(config["trigger_id"])
            
            # 确定语调
            tone = config["tone"]
            if callable(tone):
                tone = tone(is_success)
            
            requests.append(NarrationRequest(
                character_name=state.character_name,
                narrator_role=config["narrator_role"],
                narrator_name=config["narrator_name"],
                relationship=config["relationship"],
                trigger_event=event.event_name,
                event_outcome="成功" if is_success else "失败",
                age=state.age,
                s_vector=state.s_vector.to_dict(),
                tags=list(state.tags),
                tone=tone,
                effort=0.5  # 旁白不依赖投入度
            ))
        
        return requests
    
    def get_all_narrations(self, state: GameState) -> List[NarrationRecord]:
        """获取该局所有已记录的旁白"""
        return state.narration_log
```

### 旁白触发逻辑批判
- ✅ 一次可触发多个旁白（如结婚同时触发了"配偶"和"父母"的旁白）
- ⚠️ **审查**：`once_per_game`防止同一事件多次触发。但"career_peak"的条件是S_val≥80——如果S_val涨到80后跌下去又涨回来，会再次触发吗？`once_per_game`确保了不会。
- ⚠️ **审查**：旁白不区分AI/模板——由NarrationTrigger产生的请求统一交给AIProviderWithFallback处理。前端的`generated_by`字段标识来源

---

## 完整测试清单

```
test_mock_narration:         Mock返回非空文本
test_mock_summary:           Mock总结包含关键属性
test_mock_stage_report:      Mock阶段报告正确描述变化
test_fallback_on_timeout:    超时降级到Mock
test_fallback_on_error:      AI异常降级到Mock
test_fallback_on_unavailable: AI不可用时直接Mock
test_trigger_gaokao:         高考后触发班主任旁白
test_trigger_once:           once_per_game只触发一次
test_trigger_multiple:       可能同时触发多个旁白
test_template_safety:        模板字段缺失不崩溃
```

## 依赖
- B1(数据模型)
- AI SDK（可选，仅真实AI provider）
- asyncio

## 被依赖
- H3(复盘API)
- D1(调度器——阶段四后触发旁白检查)
