"""
C1: SRV+ 核心结算引擎 — 10步闭环原子分解

引擎的核心。接收一个事件+投入度，输出新状态+回忆记录。
"""

import math
from dataclasses import dataclass, field
from typing import Optional, Dict, Set

from backend.engine.math_utils import (
    R, V, M_yield, M_cost, clamp_value, calculate_foresee_rate,
    calculate_crit_base_rate, calculate_crit_preview,
)
from backend.engine.random_gen import LayeredRandom
from backend.engine.data_models import (
    GameState, SVector, EventDefinition, EventRecord,
    GamePhase, LifeStage, determine_life_stage, DIM_KEYS,
    EventMechanics, TimeConfig, derive_time_config,
    CritTier,
)
from backend.engine.tag_manager import TagManager


@dataclass
class SettlementResult:
    new_state: GameState
    record: Optional[EventRecord]
    game_over: bool
    game_over_reason: str = ""
    should_trigger_narration: bool = False
    narration_context: Optional[Dict] = None
    micro_event: Optional[EventRecord] = None
    # (refactoring-v3) 暴击结果
    crit_tier: CritTier = CritTier.NONE
    crit_multiplier: float = 1.0
    # (v5) 父母干预
    parent_intervened: bool = False


@dataclass
class ForeseeResult:
    """推演预览结果"""
    foresee_rate: float
    foresee_cost: Dict[str, float]
    foresee_yield_success: Dict[str, float]
    foresee_yield_fail: Dict[str, float]
    foresee_age: float
    time_cost_years: float = 0.0
    crit_preview: Optional[Dict] = None  # (refactoring-v3)


# (v6) 学历加成辅助函数
def _education_raw_yield_bonus(education: str, dim: str, mechanics: EventMechanics) -> float:
    """学历对 raw_yield 的加成: master=+1, doctor=+2"""
    if not education or dim not in mechanics.education_bonus_dims:
        return 0.0
    if education == "master":
        return 1.0
    if education == "doctor":
        return 2.0
    return 0.0


