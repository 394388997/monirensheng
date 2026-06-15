"""
E1: 标签管理器 — 涌现式标签原子单元

管理游戏中的所有标签：基于属性阈值的涌现、基于行为的增减、事件指定的增删。
"""

from typing import Set, List
from backend.engine.data_models import GameState, SVector, EventDefinition


class TagManager:
    """标签涌现与生命周期管理"""

    def __init__(self):
        pass

    def update(
        self,
        state: GameState,
        event: EventDefinition,
        is_success: bool,
    ) -> List[str]:
        """
        完整标签更新流程

        执行顺序：
        1. 更新行为计数器
        2. 移除失效标签（基于属性恢复）
        3. 添加涌现标签（基于属性阈值）
        4. 移除失效标签（基于行为改变）
        5. 添加涌现标签（基于行为序列）
        6. 事件指定的标签变更
        7. 处理互斥标签
        8. 特殊关联标签处理
        """
        tags = list(state.tags)
        s = state.s_vector

        # 1. 更新行为计数器
        self._update_counters(state, event)

        # 2. 基于属性恢复的移除
        tags = self._dissolve_by_attribute(tags, s)

        # 3. 基于属性阈值的添加
        tags = self._emerge_by_attribute(tags, s)

        # 4. 基于行为改变的移除
        tags = self._dissolve_by_behavior(tags, state)

        # 5. 基于行为序列的添加
        tags = self._emerge_by_behavior(tags, state)

        # 6. 事件指定的标签变更
        outcomes = event.outcomes
        if is_success:
            for t in outcomes.on_success_add_tags:
                if t not in tags:
                    tags.append(t)
            for t in outcomes.on_success_remove_tags:
                if t in tags:
                    tags.remove(t)
        else:
            for t in outcomes.on_fail_add_tags:
                if t not in tags:
                    tags.append(t)
            for t in outcomes.on_fail_remove_tags:
                if t in tags:
                    tags.remove(t)

        # 7. 互斥标签处理
        tags = self._resolve_conflicts(tags, state)

        # 8. 特殊关联标签
        tags = self._resolve_linked_tags(tags, state)

        return tags

    def _update_counters(self, state: GameState, event: EventDefinition):
        """更新行为计数器"""
        is_high_intensity = (
            event.risk_level == "high" or "高强度" in event.event_name
        )
        is_rest_or_family = event.pool in [
            "leisure", "family_interaction", "self_improvement"
        ]

        if is_high_intensity:
            state.consecutive_workaholic += 1
            state.consecutive_rest = 0
        elif is_rest_or_family:
            state.consecutive_workaholic = 0
            state.consecutive_rest += 1
        else:
            state.consecutive_rest = 0

    def _emerge_by_attribute(self, tags: List[str], s: SVector) -> List[str]:
        """基于属性阈值添加标签"""
        checks = [
            ("overworked", s.T < 25),
            ("identity_crisis", s.I < 20),
            ("lonely", s.E < 20),
        ]
        for name, condition in checks:
            if condition and name not in tags:
                tags.append(name)
        return tags

    def _dissolve_by_attribute(self, tags: List[str], s: SVector) -> List[str]:
        """基于属性阈值移除标签"""
        checks = [
            ("overworked", s.T >= 40),
            ("burnout", s.T >= 30),
            ("identity_crisis", s.I >= 40),
            ("lonely", s.E >= 40),
        ]
        for name, condition in checks:
            if condition and name in tags:
                tags.remove(name)
        return tags

    def _emerge_by_behavior(self, tags: List[str], state: GameState) -> List[str]:
        """基于行为序列添加标签"""
        # workaholic: 连续3次高强度
        if state.consecutive_workaholic >= 3 and "workaholic" not in tags:
            tags.append("workaholic")

        # burnout: 已有overworked，连续高强度2次，且T<15
        if (
            "overworked" in tags
            and state.consecutive_workaholic >= 2
            and state.s_vector.T < 15
            and "burnout" not in tags
        ):
            tags.append("burnout")

        # balanced_life: 连续3次休息/家庭
        if state.consecutive_rest >= 3 and "balanced_life" not in tags:
            tags.append("balanced_life")

        return tags

    def _dissolve_by_behavior(self, tags: List[str], state: GameState) -> List[str]:
        """基于行为改变移除标签"""
        # workaholic移除：连续2次休息
        if state.consecutive_rest >= 2 and "workaholic" in tags:
            tags.remove("workaholic")

        # balanced_life移除：有1次高强度
        if state.consecutive_workaholic >= 1 and "balanced_life" in tags:
            tags.remove("balanced_life")

        # burnout移除：需要T恢复且连续休息3步
        if (
            state.consecutive_rest >= 3
            and "burnout" in tags
            and state.s_vector.T >= 30
        ):
            tags.remove("burnout")

        return tags

    def _resolve_conflicts(self, tags: List[str], state: GameState) -> List[str]:
        """互斥标签处理"""
        # workaholic vs balanced_life
        if "workaholic" in tags and "balanced_life" in tags:
            if state.consecutive_rest >= state.consecutive_workaholic:
                # 保留balanced_life，移除workaholic
                if "workaholic" in tags:
                    tags.remove("workaholic")
            else:
                if "balanced_life" in tags:
                    tags.remove("balanced_life")

        # burnout包含了overworked的含义
        if "burnout" in tags and "overworked" in tags:
            tags.remove("overworked")

        return tags

    def _resolve_linked_tags(self, tags: List[str], state: GameState) -> List[str]:
        """特殊关联标签"""
        # identity_crisis + workaholic + T<15 → 潜在的burnout升级
        if (
            "identity_crisis" in tags
            and "workaholic" in tags
            and state.s_vector.T < 15
            and "burnout" not in tags
        ):
            tags.append("burnout")

        return tags
