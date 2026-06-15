"""
L1: SRV引擎单元测试 — 覆盖10步结算全流程
"""

import pytest
from backend.engine.math_utils import R, V, M_yield, M_cost, clamp_value
from backend.engine.random_gen import LayeredRandom, SeededRandom
from backend.engine.data_models import (
    SVector, GameState, EventDefinition, EventRecord,
    TriggerCondition, EventMechanics, EventOutcomes,
    GamePhase, LifeStage, Intent,
)
from backend.engine.srv_engine import SRVEngine, SettlementResult, calculate_foresee, ForeseeResult
from backend.engine.tag_manager import TagManager


def create_test_state(**overrides) -> GameState:
    """创建测试用游戏状态"""
    defaults = {
        "game_id": "test_game",
        "seed": 42,
        "character_name": "测试角色",
        "s_vector": SVector(W=50, S_val=50, T=50, E=50, I=50),
        "age": 25.0,
        "phase": GamePhase.MAIN_LOOP,
        "life_stage": LifeStage.EARLY_CAREER,
    }
    defaults.update(overrides)
    return GameState(**defaults)


def create_test_event(**overrides) -> EventDefinition:
    """创建测试用事件"""
    defaults = {
        "event_id": "evt_test",
        "event_name": "测试事件",
        "pool": "test_pool",
        "trigger": TriggerCondition(priority=5),
        "time_cost_years": 0.4,
        "choice_summary_template": "投入{0}精力处理测试事件",
        "mechanics": EventMechanics(
            base_success_rate=0.5,
            effort_bonus_max=0.30,
            success_cap=0.90,
            cost={"T": -10, "I": -5},
            yield_on_success={"S_val": 10, "W": 5},
            yield_on_fail={"I": -8},
        ),
        "risk_level": "medium",
    }
    defaults.update(overrides)
    return EventDefinition(**defaults)


