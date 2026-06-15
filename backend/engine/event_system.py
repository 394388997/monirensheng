"""
C2: 事件加载器与注册表 — 可插拔事件系统

将JSON事件文件加载为EventDefinition对象，建立索引，提供过滤与加权抽取。
"""

import json
import os
from pathlib import Path
from dataclasses import dataclass, field
from typing import List, Dict, Set, Optional
from collections import defaultdict

from backend.engine.data_models import (
    EventDefinition, TriggerCondition, EventMechanics, EventOutcomes,
    SVector, LifeStage,
)
from backend.engine.random_gen import LayeredRandom  # v1: for _check_appearance


# 重新导出FilterContext（在data_models中定义需要手动导入）
# FilterContext is defined inline here for avoid circular imports


@dataclass
class FilterContext:
    """过滤上下文"""
    age: float
    tags: List[str]
    s_vector: SVector
    life_stage: LifeStage
    steps_since_last_event: Dict[str, int]
    triggered_once_events: List[str] = field(default_factory=list)
    # (v4) 学历 + 学生门类过滤
    education: str = "high_school"
    student_category: str = ""
    # (v4) 当前职业阶段 tag, 用于 career_stage_scope 过滤
    career_level: str = ""
    # (v4) 学生已读年数, 用于 student_year_range 过滤
    student_year: float = -1.0
    rng: "LayeredRandom" = None
    step: int = 0


class EventLoader:
    """从JSON目录加载事件定义"""

    def __init__(self, events_root: str):
        self.events_root = Path(events_root)
        self._load_errors: List[Dict] = []

    def load_all(self) -> List[EventDefinition]:
        """递归加载events_root下所有.json文件"""
        events = []
        self._load_errors = []

        if not self.events_root.exists():
            self._load_errors.append({
                "file": str(self.events_root),
                "error": "事件目录不存在"
            })
            return events

        paths = list(self.events_root.glob("*.json"))
        for sub in ["black_swans", "gaokao"]:
            subdir = self.events_root / sub
            if subdir.exists():
                paths.extend(subdir.rglob("*.json"))
        for json_path in paths:
            try:
                with open(json_path, 'r', encoding='utf-8') as f:
                    raw = json.load(f)

                # 支持单对象和数组两种格式
                if isinstance(raw, list):
                    raw_list = raw
                else:
                    raw_list = [raw]

                for item in raw_list:
                    # 处理嵌套对象
                    if "trigger" in item:
                        item["trigger"] = TriggerCondition(**item["trigger"])
                    if "mechanics" in item:
                        item["mechanics"] = EventMechanics(**item["mechanics"])
                    if "outcomes" in item:
                        item["outcomes"] = EventOutcomes(**item["outcomes"])

                    event = EventDefinition(**item)
                    events.append(event)
            except Exception as e:
                self._load_errors.append({
                    "file": str(json_path),
                    "error": str(e)
                })

        return events

    def get_load_errors(self) -> List[Dict]:
        return self._load_errors


class EventRegistry:
    """事件注册表：按多维度建立索引"""

    def __init__(self):
        self._events: Dict[str, EventDefinition] = {}
        self._pool_index: Dict[str, Set[str]] = defaultdict(set)
        self._tag_index: Dict[str, Set[str]] = defaultdict(set)
        self._life_stage_index: Dict[str, Set[str]] = defaultdict(set)
        self._intent_index: Dict[str, Set[str]] = defaultdict(set)
        self._all_ids: List[str] = []

    def register(self, events: List[EventDefinition]):
        """注册事件列表（全量替换式）"""
        self._reset()
        for event in events:
            self._events[event.event_id] = event
            self._all_ids.append(event.event_id)
            self._pool_index[event.pool].add(event.event_id)

            for tag in event.trigger.required_tags:
                self._tag_index[tag].add(event.event_id)

            for stage in event.trigger.life_stages:
                self._life_stage_index[stage].add(event.event_id)

            for intent in event.intent_affinity:
                self._intent_index[intent].add(event.event_id)

    def get_by_id(self, event_id: str) -> Optional[EventDefinition]:
        return self._events.get(event_id)

    def get_pool_events(self, pool_name: str) -> List[str]:
        return list(self._pool_index.get(pool_name, set()))

    def get_all_ids(self) -> List[str]:
        return self._all_ids

    def _reset(self):
        self._events.clear()
        self._pool_index.clear()
        self._tag_index.clear()
        self._life_stage_index.clear()
        self._intent_index.clear()
        self._all_ids.clear()


