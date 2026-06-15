"""
D1: 事件调度器 — 五阶段流水线

调度器是玩家与事件池之间的中介。
"""

from dataclasses import dataclass, field
from typing import Optional, List

from backend.engine.data_models import (
    GameState, EventDefinition, EventRecord, Intent,
    TriggerCondition, EventMechanics, EventOutcomes,
)
from backend.engine.srv_engine import SRVEngine, SettlementResult
from backend.engine.event_system import EventSystem, FilterContext
from backend.engine.random_gen import LayeredRandom
from backend.engine.game_factory import FatePush


# 意图→事件池映射
INTENT_POOL_MAP = {
    Intent.CAREER: ["career_high_pressure", "investment", "self_improvement"],
    Intent.FAMILY: ["family_interaction", "friends"],
    Intent.SELF: ["leisure", "self_improvement", "social_random"],
    Intent.RANDOM: ["social_random"],
    Intent.PROMOTION: ["promotion"],
}


@dataclass
class SchedulingResult:
    phase: str  # redline | candidate_selection
    candidates: Optional[List[EventDefinition]] = None
    settlement: Optional[SettlementResult] = None
    message: str = ""


class RedlineScanner:
    """系统红线扫描器"""

    REDLINE_RULES = [
        {
            "condition": lambda s: s.s_vector.W < 10,
            "force_event": "evt_debt_crisis",
            "reason": "债务危机",
        },
        {
            "condition": lambda s: s.s_vector.T < 15 and s.s_vector.E < 15,
            "force_event": "evt_family_breakdown",
            "reason": "家庭破裂",
        },
        {
            "condition": lambda s: "burnout" in s.tags and s.s_vector.I < 15,
            "force_event": "evt_depression",
            "reason": "抑郁危机",
        },
    ]

    def scan(self, state: GameState, registry) -> Optional[EventDefinition]:
        """扫描红线条件，返回强制事件或None"""
        for rule in self.REDLINE_RULES:
            if rule["condition"](state):
                event = registry.get_by_id(rule["force_event"])
                if event:
                    return event
        return None


