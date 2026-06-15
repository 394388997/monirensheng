"""
B1: 数据模型 — Pydantic原子单元

定义全游戏流通的数据结构。
"""

from pydantic import BaseModel, Field
from typing import Dict, List, Set, Optional
from enum import Enum
from datetime import datetime


# ============================================================
# 枚举
# ============================================================

class GamePhase(str, Enum):
    INIT = "init"
    GAOKAO = "gaokao"
    UNIVERSITY = "university"
    MAIN_LOOP = "main_loop"
    GAME_OVER = "game_over"


class LifeStage(str, Enum):
    GAOKAO_PREP = "gaokao_prep"
    UNIVERSITY = "university"
    EARLY_CAREER = "early_career"
    MID_CAREER = "mid_career"
    LATE_CAREER = "late_career"
    RETIREMENT = "retirement"


class Intent(str, Enum):
    CAREER = "💼 搏杀场"
    FAMILY = "🏠 避风港"
    SELF = "🌌 自留地"
    RANDOM = "🎲 随波流"
    PROMOTION = "📈 晋升积累"


class CritTier(str, Enum):
    """(refactoring-v3) 暴击层级"""
    NONE = "none"
    MINOR = "minor"       # 2x
    MAJOR = "major"       # 4x
    PERFECT = "perfect"   # 8x


# 维度名称映射
DIM_NAMES = {"W": "财富", "S_val": "社会", "T": "时间", "E": "情感", "I": "认同", "IQ": "智商"}
DIM_KEYS = ["W", "S_val", "T", "E", "I", "IQ"]


# ============================================================
# 核心数据模型
# ============================================================

class SVector(BaseModel):
    """六维属性状态向量，范围 [0, 100]。IQ为静态属性，仅用于暴击。"""
    W: float = Field(default=50.0, ge=0, le=100, description="财富自由度")
    S_val: float = Field(default=50.0, ge=0, le=100, description="社会地位")
    T: float = Field(default=50.0, ge=0, le=100, description="时间自由度")
    E: float = Field(default=50.0, ge=0, le=100, description="情感亲密度")
    I: float = Field(default=50.0, ge=0, le=100, description="自我认同")
    IQ: float = Field(default=50.0, ge=0, le=150, description="智商(静态，用于暴击和高考预测)")
    # (v4) 职业积分: 当前阶段积分, 满100触发晋升, 晋升后归零
    career_points: float = Field(default=0.0, ge=0, description="职业阶段积分")

    def to_dict(self) -> Dict[str, float]:
        return {"W": self.W, "S_val": self.S_val, "T": self.T, "E": self.E, "I": self.I, "IQ": self.IQ, "career_points": self.career_points}

    @classmethod
    def from_dict(cls, d: Dict[str, float]) -> "SVector":
        return cls(**{k: d.get(k, 50.0) for k in DIM_KEYS})

    def clone(self) -> "SVector":
        """克隆（不验证边界，允许临时超限，Step5会钳制）。IQ不被结算修改。"""
        return SVector.model_construct(
            W=self.W, S_val=self.S_val, T=self.T, E=self.E, I=self.I, IQ=self.IQ
        )


class EventRecord(BaseModel):
    """单条回忆记录"""
    age: float = 0.0
    event_id: str = ""
    event_name: str = ""
    choice_brief: str = ""
    effort: float = 0.5
    success: bool = True
    s_before: Dict[str, float] = Field(default_factory=dict)
    s_after: Dict[str, float] = Field(default_factory=dict)
    delta_summary: str = ""
    tags_at_time: List[str] = Field(default_factory=list)
    # (refactoring-v3) 暴击记录
    crit_tier: str = "none"
    crit_multiplier: float = 1.0

    @classmethod
    def from_settlement(
        cls,
        event_id: str,
        event_name: str,
        effort: float,
        success: bool,
        s_before: "SVector",
        s_after: "SVector",
        tags: Set[str],
        choice_template: str,
    ) -> "EventRecord":
        brief = choice_template.replace("{0}", f"{int(effort * 100)}%")
        return cls(
            age=0,
            event_id=event_id,
            event_name=event_name,
            choice_brief=brief,
            effort=effort,
            success=success,
            s_before=s_before.to_dict(),
            s_after=s_after.to_dict(),
            delta_summary=generate_delta(s_before, s_after),
            tags_at_time=list(tags),
        )


class NarrationRecord(BaseModel):
    """AI生成的他人旁白记录"""
    age: float = 0.0
    trigger_event_id: str = ""
    narrator_role: str = ""
    narrator_name: str = ""
    relationship: str = ""
    text: str = ""
    emotion: str = "neutral"
    generated_by: str = "template"
    generated_at: str = ""


