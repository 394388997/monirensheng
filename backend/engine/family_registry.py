"""
Phase 3b: 家庭路径注册表

加载 events/data/family_paths/*.json，提供子女成长/父母状态查询。
"""

import json
from pathlib import Path
from typing import List, Dict, Optional


class FamilyRegistry:
    """家庭路径注册表"""

    def __init__(self, family_root: str = None):
        self._child_path: List[dict] = []
        self._parent_path: List[dict] = []
        self._interventions: Dict[str, List[dict]] = {}  # tag → interventions
        self._modifiers: Dict[str, dict] = {}  # tag → modifier
        self._load_errors: List[Dict] = []
        if family_root:
            self.load(family_root)

    def load(self, family_root: str):
        """加载家庭路径JSON文件"""
        root = Path(family_root)
        if not root.exists():
            return

        for json_path in root.rglob("*.json"):
            try:
                with open(json_path, 'r', encoding='utf-8') as f:
                    data = json.load(f)

                category = data.get("category", "")
                if category == "child":
                    self._child_path = data.get("stages", [])
                elif category == "parents":
                    self._parent_path = data.get("stages", [])
                    # 加载干预事件
                    for stage in self._parent_path:
                        for iv in stage.get("interventions", []):
                            tag = stage.get("tag", "")
                            self._interventions.setdefault(tag, []).append(iv)
                    # 加载被动修饰
                    for stage in self._parent_path:
                        mod = stage.get("modifier")
                        if mod:
                            self._modifiers[stage.get("tag", "")] = mod

            except Exception as e:
                self._load_errors.append({"file": str(json_path), "error": str(e)})

    def get_child_path(self) -> List[dict]:
        return self._child_path

    def get_parent_path(self) -> List[dict]:
        return self._parent_path

    def get_interventions(self, tag: str) -> List[dict]:
        """获取某标签触发的干预事件列表"""
        return self._interventions.get(tag, [])

    def get_modifiers(self, tag: str) -> Optional[dict]:
        """获取某标签的被动修饰"""
        return self._modifiers.get(tag)

    def get_load_errors(self) -> List[Dict]:
        return self._load_errors
