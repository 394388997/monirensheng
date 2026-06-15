"""
Phase 3b: 渐进标签引擎

驱动渐进标签的时间推移和自动升级。
- 每步推进标签时钟（tag_age递增）
- 检查自动升级条件（子女成长、父母老化、住房/车辆升级触发）
"""

from typing import Dict, List, Optional

from backend.engine.data_models import GameState
from backend.engine.career_registry import CareerRegistry
from backend.engine.family_registry import FamilyRegistry
from backend.engine.social_registry import SocialRegistry


class ProgressionEngine:
    """渐进标签时钟引擎"""

    def __init__(
        self,
        career_registry: Optional[CareerRegistry] = None,
        family_registry: Optional[FamilyRegistry] = None,
        social_registry: Optional[SocialRegistry] = None,
    ):
        self.career_registry = career_registry
        self.family_registry = family_registry
        self.social_registry = social_registry

    def tick(self, state: GameState):
        """
        推进渐进标签时钟

        在每个事件结算后调用（Step7.5）。
        负责：
        1. 子女阶段自动推进
        2. 父母状态自动推进
        3. 住房/车辆状态管理
        """
        # 1. 子女成长自动推进
        self._tick_child_growth(state)

        # 2. (v5) 父母不再自动推进 — 纯事件驱动

        # 3. 社会标签推进
        self._tick_social_tags(state)

    def _tick_child_growth(self, state: GameState):
        """检查子女标签并推进阶段"""
        child_tags = [t for t in state.tags if t.startswith("child_stage:")]
        if not child_tags:
            return

        if self.family_registry is None:
            return

        child_path = self.family_registry.get_child_path()
        if not child_path:
            return

        for tag in child_tags:
            tag_age = state.tag_age_years.get(tag, 0.0)  # (refactoring-v2)
            # 查找当前阶段在child_path中的位置
            current_idx = None
            for i, stage in enumerate(child_path):
                if stage.get("tag") == tag:
                    current_idx = i
                    break

            if current_idx is None or current_idx >= len(child_path) - 1:
                continue  # 已是最后阶段

            # 检查当前阶段的auto_advance_age
            auto_age = child_path[current_idx].get("auto_advance_age", 999)
            if tag_age >= auto_age:
                next_stage = child_path[current_idx + 1]
                # 自动推进
                state.remove_tags([tag])
                new_tag = next_stage.get("tag", "")
                if new_tag and new_tag not in state.tags:
                    state.add_tags([new_tag])

    def _tick_parents_aging(self, state: GameState):
        """检查父母状态并推进"""
        parent_tags = [t for t in state.tags if t.startswith("parents:")]
        if not parent_tags:
            return

        if self.family_registry is None:
            return

        parent_path = self.family_registry.get_parent_path()
        for tag in parent_tags:
            tag_age = state.tag_age_years.get(tag, 0.0)  # (refactoring-v2)
            for i, stage in enumerate(parent_path):
                if stage.get("tag") == tag and i < len(parent_path) - 1:
                    auto_age = parent_path[i].get("auto_advance_age", 999)
                    if tag_age >= auto_age:
                        next_stage = parent_path[i + 1]
                        state.remove_tags([tag])
                        new_tag = next_stage.get("tag", "")
                        if new_tag and new_tag not in state.tags:
                            state.add_tags([new_tag])

    def _tick_social_tags(self, state: GameState):
        """住房/车辆状态管理"""
        # 住房
        housing_tags = [t for t in state.tags if t.startswith("housing:")]
        if housing_tags and self.social_registry:
            housing_path = self.social_registry.get_housing_path()
            for tag in housing_tags:
                tag_age = state.tag_age_years.get(tag, 0.0)  # (refactoring-v2)
                for i, stage in enumerate(housing_path):
                    if stage.get("tag") == tag and i < len(housing_path) - 1:
                        auto_age = housing_path[i].get("auto_advance_age", 999)
                        if tag_age >= auto_age:
                            next_stage = housing_path[i + 1]
                            state.remove_tags([tag])
                            new_tag = next_stage.get("tag", "")
                            if new_tag and new_tag not in state.tags:
                                state.add_tags([new_tag])

        # 车辆
        vehicle_tags = [t for t in state.tags if t.startswith("vehicle:")]
        if vehicle_tags and self.social_registry:
            vehicle_path = self.social_registry.get_vehicle_path()
            for tag in vehicle_tags:
                tag_age = state.tag_age_years.get(tag, 0.0)  # (refactoring-v2)
                for i, stage in enumerate(vehicle_path):
                    if stage.get("tag") == tag and i < len(vehicle_path) - 1:
                        auto_age = vehicle_path[i].get("auto_advance_age", 999)
                        if tag_age >= auto_age:
                            next_stage = vehicle_path[i + 1]
                            state.remove_tags([tag])
                            new_tag = next_stage.get("tag", "")
                            if new_tag and new_tag not in state.tags:
                                state.add_tags([new_tag])