class EventFilter:

    def filter(
        self,
        candidate_ids: List[str],
        registry: EventRegistry,
        context: FilterContext,
    ) -> List[str]:
        """过滤符合条件的event_ids"""
        passed = []
        for eid in candidate_ids:
            event = registry.get_by_id(eid)
            if event is None:
                continue
            if self._check_event(event, context):
                passed.append(eid)
        return passed

    def _check_event(self, event: EventDefinition, ctx: FilterContext) -> bool:
        """检查单个事件是否满足所有条件"""
        trigger = event.trigger
        pool = event.pool

        # (v5) 主线池: career_high_pressure/promotion/investment — 跳过冷却和概率门
        is_mainline = pool in ("career_high_pressure", "promotion", "investment")

        # 1. 必备标签检查
        for tag in trigger.required_tags:
            if tag not in ctx.tags:
                return False

        # 2. 禁用标签检查
        for tag in trigger.forbidden_tags:
            if tag in ctx.tags:
                return False

        # 3. 年龄范围检查
        if not (trigger.age_range[0] <= ctx.age <= trigger.age_range[1]):
            return False

        # 4. 属性条件检查
        for dim, condition in trigger.stat_conditions.items():
            dim_value = getattr(ctx.s_vector, dim, 50.0)
            if "min" in condition and dim_value < condition["min"]:
                return False
            if "max" in condition and dim_value > condition["max"]:
                return False

        # 5. 生命阶段检查
        if trigger.life_stages and ctx.life_stage.value not in trigger.life_stages:
            return False

        # (v4) 职业阶段范围检查: 空=不限 ← 主线核心过滤
        if trigger.career_stage_scope and ctx.career_level not in trigger.career_stage_scope:
            return False

        # (v4) 学生年级范围检查
        if ctx.student_year >= 0:
            if ctx.student_year < trigger.student_year_min or ctx.student_year >= trigger.student_year_max:
                return False

        # (v4) 学历检查
        if trigger.education_levels and ctx.education not in trigger.education_levels:
            return False

        # (v4) 学生门类检查
        if trigger.student_categories and ctx.student_category not in trigger.student_categories:
            return False

        # 6. 冷却检查 — 仅副线池
        if not is_mainline:
            cooldown = trigger.cooldown_steps
            if cooldown > 0:
                steps_passed = ctx.steps_since_last_event.get(event.event_id, 999)
                if steps_passed < cooldown:
                    return False

        # 7. tag前缀匹配 — 仅副线池 (主线用career_stage_scope)
        if not is_mainline:
            for prefix in event.trigger.tag_prefix_match:
                if not any(t.startswith(prefix) for t in ctx.tags):
                    return False

        # 8. 出现模式检查 — 仅副线池 (主线用前端seenEvents去重)
        if not is_mainline:
            if not self._check_appearance(event, ctx):
                return False

        return True

    def _check_event_simple(self, event: EventDefinition, ctx: FilterContext) -> bool:
        """(v5) 晋升积累简化过滤 — 只看职业阶段+标签"""
        trigger = event.trigger
        # 必备标签
        for tag in trigger.required_tags:
            if tag not in ctx.tags:
                return False
        # 禁用标签
        for tag in trigger.forbidden_tags:
            if tag in ctx.tags:
                return False
        # 职业阶段 — 核心过滤
        if trigger.career_stage_scope and ctx.career_level not in trigger.career_stage_scope:
            return False
        return True

    def _check_appearance(self, event: EventDefinition, ctx: FilterContext) -> bool:
        """出现模式门控：always / probabilistic / triggered_once / black_swan"""
        mode = event.trigger.appearance_mode
        if mode == "always":
            return True
        prob = event.trigger.appearance_probability
        if mode == "probabilistic":
            return ctx.rng.chance("event_draw", ctx.step, prob) if ctx.rng else True
        if mode == "triggered_once":
            eid = event.event_id
            if eid in ctx.triggered_once_events:
                return False
            ctx.triggered_once_events.append(eid)
            return True
        if mode == "black_swan":
            return ctx.rng.chance("fate_dice", ctx.step, prob) if ctx.rng else False
        return True