class TestSRVEngineCore:
    """SRV引擎核心流程测试"""

    def test_normal_event_settle(self):
        """场景1: 正常事件执行"""
        rng = LayeredRandom(42)
        engine = SRVEngine(rng)
        state = create_test_state()
        event = create_test_event()

        result = engine.settle(state, event, 0.5, 0)

        assert result.game_over is False
        assert result.record is not None
        assert result.record.event_id == "evt_test"
        assert state.step_number == 1
        assert state.age == 25.4  # 25 + 0.4

    def test_step0_time_advance(self):
        """Step0: 时间推进"""
        rng = LayeredRandom(42)
        engine = SRVEngine(rng)
        state = create_test_state(age=20.0)
        event = create_test_event(time_cost_years=0.5)

        engine.settle(state, event, 0.5, 0)
        assert state.age == 20.5

    def test_step1_fate_dice(self):
        """Step1: 命运掷骰"""
        rng = LayeredRandom(42)
        engine = SRVEngine(rng)
        state = create_test_state()
        event = create_test_event()

        # 运行多次，至少应该看到成功和失败两种结果
        results = []
        for step in range(100):
            s = create_test_state()
            result = engine.settle(s, event, 0.5, step)
            results.append(result.record.success if result.record else None)

        successes = sum(1 for r in results if r)
        failures = sum(1 for r in results if r is False)
        # 成功率约在base=0.5附近
        assert successes > 20  # 至少有一些成功
        assert failures > 20  # 至少有一些失败

    def test_step2_force_cost(self):
        """Step2: 强制代价"""
        rng = LayeredRandom(42)
        engine = SRVEngine(rng)
        s_current = SVector(W=50, S_val=50, T=50, E=50, I=50)
        event = create_test_event(
            mechanics=EventMechanics(
                cost={"T": -20, "I": -10},
                yield_on_success={},
                yield_on_fail={},
                time_config=None,
            )
        )

        s_temp = engine._step2_force_cost(s_current, event, 0.5, 0.4)  # (refactoring-v2)
        assert s_temp.T < 50
        assert s_temp.I < 50

    def test_step2_force_cost_high_effort_more_cost(self):
        """Step2: 高投入度产生更大代价"""
        rng = LayeredRandom(42)
        engine = SRVEngine(rng)
        s_current = SVector(W=50, T=50)

        event_high_cost = EventDefinition(
            event_id="evt_cost",
            event_name="高代价事件",
            pool="test",
            mechanics=EventMechanics(cost={"T": -20}, yield_on_success={}, yield_on_fail={}, time_config=None),
        )

        s_low = engine._step2_force_cost(s_current.clone(), event_high_cost, 0.3, 0.4)  # (refactoring-v2)
        s_high = engine._step2_force_cost(s_current.clone(), event_high_cost, 0.9, 0.4)  # (refactoring-v2)

        # 高投入时代价更大（T下降更多）
        assert s_high.T < s_low.T

    def test_step3_success_uses_R(self):
        """Step3: 成功时使用R(x)计算收益"""
        rng = LayeredRandom(42)
        engine = SRVEngine(rng)
        s_temp = SVector(W=20, S_val=20, T=50, E=50, I=50)
        event = create_test_event(
            mechanics=EventMechanics(
                yield_on_success={"W": 20},
                yield_on_fail={},
            )
        )

        s_result = engine._step3_event_outcome(s_temp, event, 0.5, True)
        # W=20时R(20)=1.3, M_yield(0.5)=0.5, raw=20
        # actual=20*0.5*1.3=13
        # W从20升到33
        assert s_result.W > 30

    def test_step3_fail_uses_V(self):
        """Step3: 失败时使用V(x)计算惩罚"""
        rng = LayeredRandom(42)
        engine = SRVEngine(rng)
        s_temp = SVector(W=10, S_val=50, T=50, E=50, I=50)
        event = create_test_event(
            mechanics=EventMechanics(
                yield_on_success={},
                yield_on_fail={"W": -10},
            )
        )

        s_result = engine._step3_event_outcome(s_temp, event, 0.5, False)
        # W=10时V(10)=1+25/35≈1.71, M_cost(0.5)=0.5, raw=-10
        # actual=-10*0.5*1.71≈-8.57
        # W从10降到约1.43
        assert s_result.W < 10

    def test_step4_global_decay(self):
        """Step4: 全局场修正 - 岁月侵蚀"""
        rng = LayeredRandom(42)
        engine = SRVEngine(rng)
        s_result = SVector(W=50, S_val=50, T=50, E=50, I=50)

        s_after = engine._step4_global_field(s_result, 60.0)
        # 年龄大时侵蚀更严重
        assert s_after.T < 50
        assert s_after.E < 50
        assert s_after.I < 50
        # W有通胀侵蚀2%
        assert s_after.W < 50

    def test_step4_bucket_link(self):
        """Step4: 木桶连带 - T<20时E下降"""
        rng = LayeredRandom(42)
        engine = SRVEngine(rng)
        s_result = SVector(W=50, S_val=50, T=15, E=30, I=50)

        s_after = engine._step4_global_field(s_result, 25.0)
        # T<20导致E下降
        assert s_after.E < 30

    def test_step5_hard_clamp(self):
        """Step5: 硬钳制 - 直接测试clamp函数"""
        from backend.engine.math_utils import clamp_value
        # clamp函数直接测试
        assert clamp_value(-10, 0, 100) == 0
        assert clamp_value(150, 0, 100) == 100
        assert clamp_value(-5, 0, 100) == 0
        assert clamp_value(105, 0, 100) == 100
        assert clamp_value(50, 0, 100) == 50

        # 验证SRV引擎中step5正常工作（正常范围内）
        rng = LayeredRandom(42)
        engine = SRVEngine(rng)
        s_result = SVector(W=10, S_val=50, T=5, E=90, I=50)
        s_after = engine._step5_hard_clamp(s_result)
        assert s_after.W == 10
        assert s_after.T == 5
        assert s_after.E == 90

    def test_step6_natural_recovery(self):
        """Step6: 自然时间恢复"""
        rng = LayeredRandom(42)
        engine = SRVEngine(rng)
        s_final = SVector(T=20)

        s_after = engine._step6_natural_recovery(s_final, [])
        assert s_after.T > 20  # 基础恢复2.0

    def test_step6_recovery_with_workaholic(self):
        """Step6: workaholic标签减半恢复"""
        rng = LayeredRandom(42)
        engine = SRVEngine(rng)
        s_final = SVector(T=20)

        s_normal = engine._step6_natural_recovery(s_final.clone(), [])
        s_workaholic = engine._step6_natural_recovery(s_final.clone(), ["workaholic"])
        # workaholic恢复更少
        assert s_workaholic.T < s_normal.T

    def test_step6_recovery_with_balanced(self):
        """Step6: balanced_life标签加速恢复"""
        rng = LayeredRandom(42)
        engine = SRVEngine(rng)
        s_final = SVector(T=20)

        s_normal = engine._step6_natural_recovery(s_final.clone(), [])
        s_balanced = engine._step6_natural_recovery(s_final.clone(), ["balanced_life"])
        assert s_balanced.T > s_normal.T

    def test_step8_game_over_probability(self):
        """Step8: 崩盘结局概率 - W<5"""
        rng = LayeredRandom(42)
        engine = SRVEngine(rng)
        s_final = SVector(W=3, S_val=50, T=50, E=50, I=50)

        go_count = 0
        for step in range(200):
            go, reason = engine._step8_redline(s_final, step)
            if go:
                go_count += 1

        # W=3时p=(5-3)/10=0.2，200次期望约40次
        assert 10 < go_count < 80, f"GameOver次数={go_count}，期望约40"

    def test_step9_generate_record(self):
        """Step9: 生成回忆记录"""
        rng = LayeredRandom(42)
        engine = SRVEngine(rng)
        state = create_test_state()
        event = create_test_event()
        s_before = SVector(W=50, S_val=50, T=50, E=50, I=50)
        s_after = SVector(W=55, S_val=60, T=42, E=50, I=47)
        state.tags = ["employed"]

        record = engine._step9_generate_record(
            state, event, 0.7, True, s_before, s_after
        )
        assert record.event_id == "evt_test"
        assert record.success is True
        assert record.effort == 0.7
        assert record.tags_at_time == ["employed"]

    def test_event_log_capped_at_20(self):
        """回忆记录最多20条"""
        rng = LayeredRandom(42)
        engine = SRVEngine(rng)

        state = create_test_state()
        event = create_test_event(
            mechanics=EventMechanics(
                base_success_rate=0.95,
                cost={},
                yield_on_success={},
                yield_on_fail={},
            )
        )

        for step in range(30):
            s = state if step == 0 else state
            result = engine.settle(s, event, 0.5, step)
            state = result.new_state
            if result.game_over:
                break

        assert len(state.event_log) <= 20