class TriggerCondition(BaseModel):
    required_tags: List[str] = Field(default_factory=list)
    forbidden_tags: List[str] = Field(default_factory=list)
    tag_prefix_match: List[str] = Field(default_factory=list)
    age_range: List[float] = Field(default_factory=lambda: [0, 120])
    stat_conditions: Dict[str, Dict[str, float]] = Field(default_factory=dict)
    priority: int = 5
    cooldown_steps: int = 0
    life_stages: List[str] = Field(default_factory=list)
    # (v4) 学历过滤 + 学生门类过滤
    education_levels: List[str] = Field(default_factory=list)
    student_categories: List[str] = Field(default_factory=list)
    # (v4) 职业阶段范围: 空=不限, 填 career:teacher:assistant 等精确过滤
    career_stage_scope: List[str] = Field(default_factory=list)
    # (v4) 学生年级范围: [min_year, max_year], 空=不限. 大一:[0,1), 大二:[1,2)...
    student_year_min: float = -1.0
    student_year_max: float = 999.0
    appearance_mode: str = "always"
    appearance_probability: float = 1.0


class TimeConfig(BaseModel):
    """(refactoring-v2) 事件时长配置"""
    default_years: float = 0.4
    min_years: float = 0.1
    max_years: float = 1.2
    time_bonus_rate: float = 0.10
    rush_penalty_rate: float = 0.25


class EventMechanics(BaseModel):
    base_success_rate: float = 0.5
    effort_bonus_max: float = 0.30
    success_cap: float = 0.90
    cost: Dict[str, float] = Field(default_factory=dict)
    yield_on_success: Dict[str, float] = Field(default_factory=dict)
    yield_on_fail: Dict[str, float] = Field(default_factory=dict)

    # 高考专用：分层结果
    outcome_tiers: Optional[Dict] = None
    # (refactoring-v2) 时长配置
    time_config: Optional["TimeConfig"] = None
    # (refactoring-v3) 事件IQ依赖度
    iq_dependency: float = 0.0
    # (v4) 职业积分: 该事件贡献的职业分, 正=推进晋升, 负=倒退
    career_score: float = 0.0
    # (v6) 学历加成维度: 声明后在 yield_on_success 上对硕士+1、博士+2
    education_bonus_dims: List[str] = Field(default_factory=list)


class EventOutcomes(BaseModel):
    on_success_add_tags: List[str] = Field(default_factory=list)
    on_success_remove_tags: List[str] = Field(default_factory=list)
    on_fail_add_tags: List[str] = Field(default_factory=list)
    on_fail_remove_tags: List[str] = Field(default_factory=list)
    on_success_set_life_stage: Optional[str] = None
    on_fail_set_life_stage: Optional[str] = None


class EventDefinition(BaseModel):
    event_id: str
    event_name: str
    pool: str = "general"
    trigger: TriggerCondition = Field(default_factory=TriggerCondition)
    intent_affinity: List[str] = Field(default_factory=list)
    time_cost_years: float = 0.0
    choice_summary_template: str = "投入{0}精力处理"
    mechanics: EventMechanics = Field(default_factory=EventMechanics)
    outcomes: EventOutcomes = Field(default_factory=EventOutcomes)
    narration_trigger: bool = False
    # (v4) 事件语义标签: ["career","opportunity","setback","social","education","family"]
    event_tags: List[str] = Field(default_factory=list)
    narration_config: Optional[Dict] = None
    risk_level: str = "medium"


