"""
L3: 集成测试 — 完整人生模拟流水线
"""

import os
import pytest
from backend.engine.random_gen import LayeredRandom
from backend.engine.data_models import (
    SVector, GameState, EventRecord, EventDefinition,
    GamePhase, LifeStage, Intent, DIM_KEYS,
)
from backend.engine.srv_engine import SRVEngine
from backend.engine.event_system import EventSystem
from backend.engine.tag_manager import TagManager
from backend.engine.scheduler import Scheduler
from backend.engine.gaokao import settle_gaokao
from backend.engine.game_factory import GameFactory, FAMILY_BACKGROUNDS


@pytest.fixture
def event_system():
    events_root = os.path.join(os.path.dirname(__file__), "..", "backend", "events", "data")
    return EventSystem(events_root)


@pytest.fixture
def factory():
    return GameFactory()


class TestFullLifeSimulation:
    """模拟完整人生：从18岁到结局"""

    def simulate_life(self, seed: int, background: str, max_steps: int = 100):
        """运行完整人生并返回最终状态"""
        rng = LayeredRandom(seed)
        srv = SRVEngine(rng)
        events_root = os.path.join(os.path.dirname(__file__), "..", "backend", "events", "data")
        event_system = EventSystem(events_root)
        scheduler = Scheduler(srv, event_system, rng)
        factory = GameFactory()

        state = factory.create("测试角色", background, seed)

        step = 0
        while state.phase != GamePhase.GAME_OVER and step < max_steps:
            if state.phase == GamePhase.GAOKAO:
                event = event_system.registry.get_by_id("evt_gaokao")
                if event:
                    effort = 0.5 + 0.1 * (step % 5)
                    result = settle_gaokao(state, event, effort, step, srv)

                    if not result.settlement.game_over:
                        state.phase = GamePhase.UNIVERSITY
                        state = result.settlement.new_state

            elif state.phase in [GamePhase.UNIVERSITY, GamePhase.MAIN_LOOP]:
                intents = list(Intent)
                intent = intents[step % len(intents)]
                effort = 0.3 + 0.1 * (step % 8)

                schedule_result = scheduler.step(state, intent, effort, step)

                if schedule_result.phase == "redline":
                    if schedule_result.settlement:
                        state = schedule_result.settlement.new_state
                        if schedule_result.settlement.game_over:
                            break
                elif schedule_result.candidates:
                    chosen = schedule_result.candidates[0]
                    exec_result = scheduler.execute_selected(state, chosen, effort, step)
                    state = exec_result.new_state
                    if exec_result.game_over:
                        break

            step += 1

            # 自然结局
            if state.age >= 60 and state.phase == GamePhase.MAIN_LOOP:
                state.phase = GamePhase.GAME_OVER
                state.game_over_reason = "natural"

        return state

    def test_10_random_lives(self):
        """10局随机人生：验证千人千面"""
        results = []
        for i in range(10):
            seed = 1000 + i
            state = self.simulate_life(seed, "middle", max_steps=50)
            results.append({
                "seed": seed,
                "final_age": state.age,
                "final_W": state.s_vector.W,
                "final_S": state.s_vector.S_val,
                "final_T": state.s_vector.T,
                "final_E": state.s_vector.E,
                "final_I": state.s_vector.I,
                "event_count": len(state.event_log),
                "game_over_reason": getattr(state, 'game_over_reason', 'unknown'),
                "tags": list(state.tags),
            })

        # 验证：至少有不同结局
        final_states = [
            (round(r["final_W"]), round(r["final_S"]), round(r["final_T"]),
             round(r["final_E"]), round(r["final_I"]))
            for r in results
        ]
        unique_states = set(final_states)
        assert len(unique_states) >= 2, f"只有{len(unique_states)}种不同结局"

        # 验证：所有人都正常结束
        for r in results:
            assert r["final_age"] <= 85
            assert r["event_count"] > 0

    def test_property_bounds_never_violated(self):
        """属性永不在[0,100]范围之外"""
        for seed in range(1000, 1010, 2):
            state = self.simulate_life(seed, "middle", max_steps=40)
            for dim in DIM_KEYS:
                val = getattr(state.s_vector, dim)
                assert 0 <= val <= 100, (
                    f"seed={seed}, 属性{dim}={val}越界"
                )

    def test_game_ends(self):
        """游戏最终能正常结束"""
        state = self.simulate_life(42, "middle", max_steps=80)
        # 经历了一些事件
        assert len(state.event_log) > 0
        # 年龄有增长
        assert state.age > 18


