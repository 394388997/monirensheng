"""
Phase 3b: 社会路径注册表

加载 events/data/social_paths/*.json，提供住房/车辆资产链查询。
"""

import json
from pathlib import Path
from typing import List, Dict, Optional


class SocialRegistry:
    """社会路径注册表"""

    def __init__(self, social_root: str = None):
        self._housing_path: List[dict] = []
        self._vehicle_path: List[dict] = []
        self._modifiers: Dict[str, dict] = {}  # tag → modifier
        self._load_errors: List[Dict] = []
        if social_root:
            self.load(social_root)

    def load(self, social_root: str):
        """加载社会路径JSON文件"""
        root = Path(social_root)
        if not root.exists():
            return

        for json_path in root.rglob("*.json"):
            try:
                with open(json_path, 'r', encoding='utf-8') as f:
                    data = json.load(f)

                category = data.get("category", "")
                if category == "housing":
                    self._housing_path = data.get("stages", [])
                    for stage in self._housing_path:
                        mod = stage.get("modifier")
                        if mod:
                            self._modifiers[stage.get("tag", "")] = mod
                elif category == "vehicle":
                    self._vehicle_path = data.get("stages", [])
                    for stage in self._vehicle_path:
                        mod = stage.get("modifier")
                        if mod:
                            self._modifiers[stage.get("tag", "")] = mod

            except Exception as e:
                self._load_errors.append({"file": str(json_path), "error": str(e)})

    def get_housing_path(self) -> List[dict]:
        return self._housing_path

    def get_vehicle_path(self) -> List[dict]:
        return self._vehicle_path

    def get_modifiers(self, tag: str) -> Optional[dict]:
        """获取某标签的被动修饰"""
        return self._modifiers.get(tag)

    def get_load_errors(self) -> List[Dict]:
        return self._load_errors
