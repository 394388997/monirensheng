"""
Phase 3e: 重构v1新增模块测试
"""

import os
import pytest
from backend.engine.data_models import (
    SVector, GameState, GamePhase, LifeStage, Intent,
    CareerPath, CareerLevel, TriggerCondition,
    DIM_KEYS,
)
from backend.engine.career_registry import CareerRegistry
from backend.engine.family_registry import FamilyRegistry
from backend.engine.social_registry import SocialRegistry
from backend.engine.tag_modifier import TagModifierEngine
from backend.engine.progression_engine import ProgressionEngine
from backend.engine.event_system import EventSystem


@pytest.fixture
def events_root():
    return os.path.join(os.path.dirname(__file__), "..", "backend", "events", "data")


@pytest.fixture
def career_registry(events_root):
    return CareerRegistry(os.path.join(events_root, "careers"))


@pytest.fixture
def family_registry(events_root):
    return FamilyRegistry(os.path.join(events_root, "family_paths"))


@pytest.fixture
def social_registry(events_root):
    return SocialRegistry(os.path.join(events_root, "social_paths"))


class TestCareerRegistry:
    """职业路径注册表测试"""

    def test_load_careers(self, career_registry):
        """加载所有职业JSON"""
        careers = career_registry.get_all_careers()
        assert len(careers) >= 4  # teacher, doctor, programmer, freelancer, delivery_rider
        assert not career_registry.get_load_errors()

    def test_get_level_by_tag(self, career_registry):
        """通过标签查询职业等级"""
        level = career_registry.get_level_by_tag("career:teacher:assistant")
        assert level is not None
        assert level.title == "助理教师"
        assert level.level_index == 0

    def test_check_promotion_eligible(self, career_registry):
        """检查晋升条件 — 不满足时返回None"""
        state = GameState(
            game_id="test", seed=1,
            s_vector=SVector(W=20, S_val=30, T=50, E=50, I=45),
            tags=["career:teacher:assistant"],
            tag_age={"career:teacher:assistant": 10},
        )
        promo = career_registry.check_promotion_eligible(state, "career:teacher:assistant")
        # 应该有晋升机会（tag_age=10 >= 8，S_val=30 < 35 → 不满足）
        # 检查条件：需要S_val>=35
        assert promo is None  # S_val不够

    def test_check_promotion_eligible_satisfied(self, career_registry):
        """满足晋升条件"""
        state = GameState(
            game_id="test", seed=1,
            s_vector=SVector(W=20, S_val=40, T=50, E=50, I=45),
            tags=["career:teacher:assistant"],
            tag_age={"career:teacher:assistant": 10},
        )
        promo = career_registry.check_promotion_eligible(state, "career:teacher:assistant")
        assert promo is not None
        assert promo["next_level"] == "讲师"

    def test_terminal_level_no_promotion(self, career_registry):
        """终端职业无法晋升"""
        state = GameState(
            game_id="test", seed=1,
            s_vector=SVector(W=20, S_val=90, T=50, E=50, I=80),
            tags=["career:teacher:principal"],
            tag_age={"career:teacher:principal": 20},
        )
        promo = career_registry.check_promotion_eligible(state, "career:teacher:principal")
        assert promo is None  # 已是最高级


class TestFamilyRegistry:
    """家庭路径注册表测试"""

    def test_load_family_paths(self, family_registry):
        """加载家庭路径"""
        child_path = family_registry.get_child_path()
        parent_path = family_registry.get_parent_path()
        assert len(child_path) >= 6
        assert len(parent_path) >= 3
        assert not family_registry.get_load_errors()

    def test_get_interventions(self, family_registry):
        """获取干预事件"""
        interventions = family_registry.get_interventions("parents:elderly")
        assert len(interventions) >= 1
        assert interventions[0]["event_id"] == "evt_parents_hospital"

    def test_get_modifiers(self, family_registry):
        """获取标签修饰"""
        mod = family_registry.get_modifiers("parents:healthy")
        assert mod == {"E": 1}

    def test_no_interventions_for_unknown_tag(self, family_registry):
        """未知标签返回空列表"""
        assert family_registry.get_interventions("nonexistent_tag") == []


class TestSocialRegistry:
    """社会路径注册表测试"""

    def test_load_social_paths(self, social_registry):
        """加载社会路径"""
        housing = social_registry.get_housing_path()
        vehicle = social_registry.get_vehicle_path()
        assert len(housing) >= 3
        assert len(vehicle) >= 2
        assert not social_registry.get_load_errors()

    def test_get_modifiers(self, social_registry):
        """获取社会修饰"""
        mod = social_registry.get_modifiers("housing:has_house")
        assert mod is not None
        assert mod["W"] == 2

    def test_get_modifiers_default(self, social_registry):
        """无修饰标签返回None"""
        assert social_registry.get_modifiers("nonexistent") is None


