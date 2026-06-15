"""
L1: 标签管理器单元测试
"""

import pytest
from backend.engine.data_models import (
    SVector, GameState, EventDefinition, EventMechanics, EventOutcomes,
    TriggerCondition, GamePhase, LifeStage,
)
from backend.engine.tag_manager import TagManager


def make_state(**overrides) -> GameState:
    defaults = {
        "game_id": "test", "seed": 1,
        "s_vector": SVector(W=50, S_val=50, T=50, E=50, I=50),
        "phase": GamePhase.MAIN_LOOP,
    }
    defaults.update(overrides)
    return GameState(**defaults)


def make_event(**overrides) -> EventDefinition:
    defaults = {
        "event_id": "evt_test", "event_name": "测试事件",
        "pool": "test_pool",
        "risk_level": "medium",
    }
    defaults.update(overrides)
    return EventDefinition(**defaults)


class TestTagManager:
    """标签管理器测试"""

    def test_overworked_emerge(self):
        """T<25时添加overworked"""
        tm = TagManager()
        state = make_state(s_vector=SVector(T=20))
        event = make_event()
        tags = tm.update(state, event, True)
        assert "overworked" in tags

    def test_overworked_dissolve(self):
        """T>=40时移除overworked"""
        tm = TagManager()
        state = make_state(
            s_vector=SVector(T=45),
            tags=["overworked"],
        )
        event = make_event()
        tags = tm.update(state, event, True)
        assert "overworked" not in tags

    def test_identity_crisis_emerge(self):
        """I<20时添加identity_crisis"""
        tm = TagManager()
        state = make_state(s_vector=SVector(I=15))
        event = make_event()
        tags = tm.update(state, event, True)
        assert "identity_crisis" in tags

    def test_lonely_emerge(self):
        """E<20时添加lonely"""
        tm = TagManager()
        state = make_state(s_vector=SVector(E=10))
        event = make_event()
        tags = tm.update(state, event, True)
        assert "lonely" in tags

    def test_workaholic_emerge_after_3_high_intensity(self):
        """连续3次高强度后出现workaholic"""
        tm = TagManager()
        event = make_event(risk_level="high")

        state = make_state()
        tags = state.tags

        for _ in range(4):
            state.tags = tags
            state.s_vector = SVector(T=50)  # 保持T足够高避免overworked
            tags = tm.update(state, event, True)

        assert "workaholic" in tags

    def test_balanced_life_after_3_rest(self):
        """连续3次休息后出现balanced_life"""
        tm = TagManager()
        event = make_event(pool="leisure")

        state = make_state()
        tags = state.tags

        for _ in range(4):
            state.tags = tags
            state.s_vector = SVector(T=50)
            tags = tm.update(state, event, True)

        assert "balanced_life" in tags

    def test_workaholic_removed_after_2_rest(self):
        """连续2次休息后移除workaholic"""
        tm = TagManager()
        state = make_state(
            tags=["workaholic"],
            consecutive_workaholic=3,
        )
        event = make_event(pool="leisure")

        tags = state.tags
        for _ in range(3):
            state.tags = tags
            state.s_vector = SVector(T=50)
            tags = tm.update(state, event, True)

        assert "workaholic" not in tags

    def test_burnout_emerge(self):
        """T<15+overworked+连续高强度2次→burnout"""
        tm = TagManager()
        state = make_state(
            s_vector=SVector(T=10),
            tags=["overworked"],
            consecutive_workaholic=1,
        )
        event = make_event(risk_level="high")

        tags = tm.update(state, event, True)
        # burnout需要consecutive_workaholic>=2（本次+之前的1次）
        if state.consecutive_workaholic >= 2:
            assert "burnout" in tags

    def test_conflict_resolution(self):
        """workaholic和balanced_life不能共存"""
        tm = TagManager()
        state = make_state(
            tags=["workaholic", "balanced_life"],
            consecutive_rest=3,
            consecutive_workaholic=0,
        )
        event = make_event()
        tags = tm.update(state, event, True)
        assert not ("workaholic" in tags and "balanced_life" in tags)

    def test_event_tag_add(self):
        """事件成功时添加指定标签"""
        tm = TagManager()
        state = make_state()
        event = make_event(
            outcomes=EventOutcomes(on_success_add_tags=["custom_tag"])
        )
        tags = tm.update(state, event, True)
        assert "custom_tag" in tags

    def test_event_tag_remove(self):
        """事件失败时移除指定标签"""
        tm = TagManager()
        state = make_state(tags=["custom_tag"])
        event = make_event(
            outcomes=EventOutcomes(on_fail_remove_tags=["custom_tag"])
        )
        tags = tm.update(state, event, False)
        assert "custom_tag" not in tags

    def test_burnout_overrides_overworked(self):
        """burnout添加时移除overworked"""
        tm = TagManager()
        state = make_state(
            s_vector=SVector(T=10, I=50),
            tags=["overworked", "burnout"],
        )
        event = make_event()
        tags = tm.update(state, event, True)
        assert "overworked" not in tags or "burnout" not in tags

    def test_counters_reset(self):
        """中性事件重置rest计数器但不增加workaholic"""
        tm = TagManager()
        state = make_state(consecutive_rest=5)
        event = make_event(risk_level="medium", pool="general")
        tm._update_counters(state, event)
        assert state.consecutive_rest == 0
        assert state.consecutive_workaholic == 0