class SRVEngine:
    """SRV+ 核心结算引擎"""

    def __init__(self, rng: LayeredRandom):
        self.rng = rng
        self.tag_manager = TagManager()
        self.modifier_engine = None      # v1: 标签被动修饰引擎
        self.progression_engine = None   # v1: 渐进标签时钟引擎

    def settle(
        self,
        state: GameState,
        event: EventDefinition,
        effort: float,
        step: int,
        time_years: float = None,
    ) -> SettlementResult:
        """完整结算闭环 Step0~10"""
        # (refactoring-v2) 未指定时长时用默认值
        if time_years is None:
            time_years = derive_time_config(event).default_years

        # 克隆结算前快照
        s_before = state.s_vector.clone()
        tags_before = list(state.tags)

        # Step 0: 时间推进 (refactoring-v2: 按年)
        self._step0_time_advance(state, event, time_years)

        # Step 0.5: 应用标签被动修饰 (v1新增)
        if self.modifier_engine:
            modifiers = self.modifier_engine.calculate_modifiers(
                state.tags, state.tag_age, state.s_vector
            )
            for dim, val in modifiers.items():
                if dim in DIM_KEYS and val != 0:
                    current = getattr(state.s_vector, dim)
                    setattr(state.s_vector, dim, current + val)

        # Step 1: 命运掷骰 (refactoring-v2: time_years影响rate)
        is_success, rate = self._step1_fate_dice(event, effort, time_years, step)

        # (v5) 父母干预: 失败时, 富裕/中产家庭父母有概率介入挽救
        parent_intervened = False
        if not is_success and "has_parents" in state.tags:
            from backend.engine.game_factory import FAMILY_BACKGROUNDS
            bg = FAMILY_BACKGROUNDS.get(state.background, {})
            intervention = bg.get("parent_intervention", 0.0)
            if intervention > 0 and self.rng.chance("parent_intervene", step, intervention):
                bonus_rate = rate + 0.15 * intervention
                is_success = self.rng.chance("fate_dice", step + 9999, min(0.95, bonus_rate))
                parent_intervened = is_success

        # (refactoring-v3) 暴击判定 — 仅成功时触发
        crit_tier = CritTier.NONE
        crit_multiplier = 1.0
        if is_success:
            crit_tier, crit_multiplier = self._calc_crit(
                state.s_vector.IQ, event.mechanics.iq_dependency,
                effort, time_years, step, state,
            )

        # Step 2: 强制代价 (refactoring-v2: time_years影响rush_factor)
        s_temp = self._step2_force_cost(state.s_vector, event, effort, time_years)

        # Step 3: 事件结果 (refactoring-v3: crit_multiplier影响成功收益)
        s_result = self._step3_event_outcome(
            s_temp, event, effort, is_success, crit_multiplier, state
        )

        # Step 3.5: career_score累加 (v4)
        score = getattr(event.mechanics, 'career_score', 0) or 0
        if score != 0:
            state.s_vector.career_points += score

        # Step 4: 全局场修正
        s_result = self._step4_global_field(s_result, state.age)

        # Step 5: 硬钳制
        s_final = self._step5_hard_clamp(s_result)

        # Step 6: 自然恢复（使用旧标签）
        s_final = self._step6_natural_recovery(s_final, tags_before)

        # Step 7: 标签涌现（基于s_final和新行为）
        new_tags = self.tag_manager.update(state, event, is_success)
        # (v4) 用 remove_tags/add_tags 保持 tag_age_years 一致
        removed = [t for t in state.tags if t not in new_tags]
        added = [t for t in new_tags if t not in state.tags]
        state.remove_tags(removed)
        state.add_tags(added)

        # Step 7.1: 属性状态同步 (v5) — 根据tags自动更新housing_state/vehicle_state
        self._sync_property_states(state)

        # Step 7.5: 渐进标签时钟推进 (v1新增)
        if self.progression_engine:
            self.progression_engine.tick(state)

        # Step 8: 崩盘判定
        game_over, go_reason = self._step8_redline(s_final, step)

        if game_over:
            state.s_vector = s_final
            state.phase = GamePhase.GAME_OVER
            state.game_over_reason = go_reason
            return SettlementResult(
                new_state=state,
                record=None,
                game_over=True,
                game_over_reason=go_reason,
            )

        # Step 9: 生成回忆记录
        record = self._step9_generate_record(
            state, event, effort, is_success, s_before, s_final
        )
        state.event_log.insert(0, record)
        if len(state.event_log) > 20:
            state.event_log = state.event_log[:20]

        # 更新状态
        state.s_vector = s_final
        state.increment_step()

        # 旁白触发标记
        should_narrate = event.narration_trigger

        # 记录暴击到EventRecord
        if record:
            record.crit_tier = crit_tier.value
            record.crit_multiplier = crit_multiplier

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
                "effort": effort,
            } if should_narrate else None,
            crit_tier=crit_tier,
            crit_multiplier=crit_multiplier,
            parent_intervened=parent_intervened,
        )

    # ============================================================
    # Step 0-9 实现
    # ============================================================

    # (v5) 属性标签→状态字段映射
    _PROPERTY_STATE_TAGS: dict = {
        "housing_state": ["has_villa", "has_house", "has_apartment", "renting"],
        "vehicle_state": ["has_luxury_car", "has_car", "no_car"],
    }

    def _sync_property_states(self, state: GameState):
        """(v5) 根据tags自动同步housing_state / vehicle_state字段"""
        for field, ordered_tags in self._PROPERTY_STATE_TAGS.items():
            for tag in ordered_tags:
                if tag in state.tags:
                    setattr(state, field, tag)
                    break

    def _step0_time_advance(self, state: GameState, event: EventDefinition, time_years: float):
        """(refactoring-v2) 时间推进：按所选年数推进所有计时器"""
        state.age += time_years
        state.life_stage = determine_life_stage(state.age)
        state.increment_time(time_years)

    def _step1_fate_dice(
        self, event: EventDefinition, effort: float, time_years: float, step: int
    ) -> tuple:
        """(refactoring-v2) 命运掷骰：time_years影响成功率"""
        tc = derive_time_config(event)
        tm = time_years / tc.default_years
        if tm >= 1.0:
            time_factor = tc.time_bonus_rate * (tm - 1.0)
        else:
            time_factor = -tc.time_bonus_rate * (1.0 / tm - 1.0) * 0.5
        base = event.mechanics.base_success_rate
        bonus = event.mechanics.effort_bonus_max * math.sqrt(effort)
        rate = min(event.mechanics.success_cap, base + bonus + time_factor)
        rate = max(0.05, rate)
        is_success = self.rng.chance("fate_dice", step, rate)
        return is_success, rate

    def _calc_crit(self, iq, iq_dep, effort, time_years, step, state=None):
        """(refactoring-v3/v5) 暴击判定 — v5加入幸运加成"""
        from backend.engine.math_utils import calculate_luck_bonus
        luck = calculate_luck_bonus(state.s_vector) if state else 0.0
        base = calculate_crit_base_rate(iq, iq_dep, effort, time_years, luck)
        roll = self.rng.random("crit_dice", step)
        if roll < base * 0.05:
            return CritTier.PERFECT, 8.0
        elif roll < base * 0.30:
            return CritTier.MAJOR, 4.0
        elif roll < base:
            return CritTier.MINOR, 2.0
        return CritTier.NONE, 1.0

    def _step2_force_cost(
        self, s_current: SVector, event: EventDefinition, effort: float, time_years: float
    ) -> SVector:
        """(refactoring-v2) 结算强制代价：rush_factor放大短时间惩罚"""
        tc = derive_time_config(event)
        tm = time_years / tc.default_years
        if tm < 1.0:
            rush_factor = 1.0 + tc.rush_penalty_rate * (1.0 - tm)
        else:
            rush_factor = 1.0
        s_temp = s_current.clone()
        for dim, raw_cost in event.mechanics.cost.items():
            if dim in DIM_KEYS and dim != "IQ":  # (refactoring-v3) IQ静态
                actual = raw_cost * M_cost(effort) * V(getattr(s_current, dim)) * rush_factor
                setattr(s_temp, dim, getattr(s_temp, dim) + actual)
        return s_temp

    def _step3_event_outcome(
        self,
        s_temp: SVector,
        event: EventDefinition,
        effort: float,
        is_success: bool,
        crit_multiplier: float = 1.0,
        state: GameState = None,
    ) -> SVector:
        """(refactoring-v3) 结算事件结果：成功时应用暴击倍率"""
        s_result = s_temp.clone()

        if is_success:
            yield_map = event.mechanics.yield_on_success
            for dim, raw_yield in yield_map.items():
                if dim == "career_points":
                    # career_points直接±，不经过R/V/M修正 (v4)
                    state.s_vector.career_points += raw_yield * crit_multiplier
                elif dim in DIM_KEYS and dim != "IQ":  # IQ静态不参与
                    # (v6) 学历加成: 在数学公式前加到 raw_yield 上
                    edu_bonus = _education_raw_yield_bonus(state.education, dim, event.mechanics) if state else 0.0
                    adjusted_yield = raw_yield + edu_bonus
                    actual = adjusted_yield * M_yield(effort) * R(getattr(s_temp, dim)) * crit_multiplier
                    setattr(s_result, dim, getattr(s_result, dim) + actual)
        else:
            yield_map = event.mechanics.yield_on_fail
            for dim, raw_penalty in yield_map.items():
                if dim == "career_points":
                    # career_points惩罚不暴击 (v4)
                    state.s_vector.career_points += raw_penalty
                elif dim in DIM_KEYS and dim != "IQ":
                    actual = raw_penalty * M_cost(effort) * V(getattr(s_temp, dim))
                    setattr(s_result, dim, getattr(s_result, dim) + actual)

        return s_result

    def _step4_global_field(self, s_result: SVector, age: float) -> SVector:
        """全局场修正：岁月侵蚀 + 木桶连带（单轮执行，不循环）"""
        # 4a. 岁月侵蚀（IQ不衰减）
        base_decay = 0.5
        for dim in ["T", "E", "I"]:
            decay = base_decay * (1.0 + age / 100.0)
            setattr(s_result, dim, getattr(s_result, dim) - decay)

        # W 通胀侵蚀
        s_result.W -= s_result.W * 0.02

        # S_val 不衰减

        # 4b. 木桶连带（单轮，按顺序检查一次）
        if s_result.T < 20:
            s_result.E -= (20.0 - s_result.T) * 0.3
        if s_result.I < 15:
            s_result.T -= (15.0 - s_result.I) * 0.2
        if s_result.E < 15:
            s_result.I -= (15.0 - s_result.E) * 0.15

        return s_result

    def _step5_hard_clamp(self, s_result: SVector) -> SVector:
        """硬钳制：[0, 100]。IQ保持静态，不钳制（已由Pydantic约束）"""
        for dim in DIM_KEYS:
            if dim == "IQ":
                continue  # (refactoring-v3) IQ静态
            v = getattr(s_result, dim)
            setattr(s_result, dim, clamp_value(v, 0.0, 100.0))
        return s_result

    def _step6_natural_recovery(self, s_final: SVector, tags: list) -> SVector:
        """自然时间恢复（使用旧标签，有一拍滞后）"""
        t_recovery_base = 2.0
        workaholic_penalty = 0.5 if "workaholic" in tags else 0.0
        balanced_bonus = 1.0 if "balanced_life" in tags else 0.0
        t_recovery = t_recovery_base * (1.0 - workaholic_penalty + balanced_bonus)
        s_final.T = clamp_value(s_final.T + t_recovery, 0.0, 100.0)
        return s_final

    def _step7_tag_emergence(
        self,
        s_final: SVector,
        state: GameState,
        event: EventDefinition,
        is_success: bool,
    ) -> list:
        """标签涌现扫描（委托给TagManager）"""
        return self.tag_manager.update(state, event, is_success)

    def _step8_redline(self, s_final: SVector, step: int) -> tuple:
        """崩盘红线判定"""
        # W < 5 → 破产风险
        if s_final.W < 5:
            p = (5.0 - s_final.W) / 10.0
            if self.rng.chance("redline_dice", step, p):
                return True, "bankruptcy"

        # I < 5 → 精神崩溃风险
        if s_final.I < 5:
            p = (5.0 - s_final.I) / 10.0
            if self.rng.chance("redline_dice", step, p):
                return True, "mental_breakdown"

        return False, ""

    def _step9_generate_record(
        self,
        state: GameState,
        event: EventDefinition,
        effort: float,
        is_success: bool,
        s_before: SVector,
        s_after: SVector,
    ) -> EventRecord:
        """生成回忆记录"""
        record = EventRecord.from_settlement(
            event_id=event.event_id,
            event_name=event.event_name,
            effort=effort,
            success=is_success,
            s_before=s_before,
            s_after=s_after,
            tags=set(state.tags),
            choice_template=event.choice_summary_template,
        )
        record.age = state.age
        return record


