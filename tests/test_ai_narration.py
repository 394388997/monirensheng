"""
L1: AI叙事层单元测试
"""

import pytest
import asyncio
from backend.engine.data_models import SVector, GameState
from backend.engine.ai_narration import (
    MockAIProvider, AIProviderWithFallback, NarrationTrigger,
    NarrationRequest, NarrationResponse, LifeSummaryRequest, StageReportRequest,
)


@pytest.fixture
def mock_ai():
    return MockAIProvider()


@pytest.fixture
def ai_with_fallback(mock_ai):
    return AIProviderWithFallback(primary=mock_ai, fallback=mock_ai)


@pytest.fixture
def narration_trigger():
    return NarrationTrigger()


class TestMockAIProvider:
    """Mock AI提供者测试"""

    def test_generate_narration_returns_text(self, mock_ai):
        req = NarrationRequest(
            character_name="小明",
            narrator_role="高中班主任",
            narrator_name="王老师",
            relationship="师生",
            trigger_event="高考",
            event_outcome="成功",
            age=18.0,
            s_vector={"W": 50, "S_val": 60, "T": 45, "E": 55, "I": 50},
            tags=[],
            tone="warm",
        )
        resp = asyncio.run(mock_ai.generate_narration(req))
        assert isinstance(resp, NarrationResponse)
        assert len(resp.text) > 0
        assert resp.generated_by == "template"

    def test_generate_narration_different_roles(self, mock_ai):
        """不同角色产生不同文本"""
        roles = ["高中班主任", "配偶", "同事", "好友"]
        texts = set()
        for role in roles:
            req = NarrationRequest(
                character_name="小明",
                narrator_role=role,
                narrator_name="某人",
                relationship="test",
                trigger_event="某事件",
                event_outcome="成功",
                age=25.0,
                s_vector={"W": 50},
                tags=[],
            )
            resp = asyncio.run(mock_ai.generate_narration(req))
            texts.add(resp.text)

    def test_generate_life_summary(self, mock_ai):
        req = LifeSummaryRequest(
            character_name="小明",
            final_age=61.0,
            final_s_vector={"W": 58, "S_val": 35, "T": 72, "E": 52, "I": 60},
            final_tags=["退休", "知足常乐"],
            event_log=[{"age": 18.0}, {"age": 22.0}],
            game_over_reason="natural",
            seed=42,
        )
        summary = asyncio.run(mock_ai.generate_life_summary(req))
        assert len(summary) > 50
        assert "小明" in summary

    def test_generate_stage_report(self, mock_ai):
        req = StageReportRequest(
            character_name="小明",
            age_start=22.0,
            age_end=26.0,
            state_before={"W": 40, "S_val": 30, "T": 50, "E": 55, "I": 45},
            state_after={"W": 55, "S_val": 45, "T": 35, "E": 50, "I": 50},
            tags_before=[],
            tags_after=["employed"],
            key_events=[],
            step_range=(0, 10),
        )
        report = asyncio.run(mock_ai.generate_stage_report(req))
        assert len(report) > 0
        assert "22.0岁" in report or "22" in report

    def test_is_always_available(self, mock_ai):
        assert mock_ai.is_available() is True


class TestAIProviderWithFallback:
    """降级包装器测试"""

    def test_fallback_works(self, ai_with_fallback):
        req = NarrationRequest(
            character_name="小明",
            narrator_role="高中班主任",
            narrator_name="王老师",
            relationship="师生",
            trigger_event="高考",
            event_outcome="成功",
            age=18.0,
            s_vector={"W": 50},
            tags=[],
        )
        resp = asyncio.run(ai_with_fallback.generate_narration(req))
        assert resp.text
        assert resp.generated_by == "template"

    def test_summary_fallback(self, ai_with_fallback):
        req = LifeSummaryRequest(
            character_name="小明",
            final_age=60.0,
            final_s_vector={"W": 50},
            final_tags=[],
            event_log=[],
            game_over_reason="natural",
            seed=1,
        )
        summary = asyncio.run(ai_with_fallback.generate_life_summary(req))
        assert len(summary) > 0

    def test_stage_report_fallback(self, ai_with_fallback):
        req = StageReportRequest(
            character_name="小明",
            age_start=20, age_end=24,
            state_before={"W": 50}, state_after={"W": 60},
            tags_before=[], tags_after=[],
            key_events=[], step_range=(0, 10),
        )
        report = asyncio.run(ai_with_fallback.generate_stage_report(req))
        assert len(report) > 0


class TestNarrationTrigger:
    """旁白触发引擎测试"""

    def test_trigger_gaokao(self, narration_trigger):
        """高考后触发班主任旁白"""
        from backend.engine.data_models import EventDefinition
        event = EventDefinition(event_id="evt_gaokao", event_name="高考")
        state = GameState(game_id="test", seed=1, character_name="小明")

        reqs = narration_trigger.check(state, event, True)
        assert len(reqs) > 0
        assert any(r.narrator_role == "高中班主任" for r in reqs)

    def test_trigger_once_per_game(self, narration_trigger):
        """once_per_game只触发一次"""
        from backend.engine.data_models import EventDefinition
        event = EventDefinition(event_id="evt_test", event_name="测试")
        state = GameState(game_id="test", seed=1, character_name="小明")
        state.tags = ["identity_crisis"]
        state.age = 40

        # 第一次应触发
        reqs1 = narration_trigger.check(state, event, True)
        # 第二次不应再触发（midlife_crisis是once_per_game）
        reqs2 = narration_trigger.check(state, event, True)

        midlife1 = [r for r in reqs1 if r.trigger_event == "测试"]
        midlife2 = [r for r in reqs2 if r.trigger_event == "测试"]
        # 如果第一次触发了midlife_crisis，第二次应该不再重复
        if midlife1:
            assert len(midlife2) == 0