class TestForesee:
    """推演预览测试"""

    def test_foresee_higher_effort_higher_rate(self):
        """高投入应有更高成功率"""
        sv = SVector(W=50, S_val=50, T=50, E=50, I=50)
        mechanics = EventMechanics(
            base_success_rate=0.4,
            effort_bonus_max=0.3,
            success_cap=0.9,
            cost={"T": -10},
            yield_on_success={"S_val": 10},
            yield_on_fail={},
        )

        r1 = calculate_foresee(sv, 25, mechanics, 0.3)
        r2 = calculate_foresee(sv, 25, mechanics, 0.8)
        assert r2.foresee_rate > r1.foresee_rate

    def test_foresee_higher_effort_higher_cost(self):
        """高投入应有更大代价"""
        sv = SVector(W=50, T=50)
        mechanics = EventMechanics(
            cost={"T": -10},
            yield_on_success={},
            yield_on_fail={},
        )

        r1 = calculate_foresee(sv, 25, mechanics, 0.3)
        r2 = calculate_foresee(sv, 25, mechanics, 0.8)
        assert abs(r2.foresee_cost.get("T", 0)) > abs(r1.foresee_cost.get("T", 0))

    def test_foresee_does_not_modify_state(self):
        """推演不修改游戏状态"""
        sv = SVector(W=50, S_val=50, T=50, E=50, I=50)
        sv_copy = sv.clone()
        mechanics = EventMechanics(
            cost={"T": -10},
            yield_on_success={"S_val": 10},
            yield_on_fail={},
        )

        calculate_foresee(sv, 25, mechanics, 0.5)
        # sv不应被修改
        assert sv.W == sv_copy.W
        assert sv.T == sv_copy.T


class TestPropertyBounds:
    """属性边界永不违法"""

    def test_properties_never_out_of_range(self):
        """属性永不在[0,100]范围之外"""
        rng = LayeredRandom(999)
        engine = SRVEngine(rng)

        for i in range(50):
            w = min(20 + i * 2, 100)
            t = min(30 + (i % 4) * 10, 100)
            e = min(40 + (i % 3) * 15, 100)
            i_val = min(25 + (i % 5) * 10, 100)
            state = create_test_state(
                s_vector=SVector(
                    W=w,
                    S_val=50,
                    T=t,
                    E=e,
                    I=i_val,
                ),
                age=20 + i * 0.8,
            )
            event = create_test_event()
            result = engine.settle(state, event, 0.3 + (i % 8) * 0.1, i)

            sv = result.new_state.s_vector
            for dim in ["W", "S_val", "T", "E", "I"]:
                val = getattr(sv, dim)
                assert 0 <= val <= 100, f"属性{dim}={val}越界，i={i}"


