"""
G1: AI叙事层 — 可插拔AI接口 + 旁白生成 + 降级策略
"""

import random
import asyncio
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Optional, List, Dict, Set

from backend.engine.data_models import GameState, EventDefinition, NarrationRecord


# ============================================================
# 请求/响应数据类
# ============================================================

@dataclass
class NarrationRequest:
    character_name: str
    narrator_role: str
    narrator_name: str
    relationship: str
    trigger_event: str
    event_outcome: str
    age: float
    s_vector: Dict[str, float]
    tags: List[str]
    tone: str = "neutral"
    effort: float = 0.5


@dataclass
class NarrationResponse:
    text: str
    emotion: str = "neutral"
    generated_by: str = "template"
    model_used: str = ""


@dataclass
class LifeSummaryRequest:
    character_name: str
    final_age: float
    final_s_vector: Dict[str, float]
    final_tags: List[str]
    event_log: List[Dict]
    game_over_reason: str
    seed: int


@dataclass
class StageReportRequest:
    character_name: str
    age_start: float
    age_end: float
    state_before: Dict[str, float]
    state_after: Dict[str, float]
    tags_before: List[str]
    tags_after: List[str]
    key_events: List[Dict]
    step_range: tuple


# ============================================================
# AI抽象接口
# ============================================================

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


