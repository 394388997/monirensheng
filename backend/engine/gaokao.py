"""
H1: 高考模块 — 开局可玩事件节点

(v8) 二次幂律公式 + 用户选择幸运倍率 1x-8x
18岁高考是玩家的第一个可玩事件节点。
"""

import math
from dataclasses import dataclass
from typing import Optional, Dict

from backend.engine.data_models import (
    GameState, EventDefinition, GamePhase, LifeStage, DIM_KEYS,
)
from backend.engine.srv_engine import SRVEngine, SettlementResult, ForeseeResult, calculate_foresee
from backend.engine.random_gen import LayeredRandom


# 专业分配表
MAJORS = {
    "985": [
        "计算机科学", "金融学", "临床医学", "法学", "电子工程",
        "人工智能", "经济学", "建筑学", "数学", "物理学",
    ],
    "211": [
        "软件工程", "会计学", "机械工程", "新闻传播", "生物工程",
        "土木工程", "工商管理", "化学", "统计学", "英语",
    ],
    "first_tier": [
        "市场营销", "电气工程", "护理学", "教育学", "汉语言文学",
        "环境工程", "人力资源管理", "物流管理", "社会工作", "设计学",
    ],
    "second_tier": [
        "电子商务", "旅游管理", "食品科学", "行政管理",
        "学前教育", "网络工程", "园艺", "文秘", "广告学",
    ],
    "associate": [
        "汽车维修", "烹饪工艺", "美容美发", "数控技术",
        "护理", "会计电算化", "建筑工程技术", "机电一体化",
    ],
}

# (v6) 家庭背景对高考的加成 — 游戏向，比现实慷慨
FAMILY_GAOKAO_BONUS = {
    "wealthy": 0.12,
    "middle": 0.06,
    "working": 0.02,
    "rural": -0.04,
    "hard": -0.08,
}


@dataclass
class GaokaoResult:
    settlement: SettlementResult
    school_tier: str
    school_label: str
    major: Optional[str] = None
    luck_multiplier: float = 4.0     # (v8) 用户选择的幸运倍率 1x-8x
    iq_bonus: float = 0.0            # (v7) IQ 贡献值
    effort_bonus: float = 0.0        # (v7) 努力贡献值


def _calc_gaokao_rate(iq: float, effort: float, background_bonus: float = 0.0) -> float:
    """
    (v7) 二次幂律公式 — 量变到质变

    IQ 归一化 [50, 130] → [0, 1]，超出 130 继续增长
    effort 平方 → 0.5→0.075, 0.9→0.243, 1.0→0.30
    """
    iq_norm = max(0.0, (iq - 50.0) / 80.0)
    iq_bonus = 0.50 * (iq_norm ** 2)
    effort_bonus = 0.30 * (effort ** 2)
    return min(0.95, 0.15 + iq_bonus + effort_bonus + background_bonus)


def _get_iq_effort_bonuses(iq: float, effort: float) -> tuple:
    """(v7) 返回分离的 IQ 和 effort 贡献值（用于展示）"""
    iq_norm = max(0.0, (iq - 50.0) / 80.0)
    iq_bonus = 0.50 * (iq_norm ** 2)
    effort_bonus = 0.30 * (effort ** 2)
    return iq_bonus, effort_bonus


def _roll_luck_multiplier(effort: float, random_val: float) -> float:
    """
    (v7) 受 effort 偏置的幸运倍率: 1.0 ~ 8.0

    高努力 → 分布偏右 → 更容易出高倍率
    random_val: [0.0, 1.0) 的随机值
    """
    bias = (effort - 0.5) * 0.5              # [-0.20, +0.25]
    raw = max(0.0, min(1.0, 0.35 + bias + (random_val - 0.5) * 0.7))
    return 1.0 + raw * 7.0                    # [1.0, 8.0]


def _tier_from_rate(rate: float) -> tuple:
    """(v7) 根据 rate 映射 tier 和 label"""
    if rate >= 0.85:
        return "985", "985/双一流"
    elif rate >= 0.75:
        return "211", "211工程"
    elif rate >= 0.60:
        return "first_tier", "一本"
    elif rate >= 0.40:
        return "second_tier", "二本"
    else:
        return "associate", "专科"


def predict_gaokao_tier(
    base_success_rate: float,
    effort_bonus_max: float,
    success_cap: float,
    effort: float,
    background_bonus: float = 0.0,
    iq: float = 50.0,
    luck_multiplier: float = 4.0,  # (v8) 用户选择的幸运倍率
) -> dict:
    """
    (v8) 预测高考分层（用于推演预览）

    使用二次幂律公式 _calc_gaokao_rate。
    base_success_rate/effort_bonus_max/success_cap 保留兼容但新公式不使用。
    """
    rate = _calc_gaokao_rate(iq, effort, background_bonus)
    iq_bonus, eff_bonus = _get_iq_effort_bonuses(iq, effort)

    tier, label = _tier_from_rate(rate)
    luck_val = max(1.0, min(8.0, luck_multiplier))
    bonus_mult = luck_val / 4.0  # 标准化: 1x→0.25, 4x→1.0, 8x→2.0

    result = {
        "tier": tier,
        "label": label,
        "rate": round(rate, 4),
        "iq_bonus": round(iq_bonus, 4),     # (v7)
        "effort_bonus": round(eff_bonus, 4), # (v7)
        "luck_multiplier": round(luck_val, 2),  # (v8) 用户选择的幸运倍率
        "bonus_multiplier": round(bonus_mult, 2),  # (v8) 奖励缩放系数
    }
    return result


