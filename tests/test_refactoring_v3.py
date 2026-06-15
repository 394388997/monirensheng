"""
(refactoring-v3) 暴击系统 + IQ属性 测试
"""

import pytest
import math
from backend.engine.math_utils import crit_factor, calculate_crit_base_rate, calculate_crit_preview
from backend.engine.random_gen import LayeredRandom, SeededRandom
from backend.engine.data_models import (
    SVector, GameState, EventDefinition, EventRecord,
    EventMechanics, GamePhase, LifeStage, CritTier, TimeConfig,
    DIM_KEYS, generate_delta,
)
from backend.engine.srv_engine import SRVEngine, SettlementResult, ForeseeResult


class TestCritFactor:
    """暴击因子函数测试"""

    def test_iq_zero(self):
        assert crit_factor(0) == 0.0

    def test_iq_hundred(self):
        assert crit_factor(100) == 1.0

    def test_iq_fifty(self):
        cf = crit_factor(50)
        expected = (50/100) ** 1.5
        assert cf == pytest.approx(expected)

    def test_monotonic(self):
        """IQ越高，暴击因子越高"""
        assert crit_factor(70) > crit_factor(50)
        assert crit_factor(90) > crit_factor(70)

    def test_curve_shape(self):
        """(IQ/100)^1.5: 低区平坦，高区陡峭，模拟天才优势"""
        gain_low = crit_factor(40) - crit_factor(20)
        gain_high = crit_factor(80) - crit_factor(60)
        assert gain_high > gain_low  # 高区增长更快(凸函数)

    def test_output_range(self):
        for iq in range(0, 101, 5):
            cf = crit_factor(iq)
            assert 0.0 <= cf <= 1.0, f"IQ={iq}, crit_factor={cf}"


class TestCritBaseRate:
    """暴击基础率测试"""

    def test_zero_dependency(self):
        """iq_dependency=0时暴击率为0"""
        rate = calculate_crit_base_rate(100, 0.0, 0.5, 0.4)
        assert rate == 0.0

    def test_full_potential(self):
        """IQ=100, iq_dep=1.0, effort=1.0, time=0.4"""
        rate = calculate_crit_base_rate(100, 1.0, 1.0, 0.4)
        # crit_factor=1.0, dep=1.0, time_bonus=1+0.05*0.4=1.02, effort_bonus=1+0.1*1.0=1.1
        # rate = 1.0 * 1.0 * 1.02 * 1.1 = 1.122
        assert rate == pytest.approx(1.122, rel=1e-3)

    def test_average_person(self):
        """IQ=50, iq_dep=0.5, effort=0.5, time=0.4"""
        rate = calculate_crit_base_rate(50, 0.5, 0.5, 0.4)
        # crit_factor=(0.5)^1.5=0.354, dep=0.5, time=1.02, effort=1.05
        # rate = 0.354 * 0.5 * 1.02 * 1.05 ≈ 0.189
        assert rate > 0.1
        assert rate < 0.3

    def test_time_increases_crit(self):
        """更长时间增加暴击率"""
        r1 = calculate_crit_base_rate(70, 0.8, 0.5, 0.2)
        r2 = calculate_crit_base_rate(70, 0.8, 0.5, 0.8)
        assert r2 > r1

    def test_effort_increases_crit(self):
        """更高努力增加暴击率"""
        r1 = calculate_crit_base_rate(70, 0.8, 0.3, 0.4)
        r2 = calculate_crit_base_rate(70, 0.8, 0.9, 0.4)
        assert r2 > r1


class TestCritPreview:
    """暴击预览测试"""

    def test_preview_structure(self):
        prev = calculate_crit_preview(70, 0.8, 0.5, 0.4)
        assert "crit_factor" in prev
        assert "base_rate" in prev
        assert "minor_prob" in prev
        assert "major_prob" in prev
        assert "perfect_prob" in prev
        assert prev["minor_mult"] == 2.0
        assert prev["major_mult"] == 4.0
        assert prev["perfect_mult"] == 8.0

    def test_prob_ratios(self):
        """小暴:中暴:完美暴 = 70:25:5"""
        prev = calculate_crit_preview(70, 0.8, 0.5, 0.4)
        if prev["base_rate"] > 0:
            ratio_minor = prev["minor_prob"] / prev["base_rate"]
            ratio_major = prev["major_prob"] / prev["base_rate"]
            ratio_perfect = prev["perfect_prob"] / prev["base_rate"]
            assert ratio_minor == pytest.approx(0.70, abs=0.01)
            assert ratio_major == pytest.approx(0.25, abs=0.01)
            assert ratio_perfect == pytest.approx(0.05, abs=0.01)


class TestSVectorV3:
    """SVector v3 (含IQ) 测试"""

    def test_has_iq_default(self):
        sv = SVector()
        assert sv.IQ == 50.0

    def test_iq_in_dict(self):
        sv = SVector(W=60, IQ=75)
        d = sv.to_dict()
        assert d["IQ"] == 75

    def test_iq_in_clone(self):
        sv = SVector(IQ=80)
        c = sv.clone()
        assert c.IQ == 80

    def test_iq_in_delta_filtered(self):
        """IQ不参与delta"""
        before = SVector(W=50, IQ=70)
        after = SVector(W=55, IQ=70)
        delta = generate_delta(before, after)
        assert "智商" not in delta

    def test_dim_keys_includes_iq(self):
        assert "IQ" in DIM_KEYS
        assert len(DIM_KEYS) == 6