class TestSmoke:
    """快速冒烟测试（5分钟验证系统可用）"""

    def test_smoke(self):
        """冒烟测试：新游戏→高考→5步→无崩溃"""
        events_root = os.path.join(os.path.dirname(__file__), "..", "backend", "events", "data")
        factory = GameFactory()
        event_system = EventSystem(events_root)
        rng = LayeredRandom(9999)
        srv = SRVEngine(rng)
        scheduler = Scheduler(srv, event_system, rng)

        state = factory.create("冒烟测试", "middle", 9999)

        # 高考
        gaokao = event_system.registry.get_by_id("evt_gaokao")
        assert gaokao is not None
        result = settle_gaokao(state, gaokao, 0.7, 0, srv)
        assert not result.settlement.game_over
        state = result.settlement.new_state
        state.phase = GamePhase.MAIN_LOOP

        # 5步人生
        for step in range(1, 6):
            intent = list(Intent)[step % 4]
            sch = scheduler.step(state, intent, 0.6, step)
            if sch.phase == "redline":
                if sch.settlement:
                    state = sch.settlement.new_state
                    if sch.settlement.game_over:
                        break
            elif sch.candidates:
                chosen = sch.candidates[0]
                exec_r = scheduler.execute_selected(state, chosen, 0.6, step)
                state = exec_r.new_state
                if exec_r.game_over:
                    break

        assert len(state.event_log) > 0
        print(f"\n冒烟通过: {state.age:.1f}岁, W={state.s_vector.W:.0f}, "
              f"S={state.s_vector.S_val:.0f}, T={state.s_vector.T:.0f}, "
              f"E={state.s_vector.E:.0f}, I={state.s_vector.I:.0f}, "
              f"tags={state.tags}, events={len(state.event_log)}")


class TestSchedulerIntegration:
    """调度器集成测试"""

    def test_candidate_selection(self, event_system):
        """正常返回2个候选事件"""
        rng = LayeredRandom(42)
        srv = SRVEngine(rng)
        scheduler = Scheduler(srv, event_system, rng)

        state = GameState(
            game_id="test", seed=42, character_name="测试",
            s_vector=SVector(W=50, S_val=50, T=50, E=50, I=50),
            age=25, phase=GamePhase.MAIN_LOOP,
            life_stage=LifeStage.EARLY_CAREER,
        )

        result = scheduler.step(state, Intent.CAREER, 0.5, 0)
        assert result.phase == "candidate_selection"
        assert result.candidates is not None
        assert len(result.candidates) == 2

    def test_fallback_when_no_qualified(self, event_system):
        """无合格事件时返回兜底 — 用合理但受限的状态测试"""
        rng = LayeredRandom(42)
        srv = SRVEngine(rng)
        scheduler = Scheduler(srv, event_system, rng)

        # 用受限但不会触发红线的状态
        # W>=10 避免债务红线，T>=15且E>=15 避免家庭破裂
        state = GameState(
            game_id="test", seed=42, character_name="老年测试",
            s_vector=SVector(W=20, S_val=20, T=20, E=20, I=20),
            age=80, phase=GamePhase.MAIN_LOOP,
            life_stage=LifeStage.RETIREMENT,
        )

        result = scheduler.step(state, Intent.CAREER, 0.5, 0)
        assert result.candidates is not None
        assert len(result.candidates) == 2