# ============================================================
# 推演预览（不修改状态，用于foresee API）
# ============================================================

def calculate_foresee(
    s_vector: SVector,
    age: float,
    mechanics: EventMechanics,
    effort: float,
    time_config: TimeConfig = None,
    time_years: float = None,
    education: str = None,  # (v6) 学历, 用于预览学历加成
) -> ForeseeResult:
    """
    (refactoring-v2) 计算推演预览结果，支持time_years参数
    """
    # 时长默认值
    if time_config is None:
        time_config = TimeConfig()
    if time_years is None:
        time_years = time_config.default_years

    tm = time_years / time_config.default_years

    # 计算成功率（含time_factor）
    if tm >= 1.0:
        time_factor = time_config.time_bonus_rate * (tm - 1.0)
    else:
        time_factor = -time_config.time_bonus_rate * (1.0 / tm - 1.0) * 0.5
    base = mechanics.base_success_rate
    bonus = mechanics.effort_bonus_max * math.sqrt(effort)
    rate = min(mechanics.success_cap, base + bonus + time_factor)
    rate = max(0.05, rate)

    # rush_factor for costs
    if tm < 1.0:
        rush_factor = 1.0 + time_config.rush_penalty_rate * (1.0 - tm)
    else:
        rush_factor = 1.0

    # 计算强制代价
    foresee_cost = {}
    for dim, raw_cost in mechanics.cost.items():
        if dim in DIM_KEYS:
            actual = raw_cost * M_cost(effort) * V(getattr(s_vector, dim)) * rush_factor
            foresee_cost[dim] = round(actual, 1)

    # 临时状态（扣完代价后）
    temp_state = s_vector.clone()
    for dim, val in foresee_cost.items():
        setattr(temp_state, dim, clamp_value(getattr(temp_state, dim) + val, 0, 100))

    # 成功预期收益
    foresee_yield_success = {}
    for dim, raw_yield in mechanics.yield_on_success.items():
        if dim in DIM_KEYS:
            # (v6) 学历加成预览
            adjusted_yield = raw_yield + _education_raw_yield_bonus(education, dim, mechanics)
            actual = adjusted_yield * M_yield(effort) * R(getattr(temp_state, dim))
            foresee_yield_success[dim] = round(actual, 1)

    # 失败预期惩罚
    foresee_yield_fail = {}
    for dim, raw_penalty in mechanics.yield_on_fail.items():
        if dim in DIM_KEYS:
            actual = raw_penalty * M_cost(effort) * V(getattr(temp_state, dim))
            foresee_yield_fail[dim] = round(actual, 1)

    # 年龄预估
    foresee_age = round(age + time_years, 1)

    # (refactoring-v3/v5) crit preview — v5加入幸运加成
    from backend.engine.math_utils import calculate_luck_bonus
    luck = calculate_luck_bonus(s_vector)
    crit_preview = calculate_crit_preview(
        s_vector.IQ, mechanics.iq_dependency, effort, time_years, luck,
    )

    return ForeseeResult(
        foresee_rate=round(rate, 4),
        crit_preview=crit_preview,
        foresee_cost=foresee_cost,
        foresee_yield_success=foresee_yield_success,
        foresee_yield_fail=foresee_yield_fail,
        foresee_age=foresee_age,
    )
