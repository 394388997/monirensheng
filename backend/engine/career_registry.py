"""
Phase 3b: 职业路径注册表

加载 events/data/careers/*.json，提供职业晋升查询。
"""

import json
import os
from pathlib import Path
from typing import List, Dict, Optional

from backend.engine.data_models import CareerPath, CareerLevel, GameState


# (v4) 六大门类 → 职业 ID 映射
CATEGORY_CAREERS = {
    "理工科技": ["programmer", "data_analyst", "architect", "pilot"],
    "医药卫生": ["doctor", "counselor"],
    "教育人文": ["teacher", "professor", "journalist"],
    "政法公管": ["lawyer", "police_officer", "diplomat"],
    "经济商科": ["accountant", "investment_banker", "salesperson", "content_creator"],
    "实用技能": ["chef", "farmer", "construction_worker", "delivery_rider", "freelancer"],
}

CATEGORY_NAMES = {
    "理工科技": "🔬 理工科技",
    "医药卫生": "🏥 医药卫生",
    "教育人文": "📖 教育人文",
    "政法公管": "⚖️ 政法公管",
    "经济商科": "💰 经济商科",
    "实用技能": "🛠️ 实用技能",
}

# 学历标签
EDUCATION_LABELS = {
    "high_school": "🎓 高中",
    "associate": "🎓 专科",
    "bachelor": "🎓 本科",
    "master": "🎓 硕士",
    "doctor": "🎓 博士",
}


class CareerRegistry:
    """职业路径注册表"""

    def __init__(self, careers_root: str = None):
        self._careers: Dict[str, CareerPath] = {}
        self._tag_to_career: Dict[str, str] = {}  # 子级标签 → career_id
        self._tag_to_level: Dict[str, CareerLevel] = {}
        self._load_errors: List[Dict] = []
        if careers_root:
            self.load(careers_root)

    def load(self, careers_root: str):
        """加载职业路径JSON文件"""
        root = Path(careers_root)
        if not root.exists():
            return

        for json_path in root.rglob("*.json"):
            try:
                with open(json_path, 'r', encoding='utf-8') as f:
                    raw = json.load(f)

                if isinstance(raw, list):
                    items = raw
                else:
                    items = [raw]

                for item in items:
                    levels = [
                        CareerLevel(**lv) for lv in item.get("levels", [])
                    ]
                    cp = CareerPath(
                        career_id=item["career_id"],
                        career_name=item.get("career_name", ""),
                        entry_tag=item.get("entry_tag", ""),
                        levels=levels,
                    )
                    self._careers[cp.career_id] = cp
                    # 建立索引
                    for lv in cp.levels:
                        self._tag_to_career[lv.tag] = cp.career_id
                        self._tag_to_level[lv.tag] = lv

            except Exception as e:
                self._load_errors.append({"file": str(json_path), "error": str(e)})

    def get_level_by_tag(self, tag: str) -> Optional[CareerLevel]:
        """通过标签查询职业等级"""
        return self._tag_to_level.get(tag)

    def check_promotion_eligible(
        self, state: GameState, career_tag: str
    ) -> Optional[dict]:
        """检查给定职业标签是否满足晋升条件"""
        level = self._tag_to_level.get(career_tag)
        if not level:
            return None

        career = self._careers.get(self._tag_to_career.get(career_tag, ""))
        if not career:
            return None

        # 查找下一级
        next_idx = level.level_index + 1
        if next_idx >= len(career.levels):
            return None  # 已到顶级

        next_level = career.levels[next_idx]

        # 检查标签时间要求
        tag_age = state.tag_age.get(level.tag, 0)
        if tag_age < next_level.required_tag_age:
            return None

        # 检查属性要求
        for dim, required in next_level.stat_requirements.items():
            current = getattr(state.s_vector, dim, 0)
            if current < required:
                return None

        return {
            "current_level": level.title,
            "next_level": next_level.title,
            "next_tag": next_level.tag,
            "promotion_event": next_level.promotion_event,
            "probability": 0.20,  # 默认20%概率
        }

    def get_all_careers(self) -> List[CareerPath]:
        return list(self._careers.values())

    def get_load_errors(self) -> List[Dict]:
        return self._load_errors