class CandidateSelector:
    """候选事件二选一选择器"""

    def __init__(self, event_system: EventSystem, rng: LayeredRandom):
        self.event_system = event_system
        self.rng = rng
        self.career_registry = None   # (v4) 由Scheduler注入

    def select(
        self,
        state: GameState,
        intent: Intent,
        step: int,
        family_override: bool = False,
    ) -> List[EventDefinition]:
        """抽取候选事件(2个)"""
        # 0. 晋升意图走专用逻辑
        if intent == Intent.PROMOTION:
            return self._select_promotion_candidates(state, step)

        # 1. 确定候选池
        if intent == Intent.RANDOM:
            candidate_ids = self.event_system.registry.get_all_ids().copy()
        else:
            candidate_ids = []
            for pool in INTENT_POOL_MAP.get(intent, []):
                candidate_ids.extend(
                    self.event_system.registry.get_pool_events(pool)
                )

        # 2. 条件过滤
        filter_ctx = FilterContext(
            age=state.age,
            tags=state.tags,
            s_vector=state.s_vector,
            life_stage=state.life_stage,
            steps_since_last_event=state.steps_since_last_event,
            education=state.education,
            student_category=state.student_category,
            career_level=state.career_level,
            student_year=state.tag_age_years.get(state.career_level, -1.0),
        )
        passed_ids = self.event_system.filter.filter(
            candidate_ids, self.event_system.registry, filter_ctx
        )

        # 3. 权重计算
        weights = self.event_system.weights.calculate_weights(
            passed_ids, self.event_system.registry, intent, state.s_vector
        )

        # 4. 抽取2个（尽量差异化）
        selected = self._draw_two_diverse(passed_ids, weights, step)

        # 5. 兜底：不够 2 个时生成不同事件（避免前端收到重复 key）
        if len(selected) < 2:
            need = 2 - len(selected)
            for i in range(need):
                fb = self._get_fallback_event(suffix=i + 1 if need > 1 else 0)
                selected.append(fb)

        # 6. 家庭计时器穿插
        if family_override and len(selected) == 2:
            family_event = self._force_family_event(state, step)
            if family_event:
                selected[1] = family_event

        return selected

    def _draw_two_diverse(
        self, ids: List[str], weights: dict, step: int
    ) -> List[EventDefinition]:
        """抽取两个尽量差异化的事件"""
        if not ids:
            return []

        id_list = [i for i in ids if i in weights]
        if not id_list:
            return []

        w_list = [weights[i] for i in id_list]
        first_id = self.rng.weighted_choice("event_draw", step, id_list, w_list)
        first_event = self.event_system.registry.get_by_id(first_id)

        # 第二个：降低同池权重（差异化）
        adjusted_weights = dict(weights)
        for eid in adjusted_weights:
            event = self.event_system.registry.get_by_id(eid)
            if event and first_event and event.pool == first_event.pool:
                adjusted_weights[eid] *= 0.3

        # 移除已选中的
        if first_id in adjusted_weights:
            del adjusted_weights[first_id]

        result = [first_event] if first_event else []
        if adjusted_weights:
            id_list2 = list(adjusted_weights.keys())
            w_list2 = [adjusted_weights[i] for i in id_list2]
            second_id = self.rng.weighted_choice("event_draw", step + 1000, id_list2, w_list2)
            second_event = self.event_system.registry.get_by_id(second_id)
            if second_event:
                result.append(second_event)

        return result

    def _get_fallback_event(self, suffix: int = 0) -> EventDefinition:
        """日常平淡兜底事件（suffix>0 时生成不同 id/name 避免重复 key）"""
        sid = f"_fb{suffix}" if suffix else ""
        sname = f"（{suffix}）" if suffix else ""
        return EventDefinition(
            event_id=f"evt_plain_day{sid}",
            event_name=f"平淡的一天{sname}",
            pool="fallback",
            trigger=TriggerCondition(priority=1),
            intent_affinity=["💼 搏杀场", "🏠 避风港", "🌌 自留地", "🎲 随波流"],
            time_cost_years=0.2,
            choice_summary_template="以{0}精力度过平淡的一天",
            mechanics=EventMechanics(
                base_success_rate=0.95,
                effort_bonus_max=0.05,
                success_cap=1.0,
                cost={},
                yield_on_success={"T": 2, "I": 1, "career_points": 3},
                yield_on_fail={"career_points": -1},
            ),
            risk_level="low",
        )

    def _make_filter_ctx(self, state: GameState, step: int) -> FilterContext:
        """创建过滤上下文"""
        return FilterContext(
            age=state.age, tags=state.tags, s_vector=state.s_vector,
            life_stage=state.life_stage,
            steps_since_last_event=state.steps_since_last_event,
            triggered_once_events=state.triggered_once_events,
            education=state.education,
            student_category=state.student_category,
            career_level=state.career_level,
            student_year=state.tag_age_years.get(state.career_level, -1.0),
            rng=self.rng, step=step,
        )

    def _select_promotion_candidates(self, state: GameState, step: int) -> list:
        """晋升意图专用：查询晋级条件→概率门→返回晋升事件"""
        candidates = []
        # 查找当前职业标签
        career_tag = next(
            (t for t in state.tags if t.startswith("career:")), None
        )
        if career_tag and self.career_registry:
            promo = self.career_registry.check_promotion_eligible(state, career_tag)
            if promo:
                promo_eid = promo.get("promotion_event")
                if promo_eid:
                    event = self.event_system.registry.get_by_id(promo_eid)
                    prob = promo.get("probability", 0.20)
                    if event and self.rng.chance("event_draw", step, prob):
                        candidates.append(event)

        # 从promotion池补充 (标准过滤)
        promo_ids = self.event_system.registry.get_pool_events("promotion")
        ctx = self._make_filter_ctx(state, step)
        passed = self.event_system.filter.filter(promo_ids, self.event_system.registry, ctx)
        for eid in passed:
            event = self.event_system.registry.get_by_id(eid)
            if event and event not in candidates:
                candidates.append(event)

        # (v5) 晋升积累事件 — 简化过滤, 只看职业阶段+必备标签
        extra_ids = self.event_system.registry.get_pool_events("career_high_pressure")
        for eid in extra_ids:
            event = self.event_system.registry.get_by_id(eid)
            if not event or event in candidates:
                continue
            tags = list(event.event_tags) if event.event_tags else []
            if "晋升积累" not in tags:
                continue
            # 用简化过滤: 只检查职业阶段+标签, 跳过年级/学历/年龄等
            if self.event_system.filter._check_event_simple(event, ctx):
                candidates.append(event)

        need = 2 - len(candidates)
        for i in range(need):
            candidates.append(self._get_fallback_event(suffix=i + 1 if need > 1 else 0))
        return candidates[:2]

    def _force_family_event(
        self, state: GameState, step: int
    ) -> Optional[EventDefinition]:
        """家庭计时器触发：从家庭池强制抽取一个事件"""
        family_ids = self.event_system.registry.get_pool_events("family_interaction")
        filter_ctx = self._make_filter_ctx(state, step)
        passed = self.event_system.filter.filter(
            family_ids, self.event_system.registry, filter_ctx
        )

        if passed:
            weights = self.event_system.weights.calculate_weights(
                passed, self.event_system.registry, Intent.FAMILY, state.s_vector
            )
            id_list = list(weights.keys())
            w_list = [weights[i] for i in id_list]
            chosen = self.rng.weighted_choice("event_draw", step, id_list, w_list)
            return self.event_system.registry.get_by_id(chosen)

        return None