class TestEventMechanicsV3:
    """EventMechanics v3 测试"""

    def test_iq_dependency_default(self):
        em = EventMechanics()
        assert em.iq_dependency == 0.0

    def test_iq_dependency_custom(self):
        em = EventMechanics(iq_dependency=0.85)
        assert em.iq_dependency == 0.85


class TestCritInSRVEngine:
    """SRV引擎暴击集成测试"""

    def test_crit_calculation_happens(self):
        """暴击判定在成功后执行"""
        rng = LayeredRandom(42)
        engine = SRVEngine(rng)
        state = GameState(
            game_id="test", seed=1,
            s_vector=SVector(W=50, IQ=80),
            age=25, phase=GamePhase.MAIN_LOOP,
            life_stage=LifeStage.EARLY_CAREER,
        )
        event = EventDefinition(
            event_id="evt_test", event_name="测试",
            pool="test_pool",
            mechanics=EventMechanics(
                base_success_rate=0.95,  # 高成功率确保触发
                effort_bonus_max=0.05,
                success_cap=1.0,
                iq_dependency=0.9,
            ),
        )

        result = engine.settle(state, event, 0.8, 0, 0.5)
        if result.record and result.record.success:
            # 成功时有暴击判定
            assert result.crit_tier is not None
            assert result.crit_multiplier >= 1.0
            assert result.record.crit_tier != ""

    def test_crit_on_failure_never_triggers(self):
        """失败时永不暴击"""
        rng = LayeredRandom(42)
        engine = SRVEngine(rng)

        for step in range(20):
            state = GameState(
                game_id="test", seed=1,
                s_vector=SVector(W=50, IQ=100),  # 最高IQ
                age=25, phase=GamePhase.MAIN_LOOP,
                life_stage=LifeStage.EARLY_CAREER,
            )
            event = EventDefinition(
                event_id="evt_test", event_name="测试",
                pool="test_pool",
                mechanics=EventMechanics(
                    base_success_rate=0.01,  # 极低成功率
                    effort_bonus_max=0.0,
                    success_cap=1.0,
                    iq_dependency=1.0,
                ),
            )
            result = engine.settle(state, event, 0.1, step, 0.4)
            if result.record and not result.record.success:
                # 失败时暴击应该为NONE
                assert result.crit_tier == CritTier.NONE
                assert result.crit_multiplier == 1.0

    def test_iq_remains_static(self):
        """IQ在结算后不变"""
        rng = LayeredRandom(42)
        engine = SRVEngine(rng)
        state = GameState(
            game_id="test", seed=1,
            s_vector=SVector(W=50, IQ=75),
            age=25, phase=GamePhase.MAIN_LOOP,
            life_stage=LifeStage.EARLY_CAREER,
        )
        event = EventDefinition(
            event_id="evt_test", event_name="测试",
            pool="test_pool",
            mechanics=EventMechanics(
                base_success_rate=0.5,
                effort_bonus_max=0.3,
                success_cap=0.9,
                cost={"T": -10, "I": -5},
                yield_on_success={"W": 10, "S_val": 5},
                yield_on_fail={"I": -8},
                iq_dependency=0.5,
            ),
        )

        for step in range(5):
            result = engine.settle(state, event, 0.7, step, 0.4)
            state = result.new_state
            if result.game_over:
                break
            assert state.s_vector.IQ == 75, f"Step {step}: IQ changed to {state.s_vector.IQ}"


class TestForeseeV3:
    """推演预览v3测试"""

    def test_foresee_includes_crit_preview(self):
        """foresee结果包含crit_preview"""
        from backend.engine.srv_engine import calculate_foresee

        sv = SVector(W=50, IQ=70)
        mechanics = EventMechanics(
            base_success_rate=0.5,
            effort_bonus_max=0.3,
            success_cap=0.9,
            iq_dependency=0.8,
        )

        result = calculate_foresee(sv, 25, mechanics, 0.5, TimeConfig(), 0.4)
        assert result.crit_preview is not None
        assert result.crit_preview["crit_factor"] > 0
        assert result.crit_preview["iq_dependency"] == 0.8

    def test_high_iq_higher_crit_preview(self):
        """高IQ角色的暴击预览更高"""
        from backend.engine.srv_engine import calculate_foresee

        sv_low = SVector(W=50, IQ=30)
        sv_high = SVector(W=50, IQ=90)
        mechanics = EventMechanics(iq_dependency=0.8)

        r_low = calculate_foresee(sv_low, 25, mechanics, 0.5, TimeConfig(), 0.4)
        r_high = calculate_foresee(sv_high, 25, mechanics, 0.5, TimeConfig(), 0.4)

        assert r_high.crit_preview["base_rate"] > r_low.crit_preview["base_rate"]
