"""
Phase 3b: 标签被动修饰引擎

每步汇总标签的被动修饰（来自职业/家庭/社会三大标签体系）。
"""

from typing import Dict, List, Optional

from backend.engine.data_models import SVector, DIM_KEYS
from backend.engine.career_registry import CareerRegistry
from backend.engine.family_registry import FamilyRegistry
from backend.engine.social_registry import SocialRegistry


class TagModifierEngine:
    """标签被动修饰引擎 —— 汇总三大体系的被动加成/惩罚"""

    def __init__(
        self,
        career_registry: Optional[CareerRegistry] = None,
        family_registry: Optional[FamilyRegistry] = None,
        social_registry: Optional[SocialRegistry] = None,
    ):
        self.career_registry = career_registry
        self.family_registry = family_registry
        self.social_registry = social_registry

    def calculate_modifiers(
        self,
        tags: List[str],
        tag_age: Dict[str, int],
        s_vector: SVector,
    ) -> Dict[str, float]:
        """
        汇总所有标签的被动修饰

        Returns:
            {"W": +3, "T": -5, ...}  — 各维度的加/减值
        """
        totals = {k: 0.0 for k in DIM_KEYS}

        for tag in tags:
            # 职业标签修饰（通过career_registry的level.modifier）
            if self.career_registry:
                level = self.career_registry.get_level_by_tag(tag)
                if level:
                    # CareerLevel的stat_requirements可视为修饰
                    for dim, val in level.stat_requirements.items():
                        if dim in totals:
                            totals[dim] += val * 0.05  # 微弱比例加成

            # 家庭标签修饰
            if self.family_registry:
                mod = self.family_registry.get_modifiers(tag)
                if mod:
                    for dim, val in mod.items():
                        if dim in totals:
                            totals[dim] += val

            # 社会标签修饰
            if self.social_registry:
                mod = self.social_registry.get_modifiers(tag)
                if mod:
                    for dim, val in mod.items():
                        if dim in totals:
                            totals[dim] += val

        return totals
