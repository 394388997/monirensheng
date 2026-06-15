"""
L1: 高考模块单元测试 (v8 — 二次幂律公式 + 用户选择幸运倍率)
"""

import pytest
from backend.engine.data_models import (
    SVector, GameState, EventDefinition, EventMechanics,
    TriggerCondition, EventOutcomes, GamePhase, LifeStage,
)
from backend.engine.random_gen import LayeredRandom
from backend.engine.srv_engine import SRVEngine
from backend.engine.gaokao import (
    settle_gaokao, predict_gaokao_tier, GaokaoResult,
    MAJORS, FAMILY_GAOKAO_BONUS,
    _calc_gaokao_rate, _get_iq_effort_bonuses,
    _roll_luck_multiplier, _tier_from_rate,
)


def _make_gaokao_event(effort_bonus_max=0.55, base_success_rate=0.30):
    """(v7) 创建高考事件 — 保留 effort_bonus_max 兼容旧字段但新公式不依赖"""
    return EventDefinition(
        event_id="evt_gaokao",
        event_name="高考",
        pool="gaokao",
        trigger=TriggerCondition(
            age_range=[17, 20], priority=999, life_stages=["gaokao_prep"],
        ),
        time_cost_years=0.3,
        choice_summary_template="以{0}的投入度迎战高考",
        narration_trigger=True,
        mechanics=EventMechanics(
            base_success_rate=base_success_rate,
            effort_bonus_max=effort_bonus_max,
            success_cap=0.95,
            cost={"T": -15, "I": -10},
            yield_on_success={"S_val": 15, "I": 20},
            yield_on_fail={"S_val": 2, "I": -12},
            outcome_tiers={
                "success": [
                    {"threshold": 0.85, "tier": "985", "label": "985/双一流",
                     "bonus": {"S_val": 12, "I": 10}},
                    {"threshold": 0.70, "tier": "211", "label": "211工程",
                     "bonus": {"S_val": 6, "I": 5}},
                    {"threshold": 0.55, "tier": "first_tier", "label": "一本",
                     "bonus": {}},
                ],
                "fail": [
                    {"threshold": 0.30, "tier": "second_tier", "label": "二本",
                     "penalty": {}},
                    {"threshold": 0, "tier": "associate", "label": "专科",
                     "penalty": {"I": -5, "S_val": -3}},
                ],
            },
        ),
        outcomes=EventOutcomes(
            on_success_set_life_stage="university",
            on_fail_set_life_stage="university",
        ),
        risk_level="high",
    )


@pytest.fixture
def gaokao_event():
    return _make_gaokao_event()


@pytest.fixture
def test_state():
    return GameState(
        game_id="test_gaokao",
        seed=42,
        character_name="测试考生",
        background="middle",
        s_vector=SVector(W=50, S_val=50, T=50, E=55, I=50, IQ=100),
        age=18.0,
        phase=GamePhase.GAOKAO,
        life_stage=LifeStage.GAOKAO_PREP,
    )


# ============================================================
# 幂律公式单元测试
# ============================================================