def settle_gaokao_exam(
    state: GameState,
    event: EventDefinition,
    effort: float,
    step: int,
    srv: SRVEngine,
    time_years: float = None,
) -> GaokaoResult:
    """(refactoring-v2/v7) 高考考试结算 — 仅处理考试+出分，不分配学校/专业"""
    # 标准SRV结算
    result = srv.settle(state, event, effort, step, time_years)

    if result.game_over:
        return GaokaoResult(
            settlement=result, school_tier="none", school_label="未录取",
        )

    # (v7) 二次幂律公式
    background_bonus = FAMILY_GAOKAO_BONUS.get(state.background, 0.0)
    rate = _calc_gaokao_rate(state.s_vector.IQ, effort, background_bonus)
    iq_bonus, eff_bonus = _get_iq_effort_bonuses(state.s_vector.IQ, effort)

    # 分层匹配
    tiers = event.mechanics.outcome_tiers
    tier_list = tiers.get("success" if (result.record.success if result.record else True) else "fail", [])
    matched_tier = tier_list[-1] if tier_list else {}
    for tier in tier_list:
        if rate >= tier.get("threshold", 0):
            matched_tier = tier
            break

    return GaokaoResult(
        settlement=result,
        school_tier=matched_tier.get("tier", "first_tier"),
        school_label=matched_tier.get("label", "未知"),
        major=None,
        iq_bonus=round(iq_bonus, 4),
        effort_bonus=round(eff_bonus, 4),
    )


def settle_gaokao(
    state: GameState,
    event: EventDefinition,
    effort: float,
    step: int,
    srv: SRVEngine,
    luck_multiplier: float = 4.0,  # (v8) 用户选择的幸运倍率，默认 4x
) -> GaokaoResult:
    """(v8) 高考专用结算：新幂律公式 + 用户选择幸运倍率 1x-8x"""

    # 标准SRV结算
    result = srv.settle(state, event, effort, step)

    if result.game_over:
        return GaokaoResult(
            settlement=result,
            school_tier="none",
            school_label="未录取",
            luck_multiplier=luck_multiplier,
        )

    # (v7) 二次幂律公式
    background_bonus = FAMILY_GAOKAO_BONUS.get(state.background, 0.0)
    rate = _calc_gaokao_rate(state.s_vector.IQ, effort, background_bonus)
    iq_bonus, eff_bonus = _get_iq_effort_bonuses(state.s_vector.IQ, effort)

    # 分层判定
    tiers = event.mechanics.outcome_tiers
    if not tiers:
        # 无分层配置时的默认处理
        school_tier, school_label = _tier_from_rate(rate)
        major = _assign_major(school_tier, state.seed)
        state.school_tier = school_tier
        state.major = major
        state.add_tags([f"school_{school_tier}"])
        state.life_stage = LifeStage.UNIVERSITY
        state.phase = GamePhase.UNIVERSITY
        return GaokaoResult(
            settlement=result,
            school_tier=school_tier,
            school_label=school_label,
            major=major,
            luck_multiplier=luck_multiplier,
            iq_bonus=round(iq_bonus, 4),
            effort_bonus=round(eff_bonus, 4),
        )

    is_success = result.record.success if result.record else False
    tier_list = tiers.get("success" if is_success else "fail", [])

    # 遍历分层，找第一个匹配的
    matched_tier = tier_list[-1] if tier_list else {}
    for tier in tier_list:
        if rate >= tier.get("threshold", 0):
            matched_tier = tier
            break

    # (v8) 用户选择的幸运倍率，钳制 [1.0, 8.0]，直接应用
    luck_mult = max(1.0, min(8.0, luck_multiplier))
    bonus_mult = luck_mult / 4.0  # 标准化: 1x→0.25, 4x→1.0, 8x→2.0

    # 应用分层奖励/惩罚（受幸运倍率缩放）
    if is_success and "bonus" in matched_tier:
        for dim, val in matched_tier["bonus"].items():
            if dim in DIM_KEYS:
                current = getattr(result.new_state.s_vector, dim)
                adjusted = val * bonus_mult
                setattr(result.new_state.s_vector, dim, max(0.0, min(100.0, current + adjusted)))
    elif not is_success and "penalty" in matched_tier:
        for dim, val in matched_tier["penalty"].items():
            if dim in DIM_KEYS:
                current = getattr(result.new_state.s_vector, dim)
                # luck 也可以加剧惩罚（反向: 高幸运 → 惩罚减轻）
                penalty_mult = 2.0 - bonus_mult  # 8x luck → 0.0 penalty; 1x luck → 1.75x penalty
                adjusted = val * max(0.0, penalty_mult)
                setattr(result.new_state.s_vector, dim, max(0.0, min(100.0, current + adjusted)))

    # 分配专业
    matched_tier_name = matched_tier.get("tier", "second_tier")
    major = _assign_major(matched_tier_name, state.seed)

    # 更新状态
    state.school_tier = matched_tier_name
    state.major = major
    if f"school_{state.school_tier}" not in state.tags:
        state.add_tags([f"school_{state.school_tier}"])
    # (v4) 不再自动设置 life_stage/phase — 由 POST /education/enroll 接管

    return GaokaoResult(
        settlement=result,
        school_tier=matched_tier_name,
        school_label=matched_tier.get("label", "未知"),
        major=major,
        luck_multiplier=round(luck_mult, 2),
        iq_bonus=round(iq_bonus, 4),
        effort_bonus=round(eff_bonus, 4),
    )


def _assign_major(tier: str, seed: int) -> str:
    """根据学校档次+seed分配专业"""
    majors = MAJORS.get(tier, MAJORS["second_tier"])
    idx = abs(hash(f"major:{seed}:{tier}")) % len(majors)
    return majors[idx]