# ============================================================
# Mock实现（模板引擎）
# ============================================================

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
            "warm": [
                "{name}是我的骄傲，现在偶尔还会想起ta在教室的样子。",
            ],
            "critical": [
                "这孩子太要强了，有时候我真担心ta把自己逼太紧。",
            ],
        },
        "配偶": {
            "成功": [
                "跟{name}在一起的这些年，虽然忙，但很踏实。",
            ],
            "失败": [
                "{name}总是把工作放在第一位，我有时候真希望ta能多陪陪家人。",
            ],
            "warm": [
                "有{name}在身边，再难的日子也有盼头。",
            ],
            "critical": [
                "{name}最近越来越不像当初认识的那个人了。",
            ],
        },
        "同事": {
            "成功": [
                "{name}是职场上的狠人，每次项目有ta在我就放心。",
                "不得不服{name}，专业能力是真的强。",
            ],
            "失败": [
                "职场就是这样，有时候不是你不够好，只是运气差了点。",
            ],
            "warm": [
                "共事多年，{name}不只是一个好同事，更是一个好朋友。",
            ],
            "critical": [
                "{name}太拼了，我总劝ta别把自己耗光了。",
            ],
        },
        "好友": {
            "成功": [
                "看着{name}一步步走到今天，真心为ta高兴。",
            ],
            "失败": [
                "有时候人生就是这样，起起落落的。{name}，我挺你。",
            ],
            "warm": [
                "这么多年友情，{name}始终是那个值得信赖的人。",
            ],
            "nostalgic": [
                "想起我们年轻的时候，那些日子真是最开心的时光。",
            ],
        },
        "父母": {
            "成功": [
                "我们家的{name}，从小就有出息。",
            ],
            "失败": [
                "不管怎样，{name}永远是我们最爱的孩子。",
            ],
            "warm": [
                "看着{name}长大成人，有了自己的生活，我们做父母的就放心了。",
            ],
        },
        "老友": {
            "warm": [
                "老朋友就像老酒，越陈越香。{name}啊，咱们认识这么多年了。",
            ],
            "nostalgic": [
                "回首往事，和{name}一起走过的岁月，真是人生最宝贵的财富。",
            ],
        },
        "子女": {
            "warm": [
                "爸爸/妈妈是我最敬重的人，从小到大，ta教会了我很多。",
            ],
            "critical": [
                "我知道爸爸/妈妈很忙，但我还是希望能多和ta待在一起。",
            ],
        },
        "邻居": {
            "warm": ["{name}是我们小区出了名的热心人，谁家有困难都愿意搭把手。"],
        },
        "学生家长": {
            "warm": ["{name}老师真的很负责，这学期孩子变化特别大。"],
        },
        "病人": {
            "warm": ["{name}医生是我见过最耐心的医生，真的很感激ta。"],
        },
    }

    SUMMARY_TEMPLATES = [
        (
            "{name}的人生，始于18岁那个夏天的选择。从{start_age:.0f}岁到{end_age:.0f}岁，"
            "ta用{event_count}个重要决定，书写了属于自己的一生。\n\n"
            "在{peak_dim}方面，ta曾达到过{peak_val:.0f}分的高峰；"
            "也曾在{low_dim}方面跌落至{low_val:.0f}分的低谷。"
            "这些起伏，构成了ta独特的人生轨迹。\n\n"
            "标签{tags_str}，是ta留给这个世界最鲜明的印记。\n\n"
            "{ending}"
        ),
        (
            "当{name}回望自己{end_age:.0f}年的人生时，ta想起了一切开始的那个18岁。"
            "从{start_age:.0f}岁到{end_age:.0f}岁，{event_count}个重要抉择，"
            "每个都是命运的岔路口。\n\n"
            "ta的{peak_dim}曾达到{peak_val:.0f}分——那是ta最闪亮的时刻。"
            "而{low_dim}的最低{low_val:.0f}分，则是ta最艰难的日子。\n\n"
            "{ending}"
        ),
        (
            "{name}的故事，是一个关于选择和命运的故事。\n"
            "{end_age:.0f}年的人生中，ta的{peak_dim}达到了{peak_val:.0f}，"
            "这让ta成为了{tags_str}的人。\n\n"
            "但也经历过{low_dim}仅{low_val:.0f}的低谷。"
            "正是这些起落，让ta的人生如此丰富多彩。\n\n"
            "{ending}"
        ),
    ]

    async def generate_narration(self, request: NarrationRequest) -> NarrationResponse:
        role_templates = self.NARRATION_TEMPLATES.get(request.narrator_role, {})
        tone_key = request.tone if request.tone in role_templates else request.event_outcome
        candidates = role_templates.get(tone_key, role_templates.get("warm", []))

        if not candidates:
            text = f"（{request.narrator_name}对{request.character_name}的这段经历没有特别评价）"
        else:
            try:
                template = random.choice(candidates)
                text = template.format(
                    name=request.character_name,
                    age=request.age,
                    narrator=request.narrator_name,
                )
            except Exception:
                text = f"{request.character_name}，这段经历我会一直记得。"

        return NarrationResponse(
            text=text[:150],
            emotion="neutral",
            generated_by="template",
        )

    async def generate_life_summary(self, request: LifeSummaryRequest) -> str:
        s = request.final_s_vector
        dims = {
            "财富": s.get("W", 50), "社会地位": s.get("S_val", 50),
            "时间自由度": s.get("T", 50), "情感": s.get("E", 50),
            "自我认同": s.get("I", 50),
        }
        peak_dim = max(dims, key=dims.get)
        low_dim = min(dims, key=dims.get)
        tags_str = "、".join(request.final_tags[:5]) if request.final_tags else "平凡"

        try:
            start_age = request.event_log[-1]["age"] if request.event_log else 18.0
        except (IndexError, KeyError):
            start_age = 18.0

        template = random.choice(self.SUMMARY_TEMPLATES)
        try:
            return template.format(
                name=request.character_name,
                start_age=start_age,
                end_age=request.final_age,
                event_count=len(request.event_log),
                peak_dim=peak_dim,
                peak_val=dims[peak_dim],
                low_dim=low_dim,
                low_val=dims[low_dim],
                tags_str=tags_str,
                ending=self._ending_by_reason(request.game_over_reason),
            )
        except Exception:
            return (
                f"{request.character_name}的一生，从18岁到{request.final_age:.0f}岁，"
                f"经历了{len(request.event_log)}个重要时刻。"
                f"{self._ending_by_reason(request.game_over_reason)}"
            )

    async def generate_stage_report(self, request: StageReportRequest) -> str:
        parts = []
        dims = {"W": "财富", "S_val": "社会", "T": "时间", "E": "情感", "I": "认同"}
        for key, name in dims.items():
            before = request.state_before.get(key, 50)
            after = request.state_after.get(key, 50)
            diff = after - before
            if abs(diff) >= 5:
                direction = "上升" if diff > 0 else "下降"
                parts.append(f"{name}{direction}了{abs(diff):.0f}点")

        new_tags = set(request.tags_after) - set(request.tags_before)
        tag_part = ""
        if new_tags:
            tag_part = f"，新增了{'、'.join(new_tags)}的特征"

        return (
            f"在{request.age_start:.0f}岁到{request.age_end:.0f}岁的这段时光里，"
            f"{'，'.join(parts) if parts else '生活平稳，没有太大波澜'}{tag_part}。"
        )

    def is_available(self) -> bool:
        return True

    def _ending_by_reason(self, reason: str) -> str:
        endings = {
            "bankruptcy": "物质的崩塌没有摧毁ta，但一切终究要重新开始。",
            "mental_breakdown": "当内心的弦崩得太久，终有断裂的一天。愿后来者引以为戒。",
            "natural": "人生如白驹过隙，回首望去，已是满满的故事。",
        }
        return endings.get(reason, "故事到此结束，但传说仍在继续。")


# ============================================================
# 超时降级包装器
# ============================================================