class TestPowerLawFormula:
    """测试 _calc_gaokao_rate 二次幂律公式"""

    def test_iq_50_is_baseline(self):
        """IQ=50 → iq_norm=0 → iq_bonus=0"""
        assert _calc_gaokao_rate(50, 0.5) == pytest.approx(0.15 + 0.30 * 0.25, rel=1e-3)

    def test_iq_90_vs_110(self):
        """IQ=90 vs IQ=110 差距显著（平方放大）"""
        r90 = _calc_gaokao_rate(90, 0.5)
        r110 = _calc_gaokao_rate(110, 0.5)
        # IQ 90→norm=0.5→bonus=0.125; IQ 110→norm=0.75→bonus=0.281
        # 差距 = 0.156，显著大于线性
        assert r110 - r90 > 0.12

    def test_iq_130_is_strong(self):
        """IQ=130 → norm=1.0 → bonus=0.50 (最大 IQ 贡献)"""
        rate = _calc_gaokao_rate(130, 0.5)
        # 0.15 + 0.50 + 0.30*0.25 = 0.725
        assert rate == pytest.approx(0.725, rel=1e-3)

    def test_iq_above_130_super_linear(self):
        """IQ=140 → norm=1.125 → bonus=0.633，反超线性"""
        rate = _calc_gaokao_rate(140, 0.5)
        iq_bonus_140, _ = _get_iq_effort_bonuses(140, 0.5)
        iq_bonus_130, _ = _get_iq_effort_bonuses(130, 0.5)
        # IQ 140 比 IQ 130 多 (1.125² - 1.0²)*0.50 = (1.266-1.0)*0.50 = 0.133
        assert iq_bonus_140 - iq_bonus_130 > 0.10

    def test_effort_near_zero(self):
        """effort≈0 → effort_bonus≈0，但 IQ 仍然贡献"""
        rate = _calc_gaokao_rate(100, 0.01)
        # IQ=100 → iq_bonus=0.195, base=0.15 → ≈0.345
        iq_bonus, eff_bonus = _get_iq_effort_bonuses(100, 0.01)
        assert eff_bonus < 0.001  # effort 几乎为 0
        assert iq_bonus > 0.15    # IQ 贡献保留

    def test_max_effort_full_power(self):
        """effort=1.0 → bonus=0.30"""
        rate = _calc_gaokao_rate(100, 1.0)
        # 0.15 + (100-50)/80=0.625²*0.50=0.195 + 0.30 = 0.645
        assert rate == pytest.approx(0.645, rel=1e-2)

    def test_rate_capped_at_0_95(self):
        """无论多高 IQ+effort，rate 封顶 0.95"""
        rate = _calc_gaokao_rate(200, 1.0)
        assert rate <= 0.95

    def test_iq_below_50_zero_bonus(self):
        """IQ<50 → norm<0 → clamp to 0"""
        rate_50 = _calc_gaokao_rate(50, 0.5)
        rate_40 = _calc_gaokao_rate(40, 0.5)
        assert rate_40 == rate_50

    def test_wealthy_background_bonus(self):
        """wealthy +0.12 加成"""
        r_middle = _calc_gaokao_rate(100, 0.5, 0.06)
        r_wealthy = _calc_gaokao_rate(100, 0.5, 0.12)
        assert r_wealthy - r_middle == pytest.approx(0.06)

    def test_hard_background_penalty(self):
        """hard -0.08 负加成"""
        r_middle = _calc_gaokao_rate(100, 0.5, 0.06)
        r_hard = _calc_gaokao_rate(100, 0.5, -0.08)
        assert r_hard < r_middle

    def test_difficulty_gap_between_low_and_high_iq(self):
        """IQ 70 vs 130 同努力下的差距 > 0.4（量变到质变）"""
        r70 = _calc_gaokao_rate(70, 0.5)
        r130 = _calc_gaokao_rate(130, 0.5)
        assert r130 - r70 > 0.40


class TestTierMapping:
    """测试 _tier_from_rate 分层逻辑"""

    def test_985_threshold(self):
        assert _tier_from_rate(0.85)[0] == "985"
        assert _tier_from_rate(0.95)[0] == "985"

    def test_211_threshold(self):
        assert _tier_from_rate(0.75)[0] == "211"
        assert _tier_from_rate(0.84)[0] == "211"

    def test_first_tier_threshold(self):
        assert _tier_from_rate(0.60)[0] == "first_tier"
        assert _tier_from_rate(0.74)[0] == "first_tier"

    def test_second_tier_threshold(self):
        assert _tier_from_rate(0.40)[0] == "second_tier"
        assert _tier_from_rate(0.59)[0] == "second_tier"

    def test_vocational(self):
        assert _tier_from_rate(0.20)[0] == "associate"
        assert _tier_from_rate(0.39)[0] == "associate"


# ============================================================
# 预测函数测试
# ============================================================

