"""
L1: 事件系统单元测试 (加载器+注册表+过滤器+权重)
"""

import os
import pytest
from backend.engine.data_models import (
    SVector, EventDefinition, LifeStage,
)
from backend.engine.event_system import (
    EventLoader, EventRegistry, EventFilter, WeightCalculator, EventSystem,
    FilterContext,
)


@pytest.fixture
def events_root():
    """事件目录路径"""
    return os.path.join(os.path.dirname(__file__), "..", "backend", "events", "data")


@pytest.fixture
def event_system(events_root):
    """创建事件系统实例"""
    return EventSystem(events_root)


class TestEventLoader:
    """事件加载器测试"""

    def test_load_all_events(self, events_root):
        """加载成功返回非空列表"""
        loader = EventLoader(events_root)
        events = loader.load_all()
        assert len(events) > 0
        assert len(loader.get_load_errors()) == 0

    def test_load_gaokao_event(self, events_root):
        """验证高考事件正确加载"""
        loader = EventLoader(events_root)
        events = loader.load_all()
        gaokao = [e for e in events if e.event_id == "evt_gaokao"]
        assert len(gaokao) == 1
        assert gaokao[0].event_name == "高考"
        assert 0.25 <= gaokao[0].mechanics.base_success_rate <= 0.45  # v6 gaokao
        assert gaokao[0].narration_trigger is True

    def test_load_nonexistent_dir(self):
        """不存在的目录应返回空列表"""
        loader = EventLoader("/nonexistent/path")
        events = loader.load_all()
        assert len(events) == 0
        assert len(loader.get_load_errors()) > 0


class TestEventRegistry:
    """事件注册表测试"""

    def test_register_and_get(self, event_system):
        """注册后可以通过ID获取"""
        event = event_system.registry.get_by_id("evt_gaokao")
        assert event is not None
        assert event.event_name == "高考"

    def test_pool_index(self, event_system):
        """池索引正确"""
        career_events = event_system.registry.get_pool_events("career_high_pressure")
        assert len(career_events) > 0

    def test_get_nonexistent(self, event_system):
        """获取不存在的事件返回None"""
        assert event_system.registry.get_by_id("nonexistent") is None

    def test_get_all_ids(self, event_system):
        """获取所有事件ID"""
        all_ids = event_system.registry.get_all_ids()
        assert len(all_ids) >= 15  # 至少15个事件


class TestEventFilter:
    """事件过滤器测试"""

    def test_filter_required_tags(self, event_system):
        """缺少required_tag的事件被过滤"""
        ef = EventFilter()
        ctx = FilterContext(
            age=25, tags=["married"],
            s_vector=SVector(), life_stage=LifeStage.EARLY_CAREER,
            steps_since_last_event={},
        )
        all_ids = event_system.registry.get_all_ids()
        passed = ef.filter(all_ids, event_system.registry, ctx)

        # 需要in_relationship的事件不应通过
        marriage_event = event_system.registry.get_by_id("evt_marriage")
        if marriage_event:
            # evt_marriage需要in_relationship标签，ctx中只有married
            assert "evt_marriage" not in passed

    def test_filter_forbidden_tags(self, event_system):
        """命中forbidden_tag的事件被过滤"""
        ef = EventFilter()
        ctx = FilterContext(
            age=25, tags=["married"],
            s_vector=SVector(), life_stage=LifeStage.EARLY_CAREER,
            steps_since_last_event={},
        )
        all_ids = event_system.registry.get_all_ids()
        passed = ef.filter(all_ids, event_system.registry, ctx)

        # evt_dating有forbidden_tags=["married"]
        assert "evt_dating" not in passed

    def test_filter_age_range(self, event_system):
        """年龄不匹配被过滤"""
        ef = EventFilter()
        ctx = FilterContext(
            age=10, tags=[],
            s_vector=SVector(), life_stage=LifeStage.GAOKAO_PREP,
            steps_since_last_event={},
        )
        all_ids = event_system.registry.get_all_ids()
        passed = ef.filter(all_ids, event_system.registry, ctx)
        # 10岁不应有太多事件
        assert len(passed) < len(all_ids)


class TestWeightCalculator:
    """权重计算器测试"""

    def test_intent_bonus(self, event_system):
        """意图匹配权重更高"""
        wc = WeightCalculator()
        sv = SVector()
        candidate_ids = event_system.registry.get_all_ids()

        weights_career = wc.calculate_weights(
            candidate_ids, event_system.registry, "💼 搏杀场", sv
        )
        weights_family = wc.calculate_weights(
            candidate_ids, event_system.registry, "🏠 避风港", sv
        )

        # 职业意图对职业事件的权重应更高
        career_event = "evt_internet_internship"
        family_event = "evt_family_dinner"

        if career_event in weights_career and career_event in weights_family:
            assert weights_career[career_event] >= weights_family[career_event]

        if family_event in weights_career and family_event in weights_family:
            assert weights_family[family_event] >= weights_career[family_event]

    def test_weight_minimum(self, event_system):
        """最低权重不低于0.1"""
        wc = WeightCalculator()
        sv = SVector()
        candidate_ids = event_system.registry.get_all_ids()
        weights = wc.calculate_weights(
            candidate_ids, event_system.registry, "💼 搏杀场", sv
        )
        for eid, w in weights.items():
            assert w >= 0.1, f"事件{eid}权重={w} < 0.1"


class TestEventSystemIntegration:
    """事件系统集成测试"""

    def test_reload(self, event_system):
        """热加载（reload）能正常工作"""
        count_before = len(event_system.registry.get_all_ids())
        event_system.reload()
        count_after = len(event_system.registry.get_all_ids())
        assert count_before == count_after
        assert count_after > 0

    def test_get_load_errors(self, event_system):
        """加载错误报告"""
        errors = event_system.get_load_errors()
        # 当前所有事件文件应该是合法的
        assert len(errors) == 0, f"存在加载错误: {errors}"