class AIProviderWithFallback:
    """AI降级包装器：优先真实AI，超时/异常降级到Mock"""

    def __init__(
        self,
        primary: AIProvider,
        fallback: Optional[MockAIProvider] = None,
        timeout: float = 3.0,
    ):
        self.primary = primary
        self.fallback = fallback or MockAIProvider()
        self.timeout = timeout

    async def generate_narration(self, request: NarrationRequest) -> NarrationResponse:
        if not self.primary.is_available():
            return await self.fallback.generate_narration(request)
        try:
            return await asyncio.wait_for(
                self.primary.generate_narration(request),
                timeout=self.timeout,
            )
        except (asyncio.TimeoutError, Exception):
            return await self.fallback.generate_narration(request)

    async def generate_life_summary(self, request: LifeSummaryRequest) -> str:
        if not self.primary.is_available():
            return await self.fallback.generate_life_summary(request)
        try:
            return await asyncio.wait_for(
                self.primary.generate_life_summary(request),
                timeout=self.timeout * 2,
            )
        except (asyncio.TimeoutError, Exception):
            return await self.fallback.generate_life_summary(request)

    async def generate_stage_report(self, request: StageReportRequest) -> str:
        if not self.primary.is_available():
            return await self.fallback.generate_stage_report(request)
        try:
            return await asyncio.wait_for(
                self.primary.generate_stage_report(request),
                timeout=self.timeout,
            )
        except (asyncio.TimeoutError, Exception):
            return await self.fallback.generate_stage_report(request)


# ============================================================
# 旁白触发引擎
# ============================================================

class NarrationTrigger:
    """判断何时触发他人旁白"""

    def __init__(self):
        self._triggered_once: Set[str] = set()

    TRIGGER_CONFIG = [
        {
            "trigger_id": "gaokao_result",
            "condition": lambda s, e, ok: e.event_id == "evt_gaokao",
            "narrator_role": "高中班主任",
            "narrator_name": "王老师",
            "relationship": "师生",
            "tone": lambda ok: "warm" if ok else "critical",
        },
        {
            "trigger_id": "marriage",
            "condition": lambda s, e, ok: ok and "married" in e.outcomes.on_success_add_tags,
            "narrator_role": "配偶",
            "narrator_name": "李娟",
            "relationship": "夫妻",
            "tone": lambda ok: "warm",
        },
        {
            "trigger_id": "career_peak",
            "condition": lambda s, e, ok: s.s_vector.S_val >= 80 and ok,
            "narrator_role": "同事",
            "narrator_name": "张伟",
            "relationship": "同僚",
            "tone": lambda ok: "warm",
            "once_per_game": True,
        },
        {
            "trigger_id": "divorce",
            "condition": lambda s, e, ok: not ok and "married" in e.outcomes.on_fail_remove_tags,
            "narrator_role": "好友",
            "narrator_name": "刘洋",
            "relationship": "挚友",
            "tone": lambda ok: "critical",
        },
        {
            "trigger_id": "midlife_crisis",
            "condition": lambda s, e, ok: "identity_crisis" in s.tags and s.age >= 35,
            "narrator_role": "老友",
            "narrator_name": "陈明",
            "relationship": "老友",
            "tone": lambda ok: "nostalgic",
            "once_per_game": True,
        },
        {
            "trigger_id": "parent_perspective",
            "condition": lambda s, e, ok: ok and "has_child" in e.outcomes.on_success_add_tags,
            "narrator_role": "父母",
            "narrator_name": "父亲",
            "relationship": "父子",
            "tone": lambda ok: "warm",
        },
        {
            "trigger_id": "career_promotion",
            "condition": lambda s, e, ok: ok and e.pool == "promotion",
            "narrator_role": "同事",
            "narrator_name": "张伟",
            "relationship": "同僚",
            "tone": lambda ok: "warm",
        },
        {
            "trigger_id": "buy_house",
            "condition": lambda s, e, ok: ok and e.event_id in [
                "evt_buy_apartment", "evt_buy_house", "evt_buy_villa"
            ],
            "narrator_role": "好友",
            "narrator_name": "刘洋",
            "relationship": "挚友",
            "tone": lambda ok: "warm",
        },
        {
            "trigger_id": "child_graduate",
            "condition": lambda s, e, ok: ok and "child_stage:employed" in e.outcomes.on_success_add_tags,
            "narrator_role": "子女",
            "narrator_name": "小明",
            "relationship": "父子",
            "tone": lambda ok: "warm",
        },
    ]

    def check(
        self,
        state: GameState,
        event: EventDefinition,
        is_success: bool,
    ) -> List[NarrationRequest]:
        """检查是否需要触发旁白"""
        requests = []

        for config in self.TRIGGER_CONFIG:
            tid = config["trigger_id"]

            # 一次性检查
            if config.get("once_per_game") and tid in self._triggered_once:
                continue

            # 条件匹配
            try:
                if not config["condition"](state, event, is_success):
                    continue
            except Exception:
                continue

            # 标记一次性
            if config.get("once_per_game"):
                self._triggered_once.add(tid)

            # 确定语调
            tone_fn = config["tone"]
            tone = tone_fn(is_success) if callable(tone_fn) else tone_fn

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
                effort=0.5,
            ))

        return requests