class TestPredictGaokaoTier:
    """高考分层预测测试 (v7)"""

    def test_high_iq_high_tier(self):
        """IQ=130 + effort=0.9 → 985"""
        result = predict_gaokao_tier(0.30, 0.55, 0.95, 0.9, iq=130)
        assert result["tier"] == "985"

    def test_low_iq_low_tier(self):
        """IQ=60 + effort=0.2 → 专科"""
        result = predict_gaokao_tier(0.30, 0.55, 0.95, 0.2, iq=60)
        assert result["tier"] in ("vocational", "associate", "second_tier")

    def test_medium_iq_medium_effort(self):
        """IQ=100 + effort=0.7 → rate=0.15+0.195+0.30*0.49=0.492 → second_tier 以上"""
        result = predict_gaokao_tier(0.30, 0.55, 0.95, 0.7, iq=100)
        # rate=0.492 → second_tier
        assert result["tier"] in ("second_tier", "first_tier")

    def test_rate_increases_with_effort(self):
        r1 = predict_gaokao_tier(0.30, 0.55, 0.95, 0.3, iq=100)
        r2 = predict_gaokao_tier(0.30, 0.55, 0.95, 0.9, iq=100)
        assert r2["rate"] > r1["rate"]

    def test_returns_iq_effort_bonuses(self):
        """(v7) 返回 iq_bonus 和 effort_bonus 字段"""
        result = predict_gaokao_tier(0.30, 0.55, 0.95, 0.5, iq=100)
        assert "iq_bonus" in result
        assert "effort_bonus" in result
        assert result["iq_bonus"] > 0
        assert result["effort_bonus"] > 0

    def test_returns_luck_and_bonus_mult(self):
        """(v8) 返回 luck_multiplier 和 bonus_multiplier 字段"""
        result = predict_gaokao_tier(0.30, 0.55, 0.95, 0.5, iq=100)
        assert "luck_multiplier" in result
        assert "bonus_multiplier" in result
        assert 1.0 <= result["luck_multiplier"] <= 8.0
        # 默认 4x → bonus_mult = 1.0
        assert result["bonus_multiplier"] == pytest.approx(1.0)

    def test_luck_multiplier_affects_bonus(self):
        """(v8) 用户选择不同幸运倍率影响奖励系数"""
        r_low = predict_gaokao_tier(0.30, 0.55, 0.95, 0.5, iq=100, luck_multiplier=1.0)
        r_high = predict_gaokao_tier(0.30, 0.55, 0.95, 0.5, iq=100, luck_multiplier=8.0)
        assert r_low["bonus_multiplier"] == pytest.approx(0.25)
        assert r_high["bonus_multiplier"] == pytest.approx(2.0)
        # rate 不受 luck 影响
        assert r_low["rate"] == r_high["rate"]
        assert r_low["tier"] == r_high["tier"]


# ============================================================
# 幸运倍率测试
# ============================================================

class TestLuckMultiplier:
    """测试 _roll_luck_multiplier"""

    def test_range_1_to_8(self):
        """幸运倍率在 [1.0, 8.0] 范围内"""
        rng = LayeredRandom(42)
        for i in range(50):
            rand_val = rng.random("gaokao_luck", i)
            lm = _roll_luck_multiplier(0.5, rand_val)
            assert 1.0 <= lm <= 8.0, f"luck={lm} out of range at iteration {i}"

    def test_high_effort_biases_high(self):
        """高努力 → 分布偏右 → 平均倍率更高"""
        rng = LayeredRandom(123)
        low_samples = [_roll_luck_multiplier(0.1, rng.random("gaokao_luck", i)) for i in range(30)]
        rng2 = LayeredRandom(123)
        high_samples = [_roll_luck_multiplier(0.9, rng2.random("gaokao_luck", i)) for i in range(30)]
        avg_low = sum(low_samples) / len(low_samples)
        avg_high = sum(high_samples) / len(high_samples)
        assert avg_high > avg_low, f"high effort avg={avg_high:.2f} should > low effort avg={avg_low:.2f}"

    def test_deterministic_with_same_val(self):
        """相同 random_val → 相同 luck"""
        assert _roll_luck_multiplier(0.5, 0.5) == _roll_luck_multiplier(0.5, 0.5)
        assert _roll_luck_multiplier(0.5, 0.1) != _roll_luck_multiplier(0.5, 0.9)


# ============================================================
# 结算测试
# ============================================================