class TestTagModifierEngine:
    """标签修饰引擎测试"""

    @pytest.fixture
    def modifier_engine(self, career_registry, family_registry, social_registry):
        return TagModifierEngine(career_registry, family_registry, social_registry)

    def test_calculate_modifiers_empty(self, modifier_engine):
        """空标签修饰为零"""
        sv = SVector()
        result = modifier_engine.calculate_modifiers([], {}, sv)
        assert all(v == 0 for v in result.values())

    def test_calculate_modifiers_with_tags(self, modifier_engine):
        """有标签时的修饰计算"""
        sv = SVector(W=50, S_val=50, T=50, E=50, I=50)
        result = modifier_engine.calculate_modifiers(
            ["parents:healthy", "housing:renting"],
            {"parents:healthy": 0, "housing:renting": 0},
            sv,
        )
        # parents:healthy → E+1, housing:renting → W-1
        assert result["E"] == pytest.approx(1.0)
        assert result["W"] == pytest.approx(-1.0)


class TestProgressionEngine:
    """渐进标签引擎测试"""

    @pytest.fixture
    def prog_engine(self, career_registry, family_registry, social_registry):
        return ProgressionEngine(career_registry, family_registry, social_registry)

    def test_tick_child_growth(self, prog_engine, family_registry):
        """(refactoring-v2) 子女标签自动推进 — 使用tag_age_years"""
        state = GameState(
            game_id="test", seed=1,
            s_vector=SVector(),
            tags=["child_stage:baby"],
            tag_age_years={"child_stage:baby": 4.0},  # >= auto_advance_age=3 years
        )
        prog_engine.tick(state)
        assert "child_stage:toddler" in state.tags
        assert "child_stage:baby" not in state.tags

    def test_tick_no_growth_if_not_time(self, prog_engine):
        """(refactoring-v2) 时间不够不推进"""
        state = GameState(
            game_id="test", seed=1,
            s_vector=SVector(),
            tags=["child_stage:baby"],
            tag_age_years={"child_stage:baby": 1.0},  # < auto_advance_age=3
        )
        prog_engine.tick(state)
        assert "child_stage:baby" in state.tags
        assert "child_stage:toddler" not in state.tags


class TestIntentPROMOTION:
    """PROMOTION意图测试"""

    def test_promotion_intent_exists(self):
        """PROMOTION是有效的Intent"""
        assert Intent.PROMOTION == "📈 晋升积累"
        assert Intent("📈 晋升积累") == Intent.PROMOTION


class TestTriggerConditionV1:
    """TriggerCondition v1新增字段测试"""

    def test_new_fields_default(self):
        tc = TriggerCondition()
        assert tc.tag_prefix_match == []
        assert tc.appearance_mode == "always"
        assert tc.appearance_probability == 1.0

    def test_new_fields_custom(self):
        tc = TriggerCondition(
            tag_prefix_match=["career:"],
            appearance_mode="probabilistic",
            appearance_probability=0.3,
        )
        assert tc.tag_prefix_match == ["career:"]
        assert tc.appearance_mode == "probabilistic"
        assert tc.appearance_probability == 0.3


class TestGameStateV1:
    """GameState v1新增字段测试"""

    def test_new_fields_default(self):
        state = GameState(game_id="test", seed=1)
        assert state.tag_age == {}
        assert state.triggered_once_events == []
        assert state.career_level == ""
        assert state.parents_state == "has_parents"
        assert state.housing_state == "renting"
        assert state.vehicle_state == "no_car"

    def test_has_tag_prefix(self):
        state = GameState(game_id="test", seed=1, tags=["career:teacher:assistant", "housing:renting"])
        assert state.has_tag_prefix("career:") is True
        assert state.has_tag_prefix("housing:") is True
        assert state.has_tag_prefix("vehicle:") is False

    def test_tag_age_tracking(self):
        state = GameState(game_id="test", seed=1)
        state.add_tags(["test_tag"])
        assert state.tag_age.get("test_tag") == 0
        state.increment_step()
        assert state.tag_age.get("test_tag", -1) >= 1

    def test_remove_tag_clears_age(self):
        state = GameState(game_id="test", seed=1, tags=["test_tag"])
        state.add_tags(["test_tag"])
        state.remove_tags(["test_tag"])
        assert state.tag_age.get("test_tag") is None


class TestBlackSwanEvents:
    """黑天鹅事件加载测试"""

    def test_black_swan_events_loaded(self, events_root):
        """黑天鹅事件能被事件系统加载"""
        es = EventSystem(events_root)
        black_swan_ids = [
            eid for eid in es.registry.get_all_ids()
            if es.registry.get_by_id(eid).pool == "black_swan"
        ]
        assert len(black_swan_ids) >= 2

    def test_black_swan_appearance_mode(self, events_root):
        """黑天鹅事件的appearance_mode正确"""
        es = EventSystem(events_root)
        lottery = es.registry.get_by_id("evt_lottery_win")
        if lottery:
            assert lottery.trigger.appearance_mode == "black_swan"
            assert lottery.trigger.appearance_probability == 0.02