class TestEducationBonus:
    """(v6) 学历加成 — 辅助函数 + Step3 结算 + Foresee 预览"""

    def test_bonus_helper_master(self):
        """硕士学历返回+1"""
        from backend.engine.srv_engine import _education_raw_yield_bonus
        mechanics = EventMechanics(
            yield_on_success={"W": 10},
            education_bonus_dims=["W"],
        )
        assert _education_raw_yield_bonus("master", "W", mechanics) == 1.0

    def test_bonus_helper_doctor(self):
        """博士学历返回+2"""
        from backend.engine.srv_engine import _education_raw_yield_bonus
        mechanics = EventMechanics(
            yield_on_success={"W": 10},
            education_bonus_dims=["W"],
        )
        assert _education_raw_yield_bonus("doctor", "W", mechanics) == 2.0

    def test_bonus_helper_dim_not_declared(self):
        """未声明的维度不加成"""
        from backend.engine.srv_engine import _education_raw_yield_bonus
        mechanics = EventMechanics(
            yield_on_success={"W": 10, "S_val": 5},
            education_bonus_dims=["S_val"],
        )
        assert _education_raw_yield_bonus("doctor", "W", mechanics) == 0.0
        assert _education_raw_yield_bonus("master", "S_val", mechanics) == 1.0

    def test_bonus_helper_non_degree(self):
        """本/专/高中不返回加成"""
        from backend.engine.srv_engine import _education_raw_yield_bonus
        mechanics = EventMechanics(education_bonus_dims=["W"])
        assert _education_raw_yield_bonus("bachelor", "W", mechanics) == 0.0
        assert _education_raw_yield_bonus("associate", "W", mechanics) == 0.0
        assert _education_raw_yield_bonus("high_school", "W", mechanics) == 0.0

    def test_bonus_helper_none_or_empty(self):
        """空学历安全返回0"""
        from backend.engine.srv_engine import _education_raw_yield_bonus
        mechanics = EventMechanics(education_bonus_dims=["W"])
        assert _education_raw_yield_bonus(None, "W", mechanics) == 0.0
        assert _education_raw_yield_bonus("", "W", mechanics) == 0.0

    def test_education_bonus_dims_default(self):
        """默认 education_bonus_dims 为空列表"""
        mechanics = EventMechanics()
        assert mechanics.education_bonus_dims == []

    def test_step3_master_bonus(self):
        """Step3: 硕士 raw_yield+1 生效"""
        rng = LayeredRandom(42)
        engine = SRVEngine(rng)
        s_temp = SVector(W=50, S_val=50, T=50, E=50, I=50)
        event = create_test_event(
            mechanics=EventMechanics(
                yield_on_success={"W": 10},
                yield_on_fail={},
                education_bonus_dims=["W"],
            )
        )
        state = create_test_state(education="master")
        s_result = engine._step3_event_outcome(s_temp, event, 0.5, True, state=state)
        # raw=10+1=11, R(50)=1.0, M_yield(0.5)=0.5 → actual=5.5
        assert s_result.W == 55.5

    def test_step3_doctor_bonus(self):
        """Step3: 博士 raw_yield+2 生效"""
        rng = LayeredRandom(42)
        engine = SRVEngine(rng)
        s_temp = SVector(W=50, S_val=50, T=50, E=50, I=50)
        event = create_test_event(
            mechanics=EventMechanics(
                yield_on_success={"W": 10},
                yield_on_fail={},
                education_bonus_dims=["W"],
            )
        )
        state = create_test_state(education="doctor")
        s_result = engine._step3_event_outcome(s_temp, event, 0.5, True, state=state)
        # raw=10+2=12, R(50)=1.0, M_yield(0.5)=0.5 → actual=6.0
        assert s_result.W == 56.0

    def test_step3_education_bonus_state_none(self):
        """Step3: state=None 不加成不崩溃"""
        rng = LayeredRandom(42)
        engine = SRVEngine(rng)
        s_temp = SVector(W=50, S_val=50, T=50, E=50, I=50)
        event = create_test_event(
            mechanics=EventMechanics(
                yield_on_success={"W": 10},
                yield_on_fail={},
                education_bonus_dims=["W"],
            )
        )
        s_result = engine._step3_event_outcome(s_temp, event, 0.5, True, state=None)
        # raw=10, R(50)=1.0, M(0.5)=0.5 → actual=5.0
        assert s_result.W == 55.0

    def test_step3_bachelor_no_bonus(self):
        """Step3: 本科学历不加成 (只有硕士/博士加)"""
        rng = LayeredRandom(42)
        engine = SRVEngine(rng)
        s_temp = SVector(W=50, S_val=50, T=50, E=50, I=50)
        event = create_test_event(
            mechanics=EventMechanics(
                yield_on_success={"W": 10},
                yield_on_fail={},
                education_bonus_dims=["W"],
            )
        )
        state = create_test_state(education="bachelor")
        s_result = engine._step3_event_outcome(s_temp, event, 0.5, True, state=state)
        # raw=10 (no bonus), R(50)=1.0, M(0.5)=0.5 → actual=5.0
        assert s_result.W == 55.0

    def test_step3_only_success_branch(self):
        """Step3: 失败分支不应用学历加成"""
        rng = LayeredRandom(42)
        engine = SRVEngine(rng)
        s_temp = SVector(W=50, S_val=50, T=50, E=50, I=50)
        event = create_test_event(
            mechanics=EventMechanics(
                yield_on_success={},
                yield_on_fail={"W": -10},
                education_bonus_dims=["W"],
            )
        )
        state = create_test_state(education="doctor")
        s_result = engine._step3_event_outcome(s_temp, event, 0.5, False, state=state)
        # 失败惩罚不加学历加成，raw=-10, V(50)=1.0, M_cost(0.5)=0.5 → actual=-5.0
        assert s_result.W == 45.0

    def test_foresee_master_bonus(self):
        """Foresee: 传入 education="master" 预览含学历加成"""
        sv = SVector(W=50, S_val=50, T=50, E=50, I=50)
        mechanics = EventMechanics(
            yield_on_success={"W": 10},
            yield_on_fail={},
            education_bonus_dims=["W"],
        )
        r_no = calculate_foresee(sv, 25, mechanics, 0.5)
        r_master = calculate_foresee(sv, 25, mechanics, 0.5, education="master")
        r_doctor = calculate_foresee(sv, 25, mechanics, 0.5, education="doctor")
        # 硕士 > 无加成 > 但 raw_yield 多1 → 实际 yield_success 更高
        assert r_master.foresee_yield_success["W"] > r_no.foresee_yield_success["W"]
        # 博士 > 硕士
        assert r_doctor.foresee_yield_success["W"] > r_master.foresee_yield_success["W"]

    def test_foresee_no_education_backward_compat(self):
        """Foresee: 不传 education 与旧行为一致"""
        sv = SVector(W=50, S_val=50, T=50, E=50, I=50)
        mechanics = EventMechanics(
            yield_on_success={"W": 10},
            yield_on_fail={},
            education_bonus_dims=["W"],
        )
        r = calculate_foresee(sv, 25, mechanics, 0.5)
        # 不传 education → bonus=0，与之前一致
        assert "W" in r.foresee_yield_success

    def test_integration_full_settle_with_bonus(self):
        """集成: 完整 settle 管线含学历加成"""
        rng = LayeredRandom(42)
        engine = SRVEngine(rng)
        state = create_test_state(education="doctor", s_vector=SVector(W=50, S_val=50, T=50, E=50, I=50))
        event = create_test_event(
            mechanics=EventMechanics(
                base_success_rate=0.95,
                cost={"T": -5},
                yield_on_success={"W": 20, "S_val": 10},
                yield_on_fail={"W": -5},
                education_bonus_dims=["W", "S_val"],
            )
        )
        result = engine.settle(state, event, 0.5, 0)
        assert result.record is not None
        assert result.game_over is False
        # 博士加成 +2 per dim，已经数学公式后体现到最终状态
        # 至少属性不会越界
        sv = result.new_state.s_vector
        for dim in ["W", "S_val", "T", "E", "I"]:
            assert 0 <= getattr(sv, dim) <= 100