class GameState(BaseModel):
    """完整游戏状态 — 一次API调用携带的完整上下文"""
    game_id: str = ""
    seed: int = 0
    character_name: str = "无名氏"
    background: str = "middle"

    s_vector: SVector = Field(default_factory=SVector)
    age: float = 18.0

    tags: List[str] = Field(default_factory=list)
    life_stage: LifeStage = LifeStage.GAOKAO_PREP

    step_number: int = 0
    family_timer: int = 0
    consecutive_workaholic: int = 0
    consecutive_rest: int = 0
    steps_since_last_event: Dict[str, int] = Field(default_factory=dict)

    phase: GamePhase = GamePhase.INIT
    game_over_reason: str = ""

    school_tier: str = ""
    major: str = ""

    # (v7) 手动覆盖录取学校（用户可填写与实际录取不一致的学校）
    manual_school_name: str = ""
    manual_school_tier: str = ""

    # (v4) 学历 + 学生门类
    education: str = "high_school"  # high_school / associate / bachelor / master / doctor
    student_category: str = ""      # 六大类之一，入学时选，毕业时用于选职业

    # 渐进标签追踪
    tag_age: Dict[str, int] = Field(default_factory=dict)
    # (refactoring-v2) 按年追踪替代按步
    tag_age_years: Dict[str, float] = Field(default_factory=dict)
    family_timer_years: float = 0.0
    career_aspirations: List[str] = Field(default_factory=list)
    triggered_once_events: List[str] = Field(default_factory=list)
    career_level: str = ""
    parents_state: str = "has_parents"
    housing_state: str = "renting"
    vehicle_state: str = "no_car"

    event_log: List[EventRecord] = Field(default_factory=list, max_length=20)
    narration_log: List[NarrationRecord] = Field(default_factory=list)

    created_at: str = ""
    updated_at: str = ""

    def increment_step(self):
        self.step_number += 1
        self.family_timer += 1
        for eid in list(self.steps_since_last_event.keys()):
            self.steps_since_last_event[eid] += 1
        # 渐进标签老化
        for k in list(self.tag_age.keys()):
            self.tag_age[k] += 1

    def increment_time(self, years: float):
        """(refactoring-v2) 按年推进所有计时器"""
        self.family_timer_years += years
        for k in list(self.tag_age_years.keys()):
            self.tag_age_years[k] += years
        for k in list(self.tag_age.keys()):
            self.tag_age[k] += 1

    def add_tags(self, new_tags: list):
        for t in new_tags:
            if t not in self.tags:
                self.tags.append(t)
                self.tag_age[t] = 0
                self.tag_age_years[t] = 0.0  # (v4) 年数追踪

    def remove_tags(self, tags_to_remove: list):
        for t in tags_to_remove:
            if t in self.tags:
                self.tags.remove(t)
                self.tag_age.pop(t, None)
                self.tag_age_years.pop(t, None)  # (v4)

    def has_tag(self, tag: str) -> bool:
        return tag in self.tags

    def has_tag_prefix(self, prefix: str) -> bool:
        """检查是否有以prefix开头的标签"""
        return any(t.startswith(prefix) for t in self.tags)



# ============================================================
# Refactoring-v1: 新增的渐进标签模型
# ============================================================

class CareerLevel(BaseModel):
    """职业等级定义"""
    tag: str = ""              # 该级别对应的标签，如 "career:teacher:assistant"
    title: str = ""            # 人类可读标题，如 "助理教师"
    level_index: int = 0       # 从0开始的级别索引
    required_tag_age: int = 0  # 需要标签存在多少步才能晋升
    stat_requirements: Dict[str, float] = Field(default_factory=dict)
    promotion_event: str = ""  # 晋升事件ID


class CareerPath(BaseModel):
    """职业路径——一个职业的完整晋升链"""
    career_id: str = ""
    career_name: str = ""
    entry_tag: str = ""        # 入门标签，如 "career:teacher"
    levels: List[CareerLevel] = Field(default_factory=list)


class AppearanceGateConfig(BaseModel):
    """出现模式门控配置"""
    mode: str = "always"       # always / probabilistic / triggered_once / black_swan
    probability: float = 1.0


# ============================================================
# 辅助函数
# ============================================================

def generate_delta(before: SVector, after: SVector) -> str:
    parts = []
    for key, name in DIM_NAMES.items():
        if key == "IQ":
            continue  # (refactoring-v3) IQ静态，不参与delta
        diff = round(getattr(after, key) - getattr(before, key))
        if diff != 0:
            sign = "+" if diff > 0 else ""
            parts.append(f"{name}{sign}{diff}")
    return " | ".join(parts) if parts else "无明显变化"


def determine_life_stage(age: float) -> LifeStage:
    """根据年龄自动判定人生阶段"""
    if age < 18.5:
        return LifeStage.GAOKAO_PREP
    elif age < 22:
        return LifeStage.UNIVERSITY
    elif age < 28:
        return LifeStage.EARLY_CAREER
    elif age < 40:
        return LifeStage.MID_CAREER
    elif age < 55:
        return LifeStage.LATE_CAREER
    else:
        return LifeStage.RETIREMENT


def derive_time_config(event: "EventDefinition") -> TimeConfig:
    """(refactoring-v2) 无time_config时从time_cost_years自动推导"""
    if event.mechanics.time_config is not None:
        return event.mechanics.time_config
    default = getattr(event, 'time_cost_years', None) or 0.4
    return TimeConfig(
        default_years=default,
        min_years=max(0.05, default * 0.3),
        max_years=min(5.0, default * 3.0),
    )