class FateInterlude:
    """软性天意：15%概率触发微型事件"""

    TRIGGER_PROBABILITY = 0.15

    def scan(
        self,
        state: GameState,
        rng: LayeredRandom,
        step: int,
        event_system: EventSystem,
    ) -> Optional[EventDefinition]:
        """判定是否触发，返回微型事件或None"""
        if not rng.chance("fate_interlude", step, self.TRIGGER_PROBABILITY):
            return None

        micro_pools = ["social_random", "family_trivial"]
        candidates = []
        for pool in micro_pools:
            candidates.extend(event_system.registry.get_pool_events(pool))

        if not candidates:
            return None

        # 过滤：只取优先级 <= 3的微型事件
        micro_events = []
        for eid in candidates:
            event = event_system.registry.get_by_id(eid)
            if event and event.trigger.priority <= 3:
                if (
                    state.age >= event.trigger.age_range[0]
                    and state.age <= event.trigger.age_range[1]
                ):
                    micro_events.append(event)

        if micro_events:
            idx = abs(hash(f"interlude:{step}")) % len(micro_events)
            return micro_events[idx]

        return None


class Scheduler:
    """事件双轨调度器总入口"""

    def __init__(
        self,
        srv_engine: SRVEngine,
        event_system: EventSystem,
        rng: LayeredRandom,
    ):
        self.srv = srv_engine
        self.events = event_system
        self.rng = rng
        self.redline = RedlineScanner()
        self.selector = CandidateSelector(event_system, rng)
        self.interlude = FateInterlude()
        self.fate_push = FatePush()
        self.career_registry = None   # v1
        self.family_registry = None   # v1
        self.social_registry = None   # v1
        self._registry_synced = False

    def step(
        self, state: GameState, intent: Intent, effort: float, step: int
    ) -> SchedulingResult:
        """执行一步完整调度的第一阶段（红线→候选）"""
        # 阶段一：红线扫描
        redline_event = self.redline.scan(state, self.events.registry)
        if redline_event:
            result = self.srv.settle(state, redline_event, effort, step)
            return SchedulingResult(
                phase="redline",
                candidates=[redline_event],
                settlement=result,
                message="系统检测到危机状况，请做出应对选择",
            )

        # (v4) 同步 career_registry 到 selector
        if not self._registry_synced and self.career_registry:
            self.selector.career_registry = self.career_registry
            self._registry_synced = True

        # 阶段三：盲抽
        family_override = state.family_timer_years >= 2.0 and (  # (refactoring-v2)
            "married" in state.tags or "has_child" in state.tags
        )
        candidates = self.selector.select(state, intent, step, family_override)

        # (v4) 职业晋升检测: career_points >= 100 → 注入晋升事件
        if state.s_vector.career_points >= 100:
            promo_event = self._get_promotion_event(state)
            if promo_event and len(candidates) < 3:
                candidates.append(promo_event)
                state.s_vector.career_points = 0.0  # 晋升后归零

        # (v4) 学生年限检测: tag_age_years >= 年限 → 注入毕业事件
        student_event = self._check_student_graduation(state)
        if student_event and student_event not in candidates and len(candidates) < 3:
            candidates.append(student_event)

        # 父母干预事件概率注入 (v1新增)
        if self.family_registry:
            candidates = self._inject_intervention_events(state, candidates, step)

        return SchedulingResult(
            phase="candidate_selection",
            candidates=candidates,
            settlement=None,
        )

    def _inject_intervention_events(self, state, candidates, step):
        """父母/家庭干预事件概率加权注入"""
        for tag in state.tags:
            interventions = self.family_registry.get_interventions(tag)
            for iv in interventions:
                if not self._check_iv_condition(iv, state):
                    continue
                prob = iv.get("probability", 0.10)
                if not self.rng.chance("event_draw", step, prob):
                    continue
                event = self.events.registry.get_by_id(iv.get("event_id", ""))
                if event and event not in candidates and len(candidates) < 3:
                    candidates.append(event)
        return candidates

    def _check_iv_condition(self, iv, state):
        """检查干预事件触发条件"""
        if "player_age" in iv and state.age != iv["player_age"]:
            return False
        if "player_age_range" in iv:
            lo, hi = iv["player_age_range"]
            if not (lo <= state.age <= hi):
                return False
        if "require_not_tags" in iv:
            if any(t in state.tags for t in iv["require_not_tags"]):
                return False
        return True

    def _get_promotion_event(self, state: GameState):
        """从职业注册表查找当前阶段的晋升事件"""
        career_tag = state.career_level
        if not career_tag:
            return None
        # 从 career_registry 找当前 tag 对应的下一级 promotion_event
        if self.career_registry:
            promo = self.career_registry.check_promotion_eligible(state, career_tag)
            if promo and promo.get("promotion_event"):
                return self.events.registry.get_by_id(promo["promotion_event"])
        # fallback: 直接从 career_stages 数据找
        return self.events.registry.get_by_id(f"evt_{career_tag.replace(':', '_')}_promote")

    def _check_student_graduation(self, state: GameState):
        """学生职业: 年限到了自动触发毕业事件"""
        career_tag = state.career_level
        if not career_tag or not career_tag.startswith("career:student"):
            return None
        # 学生年限检查
        student_years = state.tag_age_years.get(career_tag, 0)
        required = 4.0  # 默认本科4年
        edu = state.education
        if edu == "associate":
            required = 3.0
        elif edu == "master":
            required = 2.0
        elif edu == "doctor":
            required = 5.0

        if student_years >= required:
            level_idx = 0
            parts = career_tag.split(":")
            if len(parts) >= 3:
                try:
                    level_idx = int(parts[-1])
                except ValueError:
                    pass
            return self.events.registry.get_by_id(f"evt_student_graduate_l{level_idx}")
        return None

    def execute_selected(
        self,
        state: GameState,
        selected_event: EventDefinition,
        effort: float,
        step: int,
        time_years: float = None,
    ) -> SettlementResult:
        """(refactoring-v2) 阶段四+五：执行选定事件 + 软性天意"""
        # 阶段四：SRV结算
        result = self.srv.settle(state, selected_event, effort, step, time_years)

        if result.game_over:
            return result

        # 家庭计时器重置 (refactoring-v2)
        if (
            selected_event.pool == "family_interaction"
            or "married" in state.tags
            or "has_child" in state.tags
        ):
            state.family_timer_years = 0

        # 阶段五：软性天意
        micro = self.interlude.scan(state, self.rng, step, self.events)
        if micro and not result.game_over:
            micro_result = self.srv.settle(state, micro, 0.5, step)
            if micro_result.game_over:
                return micro_result
            result.micro_event = micro_result.record

        return result