class WeightCalculator:
    """事件权重计算 — (v5) 低属性优先挽救，高属性幸运加成"""

    DEVIATION_CONFIG = {
        "W": {"pools": ["career_high_pressure", "investment"], "max_bonus": 5},
        "S_val": {"pools": ["career_high_pressure", "social_random"], "max_bonus": 3},
        "T": {"pools": ["leisure", "self_improvement"], "max_bonus": 4},
        "E": {"pools": ["family_interaction", "friends"], "max_bonus": 5},
        "I": {"pools": ["leisure", "self_improvement"], "max_bonus": 4},
    }

    def calculate_weights(
        self,
        candidate_ids: List[str],
        registry: EventRegistry,
        intent: str,
        s_vector: SVector,
    ) -> Dict[str, float]:
        """计算加权权重 — (v5) 低属性挽救 + 高属性幸运"""
        weights = {}
        for eid in candidate_ids:
            event = registry.get_by_id(eid)
            if event is None:
                continue

            w = float(event.trigger.priority)

            # 意图加成
            if intent in event.intent_affinity:
                w *= 1.5

            # (v5) 属性偏离加成: 低属性加强挽救权重
            w += self._deviation_bonus(event, s_vector)

            # (v5) 高属性幸运: 多条属性≥75时轻微提升权重
            high_count = sum(1 for d in ["W","S_val","T","E","I"] if getattr(s_vector, d, 50) >= 75)
            w *= 1.0 + high_count * 0.05  # 每条高属性+5%权重

            weights[eid] = max(0.1, w)

        return weights

    def _deviation_bonus(self, event: EventDefinition, s_vector: SVector) -> float:
        """(v5) 属性偏离加成: 三级梯度——越危险越挽救"""
        bonus = 0.0
        for dim, config in self.DEVIATION_CONFIG.items():
            if event.pool in config["pools"]:
                dim_value = getattr(s_vector, dim, 50.0)
                if dim_value <= 15:
                    # 危急: ×1.5倍加成, 强烈引导选择挽救事件
                    shortage = 25.0 - dim_value
                    bonus += config["max_bonus"] * 1.5 * (shortage / 25.0)
                elif dim_value <= 25:
                    # 警告: 正常加成
                    shortage = 25.0 - dim_value
                    bonus += config["max_bonus"] * (shortage / 25.0)
                elif dim_value <= 35:
                    # 偏低: ×0.5倍轻推
                    shortage = 35.0 - dim_value
                    bonus += config["max_bonus"] * 0.5 * (shortage / 35.0)
        return bonus


class EventSystem:
    """事件系统的统一入口"""

    def __init__(self, events_root: str):
        self.loader = EventLoader(events_root)
        self.registry = EventRegistry()
        self.filter = EventFilter()
        self.weights = WeightCalculator()
        self.reload()

    def reload(self):
        events = self.loader.load_all()
        self.registry.register(events)

    def get_load_errors(self) -> List[Dict]:
        return self.loader.get_load_errors()