class TestSettleGaokao:
    """高考结算测试 (v7)"""

    def test_settle_returns_gaokao_result(self, test_state, gaokao_event):
        rng = LayeredRandom(42)
        srv = SRVEngine(rng)
        result = settle_gaokao(test_state, gaokao_event, 0.7, 0, srv)

        assert isinstance(result, GaokaoResult)
        assert result.school_tier in ["985", "211", "first_tier", "second_tier", "associate", "none"]
        assert result.school_label != ""
        assert result.major is not None

    def test_settle_includes_luck_multiplier(self, test_state, gaokao_event):
        """(v8) GaokaoResult 包含用户选择的 luck_multiplier"""
        rng = LayeredRandom(42)
        srv = SRVEngine(rng)
        result = settle_gaokao(test_state, gaokao_event, 0.7, 0, srv, luck_multiplier=6.0)

        assert hasattr(result, 'luck_multiplier')
        assert result.luck_multiplier == pytest.approx(6.0)

    def test_settle_includes_iq_effort_bonuses(self, test_state, gaokao_event):
        """(v7) GaokaoResult 包含 iq_bonus 和 effort_bonus"""
        rng = LayeredRandom(42)
        srv = SRVEngine(rng)
        result = settle_gaokao(test_state, gaokao_event, 0.7, 0, srv)

        assert hasattr(result, 'iq_bonus')
        assert hasattr(result, 'effort_bonus')
        assert result.iq_bonus > 0
        assert result.effort_bonus > 0

    def test_school_tag_added(self, test_state, gaokao_event):
        rng = LayeredRandom(42)
        srv = SRVEngine(rng)
        result = settle_gaokao(test_state, gaokao_event, 0.7, 0, srv)

        school_tag = f"school_{result.school_tier}"
        assert school_tag in test_state.tags

    def test_major_assigned(self, test_state, gaokao_event):
        rng = LayeredRandom(42)
        srv = SRVEngine(rng)
        result = settle_gaokao(test_state, gaokao_event, 0.7, 0, srv)

        all_majors = []
        for tier_majors in MAJORS.values():
            all_majors.extend(tier_majors)
        assert result.major in all_majors

    def test_luck_affects_bonus(self):
        """(v8) 用户选择的幸运倍率影响 tier bonus 大小"""
        # 创建一个保证成功的 gaokao_event
        evt = _make_gaokao_event()
        evt.mechanics.base_success_rate = 0.9
        evt.mechanics.success_cap = 1.0

        # IQ=130, effort=0.9 → rate=0.893 → 985 tier
        state1 = GameState(
            game_id="test_luck_1", seed=42,
            character_name="幸运测试A", background="middle",
            s_vector=SVector(W=50, S_val=50, T=50, E=55, I=50, IQ=130),
            age=18.0, phase=GamePhase.GAOKAO, life_stage=LifeStage.GAOKAO_PREP,
        )
        state2 = GameState(
            game_id="test_luck_2", seed=9999,
            character_name="幸运测试B", background="middle",
            s_vector=SVector(W=50, S_val=50, T=50, E=55, I=50, IQ=130),
            age=18.0, phase=GamePhase.GAOKAO, life_stage=LifeStage.GAOKAO_PREP,
        )

        rng = LayeredRandom(42)
        srv1 = SRVEngine(rng)
        srv2 = SRVEngine(rng)

        # (v8) 显式传入不同幸运倍率
        result1 = settle_gaokao(state1, evt, 0.9, 0, srv1, luck_multiplier=1.0)
        result2 = settle_gaokao(state2, evt, 0.9, 0, srv2, luck_multiplier=8.0)

        assert result1.luck_multiplier == pytest.approx(1.0)
        assert result2.luck_multiplier == pytest.approx(8.0)
        # 高幸运 → 更高的 S_val 收益（SVector 有 bonus）
        # 1x luck → bonus_mult=0.25, 8x luck → bonus_mult=2.0
        assert result1.school_tier == result2.school_tier  # tier 相同
        # 两个结果的 S_val 差异显著（高幸运加更多）
        sval1 = getattr(result1.settlement.new_state.s_vector, 'S_val')
        sval2 = getattr(result2.settlement.new_state.s_vector, 'S_val')
        assert sval2 > sval1, f"8x luck S_val={sval2} should > 1x luck S_val={sval1}"
        # low luck (1x) can increase penalty
        state3 = GameState(
            game_id="test_luck_3", seed=9999,
            character_name="倒霉考生", background="hard",
            s_vector=SVector(W=50, S_val=50, T=50, E=55, I=50, IQ=60),
            age=18.0, phase=GamePhase.GAOKAO, life_stage=LifeStage.GAOKAO_PREP,
        )
        srv3 = SRVEngine(rng)
        # IQ=60 + effort=0.3 → rate≈0.169 → fail, associate tier
        result3 = settle_gaokao(state3, evt, 0.3, 0, srv3, luck_multiplier=1.0)
        assert hasattr(result3, 'luck_multiplier')
        assert result3.luck_multiplier == pytest.approx(1.0)


class TestHighIQGaokao:
    """IQ 130+ 的高考表现"""

    def test_iq_130_effort_0_9_reaches_985(self, gaokao_event):
        """IQ=130 + effort=0.9 → rate=0.893 → 985"""
        state = GameState(
            game_id="test_iq130", seed=42,
            character_name="天才考生", background="middle",
            s_vector=SVector(W=50, S_val=50, T=50, E=55, I=50, IQ=130),
            age=18.0, phase=GamePhase.GAOKAO, life_stage=LifeStage.GAOKAO_PREP,
        )
        rng = LayeredRandom(42)
        srv = SRVEngine(rng)
        result = settle_gaokao(state, gaokao_event, 0.9, 0, srv)
        assert result.school_tier == "985"

    def test_iq_140_effort_0_5_reaches_985(self, gaokao_event):
        """IQ=140 + effort=0.5 → rate=0.858 → 985（天才不需要太努力）"""
        state = GameState(
            game_id="test_iq140", seed=42,
            character_name="超级天才", background="middle",
            s_vector=SVector(W=50, S_val=50, T=50, E=55, I=50, IQ=140),
            age=18.0, phase=GamePhase.GAOKAO, life_stage=LifeStage.GAOKAO_PREP,
        )
        rng = LayeredRandom(42)
        srv = SRVEngine(rng)
        result = settle_gaokao(state, gaokao_event, 0.5, 0, srv)
        assert result.school_tier == "985"


class TestLowIQGaokao:
    """低 IQ 的高考表现"""

    def test_iq_60_struggles(self, gaokao_event):
        """IQ=60 即使努力也难以进入好学校"""
        state = GameState(
            game_id="test_iq60", seed=42,
            character_name="勤奋考生", background="middle",
            s_vector=SVector(W=50, S_val=50, T=50, E=55, I=50, IQ=60),
            age=18.0, phase=GamePhase.GAOKAO, life_stage=LifeStage.GAOKAO_PREP,
        )
        rng = LayeredRandom(42)
        srv = SRVEngine(rng)
        result = settle_gaokao(state, gaokao_event, 1.0, 0, srv)
        # IQ=60 + effort=1.0 → norm=0.125, bonus=0.008 + 0.30 = rate≈0.458 → second_tier
        assert result.school_tier in ("second_tier", "first_tier")
        assert result.school_tier != "985"


class TestFamilyBonus:
    """家庭背景加成测试"""

    def test_wealthy_gets_positive_bonus(self):
        assert FAMILY_GAOKAO_BONUS["wealthy"] > 0

    def test_hard_gets_negative_bonus(self):
        assert FAMILY_GAOKAO_BONUS["hard"] < 0

    def test_background_changes_tier(self):
        """wealthy vs hard 背景导致不同等级"""
        r_wealthy = predict_gaokao_tier(0.30, 0.55, 0.95, 0.5, background_bonus=0.12, iq=100)
        r_hard = predict_gaokao_tier(0.30, 0.55, 0.95, 0.5, background_bonus=-0.08, iq=100)
        assert r_wealthy["rate"] > r_hard["rate"]


# ============================================================
# 手动学校测试
# ============================================================

class TestManualSchool:
    """测试 GameState 手动学校字段"""

    def test_default_empty(self):
        """默认手动学校为空"""
        state = GameState(
            game_id="test_manual", seed=1,
            character_name="测试", background="middle",
            s_vector=SVector(), age=18.0,
        )
        assert state.manual_school_name == ""
        assert state.manual_school_tier == ""

    def test_set_manual_school(self):
        """设置手动学校"""
        state = GameState(
            game_id="test_manual2", seed=1,
            character_name="测试", background="middle",
            s_vector=SVector(), age=18.0,
        )
        state.manual_school_name = "清华大学"
        state.manual_school_tier = "985"
        assert state.manual_school_name == "清华大学"
        assert state.manual_school_tier == "985"

    def test_manual_school_persists_in_serialize(self):
        """手动学校在 model_dump 中保留"""
        state = GameState(
            game_id="test_manual3", seed=1,
            character_name="测试", background="middle",
            s_vector=SVector(), age=18.0,
        )
        state.manual_school_name = "自定义大学"
        state.manual_school_tier = "first_tier"
        d = state.model_dump()
        assert d["manual_school_name"] == "自定义大学"
        assert d["manual_school_tier"] == "first_tier"


# ============================================================
# 辅助函数测试
# ============================================================

class TestHelpers:
    """辅助函数测试"""

    def test_get_iq_effort_bonuses(self):
        iq_bonus, eff_bonus = _get_iq_effort_bonuses(100, 0.5)
        assert iq_bonus > 0
        assert eff_bonus > 0

    def test_assign_major_deterministic(self):
        """相同 seed+tier → 相同专业"""
        from backend.engine.gaokao import _assign_major
        m1 = _assign_major("985", 42)
        m2 = _assign_major("985", 42)
        assert m1 == m2

    def test_assign_major_different_seed(self):
        """不同 seed → 可能不同专业"""
        from backend.engine.gaokao import _assign_major
        m1 = _assign_major("985", 1)
        m2 = _assign_major("985", 999)
        # 不强制要求不同（hash 碰撞可能），但至少都有值
        assert m1 in MAJORS["985"]
        assert m2 in MAJORS["985"]
