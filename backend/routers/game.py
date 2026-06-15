"""
I1: API接口层 — FastAPI游戏路由
"""

import math
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, List, Dict

from backend.engine.data_models import (
    GameState, SVector, GamePhase, LifeStage, Intent, EventRecord, derive_time_config,
    CritTier,
)
from backend.engine.srv_engine import SettlementResult, ForeseeResult, calculate_foresee
from backend.engine.gaokao import settle_gaokao, predict_gaokao_tier, GaokaoResult, FAMILY_GAOKAO_BONUS
from backend.engine.ai_narration import (
    NarrationRequest, NarrationResponse, LifeSummaryRequest, StageReportRequest,
)

router = APIRouter(prefix="/game", tags=["game"])


# ============================================================
# 请求/响应模型
# ============================================================

class CreateGameRequest(BaseModel):
    character_name: str = Field(..., min_length=2, max_length=8)
    background: str = "middle"
    s_vector: Optional[dict] = None  # (refactoring-v2) {W,S_val,T,E,I,IQ}
    seed: Optional[int] = None


class CreateGameResponse(BaseModel):
    game_id: str
    state: GameState
    next_action: str


class GaokaoForeseeRequest(BaseModel):
    game_id: str
    effort: float = Field(..., ge=0.1, le=1.0)
    luck_multiplier: float = Field(default=4.0, ge=1.0, le=8.0)  # (v8)


class GaokaoExecuteRequest(BaseModel):
    game_id: str
    effort: float = Field(..., ge=0.1, le=1.0)
    luck_multiplier: float = Field(default=4.0, ge=1.0, le=8.0)  # (v8)


class IntentRequest(BaseModel):
    game_id: str
    intent: str


class ForeseeRequest(BaseModel):
    game_id: str
    event_id: str
    effort: float = Field(..., ge=0.1, le=1.0)
    time_years: Optional[float] = None  # (refactoring-v2)


class ExecuteRequest(BaseModel):
    game_id: str
    event_id: str
    effort: float = Field(..., ge=0.1, le=1.0)
    time_years: Optional[float] = None  # (refactoring-v2)
    client_step_number: int


class ForeseeResponse(BaseModel):
    success_rate: float
    cost: Dict[str, float]
    yield_success: Dict[str, float]
    yield_fail: Dict[str, float]
    age_after: float
    time_cost_years: float = 0.0
    tier_prediction: Optional[Dict] = None


class IntentResponse(BaseModel):
    phase: str
    candidates: Optional[List[dict]] = None
    redline_event: Optional[dict] = None
    family_timer_warning: bool = False
    message: str = ""


class ExecuteResponse(BaseModel):
    game_id: str
    state: GameState
    settlement: Optional[dict] = None
    micro_event: Optional[dict] = None
    narrations: List[dict] = Field(default_factory=list)
    stage_report: Optional[str] = None
    game_over: bool = False
    game_over_reason: str = ""
    next_action: str


# ============================================================
# 依赖注入：获取引擎实例
# ============================================================

def _get_app():
    """获取FastAPI app实例以访问依赖"""
    from backend.main import get_app_instance
    return get_app_instance()


# ============================================================
# 路由实现
# ============================================================

@router.post("/new")
async def create_game(request: CreateGameRequest) -> CreateGameResponse:
    """创建新游戏"""
    app = _get_app()
    state = app.state.factory.create(
        character_name=request.character_name,
        background=request.background,
        seed=request.seed,
        s_vector_dict=request.s_vector,  # (refactoring-v2)
    )
    await app.state.save_manager.save(state)
    return CreateGameResponse(
        game_id=state.game_id,
        state=state,
        next_action="gaokao",
    )


@router.post("/gaokao/foresee")
async def gaokao_foresee(request: GaokaoForeseeRequest):
    """高考推演预览"""
    app = _get_app()
    state = await _load_state(app, request.game_id)

    if state.phase != GamePhase.GAOKAO:
        raise HTTPException(400, "当前阶段不是高考")

    event = app.state.event_system.registry.get_by_id("evt_gaokao")
    if not event:
        raise HTTPException(500, "高考事件缺失")

    # 推演（不修改存档）
    foresee = calculate_foresee(
        state.s_vector, state.age, event.mechanics, request.effort
    )
    foresee.time_cost_years = event.time_cost_years
    foresee.foresee_age = round(state.age + event.time_cost_years, 1)

    # (v8) 分层预估 — 含背景加成 + IQ + 用户选择幸运
    background_bonus = FAMILY_GAOKAO_BONUS.get(state.background, 0.0)
    iq = state.s_vector.IQ
    tier_info = predict_gaokao_tier(
        event.mechanics.base_success_rate,
        event.mechanics.effort_bonus_max,
        event.mechanics.success_cap,
        request.effort,
        background_bonus=background_bonus,
        iq=iq,
        luck_multiplier=request.luck_multiplier,
    )

    return {
        "success_rate": foresee.foresee_rate,
        "cost": foresee.foresee_cost,
        "yield_success": foresee.foresee_yield_success,
        "yield_fail": foresee.foresee_yield_fail,
        "age_after": foresee.foresee_age,
        "time_cost_years": event.time_cost_years,
        "tier_prediction": tier_info,
    }


@router.post("/gaokao/execute")
async def gaokao_execute(request: GaokaoExecuteRequest):
    """高考执行结算"""
    app = _get_app()
    state = await _load_state(app, request.game_id)

    if state.phase != GamePhase.GAOKAO:
        raise HTTPException(400, "当前阶段不是高考")

    if state.step_number > 0:
        raise HTTPException(400, "高考已执行过")

    event = app.state.event_system.registry.get_by_id("evt_gaokao")
    if not event:
        raise HTTPException(500, "高考事件缺失")

    result = settle_gaokao(state, event, request.effort, 0, app.state.srv_engine, luck_multiplier=request.luck_multiplier)

    # 触发班主任旁白
    narrations = []
    trigger = app.state.narration_trigger
    ai = app.state.ai_provider
    reqs = trigger.check(state, event, result.settlement.record.success if result.settlement.record else False)
    for req in reqs:
        resp = await ai.generate_narration(req)
        narrations.append({
            "text": resp.text,
            "emotion": resp.emotion,
            "generated_by": resp.generated_by,
            "narrator_role": req.narrator_role,
            "narrator_name": req.narrator_name,
            "relationship": req.relationship,
        })
        state.narration_log.append({
            "age": state.age,
            "trigger_event_id": "evt_gaokao",
            "narrator_role": req.narrator_role,
            "narrator_name": req.narrator_name,
            "relationship": req.relationship,
            "text": resp.text,
            "emotion": resp.emotion,
            "generated_by": resp.generated_by,
        })

    await app.state.save_manager.save(state)

    settlement_dict = None
    if result.settlement.record:
        settlement_dict = result.settlement.record.model_dump()

    return {
        "game_id": state.game_id,
        "state": state.model_dump(),
        "school_tier": result.school_tier,
        "school_label": result.school_label,
        "major": result.major,
        "settlement": settlement_dict,
        "narrations": narrations,
        "next_action": "university",
        # (v7) 幸运倍率 + 贡献分解
        "luck_multiplier": result.luck_multiplier,
        "iq_bonus": result.iq_bonus,
        "effort_bonus": result.effort_bonus,
    }


# (v7) 手动填写实际录取学校
class SetManualSchoolRequest(BaseModel):
    game_id: str
    manual_school_name: str = ""
    manual_school_tier: str = ""


@router.post("/gaokao/set-manual-school")
async def set_manual_school(request: SetManualSchoolRequest):
    """(v7) 手动填写实际录取学校（可与预测不一致）"""
    app = _get_app()
    state = await _load_state(app, request.game_id)

    state.manual_school_name = request.manual_school_name
    state.manual_school_tier = request.manual_school_tier

    await app.state.save_manager.save(state)
    return {
        "game_id": state.game_id,
        "state": state.model_dump(),
        "manual_school_name": state.manual_school_name,
        "manual_school_tier": state.manual_school_tier,
    }


# (refactoring-v2) 填志愿端点
class GaokaoApplyRequest(BaseModel):
    game_id: str
    school_tier: str
    major: str
    career_aspirations: List[str] = Field(default_factory=list)


@router.post("/gaokao/apply")
async def gaokao_apply(request: GaokaoApplyRequest):
    """(refactoring-v2) 填志愿 — 根据分数选择学校/专业"""
    app = _get_app()
    state = await _load_state(app, request.game_id)

    state.school_tier = request.school_tier
    state.major = request.major
    state.career_aspirations = request.career_aspirations
    if f"school_{request.school_tier}" not in state.tags:
        state.add_tags([f"school_{request.school_tier}"])
    if "career:student:0" not in state.tags:
        state.add_tags(["career:student:0"])
    state.life_stage = LifeStage.UNIVERSITY
    state.phase = GamePhase.UNIVERSITY

    await app.state.save_manager.save(state)
    return {
        "game_id": state.game_id,
        "state": state.model_dump(),
        "next_action": "university",
    }


# ============================================================
# (v4) 学历 + 职业选择
# ============================================================

class EnrollRequest(BaseModel):
    game_id: str
    student_category: str  # 六大类之一
    major: str = ""        # (v4) 前端填 school_tier: 985/211/first_tier/second_tier/vocational
    school_tier: str = ""  # (v4) 学校等级，决定学历: vocational→专科, 其他→本科


@router.post("/education/enroll")
async def education_enroll(request: EnrollRequest):
    """高考后入学：选门类 + 学校类型"""
    app = _get_app()
    state = await _load_state(app, request.game_id)

    # (v4) 根据学校等级决定学历
    tier = request.school_tier or request.major  # 兼容旧参数
    if tier == "vocational":
        state.education = "associate"
    else:
        state.education = "bachelor"

    state.student_category = request.student_category
    from backend.engine.gaokao import _assign_major
    state.major = _assign_major(tier, state.seed)  # (v4) 用 seed 分配真实专业，不拼入门类
    state.career_level = "career:student:0"
    state.life_stage = LifeStage.UNIVERSITY
    state.phase = GamePhase.UNIVERSITY
    old_career_tags = [t for t in state.tags if t.startswith("career:")]
    state.remove_tags(old_career_tags)
    state.add_tags(["career:student:0"])

    await app.state.save_manager.save(state)
    return {"game_id": state.game_id, "state": state.model_dump(), "next_action": "university"}


class GraduateRequest(BaseModel):
    model_config = {"populate_by_name": True}  # 允许驼峰+下划线混用
    game_id: str
    choice: str  # "study" | "work"
    new_category: str = Field(default="", validation_alias="newCategory")
    career_id: str = Field(default="", validation_alias="careerId")
    education_level: str = Field(default="", validation_alias="educationLevel")
    starting_level: int = Field(default=0, validation_alias="startingLevel")
    promote_to_tag: str = Field(default="", validation_alias="promoteToTag")
    promote_tier: str = Field(default="", validation_alias="promoteTier")


@router.post("/education/graduate")
async def education_graduate(request: GraduateRequest):
    """毕业抉择：升学 或 就业"""
    app = _get_app()
    state = await _load_state(app, request.game_id)

    if request.choice == "study":
        # 升学：更新学历，换或不换门类，继续 student 职业
        if request.education_level:
            state.education = request.education_level
        if request.new_category:
            state.student_category = request.new_category
        if request.promote_to_tag:
            state.career_level = request.promote_to_tag
            old_career_tags = [t for t in state.tags if t.startswith("career:")]
            state.remove_tags(old_career_tags)
            state.add_tags([request.promote_to_tag])

    else:  # work
        # 就业：从学生退出，进入具体职业
        state.education = request.education_level or "bachelor"
        if request.career_id:
            # (v4) 从注册表查入门 tag —— 命名格式(junior/senior) ≠ 数字格式(0/1)
            registry = app.state.career_registry
            career = registry._careers.get(request.career_id) if registry else None
            entry_tag = career.levels[0].tag if career and career.levels else f"career:{request.career_id}:0"
            state.career_level = entry_tag
            old_career_tags = [t for t in state.tags if t.startswith("career:")]
            state.remove_tags(old_career_tags)
            state.add_tags([entry_tag])
        # 进入职场
        state.life_stage = LifeStage.EARLY_CAREER
        state.phase = GamePhase.MAIN_LOOP
        state.student_category = ""  # 毕业了不再需要

    await app.state.save_manager.save(state)
    return {"game_id": state.game_id, "state": state.model_dump()}


# 获取门类+职业映射（供前端展示）
@router.get("/education/options/{game_id}")
async def education_options(game_id: str):
    """返回可选的学历路径和职业映射"""
    from backend.engine.career_registry import CATEGORY_CAREERS, CATEGORY_NAMES
    state = await _load_state(_get_app(), game_id)
    return {
        "education": state.education,
        "student_category": state.student_category,
        "categories": {
            k: {
                "name": CATEGORY_NAMES.get(k, k),
                "careers": v,
            }
            for k, v in CATEGORY_CAREERS.items()
        },
    }


@router.post("/step/intent")
async def submit_intent(request: IntentRequest):
    """提交意图，获取候选事件"""
    app = _get_app()
    state = await _load_state(app, request.game_id)

    # 解析意图
    try:
        intent = Intent(request.intent)
    except ValueError:
        valid = [i.value for i in Intent]
        raise HTTPException(400, f"无效意图。有效值: {valid}")

    scheduler = app.state.scheduler
    result = scheduler.step(state, intent, 0.5, state.step_number)

    if result.phase == "redline":
        event_dict = None
        if result.candidates:
            event_dict = result.candidates[0].model_dump()
        return {
            "phase": "redline",
            "candidates": None,
            "redline_event": event_dict,
            "family_timer_warning": False,
            "message": result.message,
        }

    # (refactoring-v2/v3) 候选事件附time_config + iq_dependency
    candidates_dict = []
    for c in (result.candidates or []):
        cd = c.model_dump()
        cd["time_config"] = c.mechanics.time_config.model_dump() if c.mechanics.time_config else derive_time_config(c).model_dump()
        cd["iq_dependency"] = c.mechanics.iq_dependency  # (refactoring-v3)
        candidates_dict.append(cd)

    # 毕业季预警：剩余年限 <= 0.5 年时通知前端
    gi = _get_student_graduation_info(state)
    graduation_imminent = gi["is_student"] and gi["years_remaining"] <= 0.5 and gi["years_remaining"] > 0

    return {
        "phase": "candidate_selection",
        "candidates": candidates_dict,
        "redline_event": None,
        "family_timer_warning": state.family_timer_years >= 1.5,  # (refactoring-v2)
        "message": "",
        "graduation_imminent": graduation_imminent,
        "years_remaining": gi["years_remaining"] if gi["is_student"] else None,
        "education_label": gi["education_label"] if gi["is_student"] else None,
        "years_required": gi["years_required"] if gi["is_student"] else None,
    }


def _get_student_graduation_info(state) -> dict:
    """检查学生毕业年限，返回毕业相关元数据。

    用于 foresee/intent/execute 三处统一复用：
    - is_student: 是否为学生身份
    - education_level: 学历（associate/bachelor/master/doctor）
    - education_label: 学历中文名（专科/本科/硕士/博士）
    - years_accumulated: 已累计年限
    - years_required:  毕业所需年限
    - years_remaining: 剩余年限（负数=已超期）
    """
    career_tag = state.career_level or ""
    if not career_tag.startswith("career:student"):
        return {"is_student": False}

    years = state.tag_age_years.get(career_tag, 0.0)
    edu = getattr(state, "education", "") or ""
    required = 4.0  # 本科默认
    label = "本科"
    if edu == "associate":
        required = 3.0
        label = "专科"
    elif edu == "master":
        required = 2.0
        label = "硕士"
    elif edu == "doctor":
        required = 5.0
        label = "博士"
    elif edu == "bachelor":
        label = "本科"

    return {
        "is_student": True,
        "education_level": edu or "bachelor",
        "education_label": label,
        "years_accumulated": round(years, 2),
        "years_required": required,
        "years_remaining": round(required - years, 2),
    }


@router.post("/step/foresee")
async def step_foresee(request: ForeseeRequest):
    """选定事件的推演预览（含毕业季拦截）"""
    app = _get_app()
    state = await _load_state(app, request.game_id)
    event = app.state.event_system.registry.get_by_id(request.event_id)

    # 兜底事件（平淡的一天）是调度器动态生成的，不在 registry 中
    if not event and request.event_id.startswith("evt_plain_day"):
        event = app.state.scheduler.selector._get_fallback_event()

    if not event:
        raise HTTPException(404, "事件不存在")

    tc = event.mechanics.time_config
    foresee = calculate_foresee(
        state.s_vector, state.age, event.mechanics, request.effort,
        time_config=tc, time_years=request.time_years,  # (refactoring-v2)
        education=state.education,  # (v6) 学历加成预览
    )
    used_time = request.time_years if request.time_years is not None else (tc.default_years if tc else 0.4)
    foresee.foresee_age = round(state.age + used_time, 1)

    # 毕业季拦截：学生选择非毕业事件时，检查是否会超限
    gi = _get_student_graduation_info(state)
    gi["would_overshoot"] = False
    gi["max_allowed_time"] = None
    if gi["is_student"] and not event.event_id.startswith("evt_student_graduate"):
        remaining = gi["years_remaining"]
        if used_time > remaining and remaining > 0:
            gi["would_overshoot"] = True
            gi["max_allowed_time"] = round(remaining, 2)
            gi["overshoot_amount"] = round(used_time - remaining, 2)

    # (v6) 学历加成信息
    edu_bonus = None
    if event.mechanics.education_bonus_dims and state.education in ("master", "doctor"):
        edu_bonus = {
            "level": state.education,
            "amount": 1 if state.education == "master" else 2,
            "dims": event.mechanics.education_bonus_dims,
        }

    return {
        "success_rate": foresee.foresee_rate,
        "cost": foresee.foresee_cost,
        "yield_success": foresee.foresee_yield_success,
        "yield_fail": foresee.foresee_yield_fail,
        "age_after": foresee.foresee_age,
        "time_cost_years": used_time,
        "tier_prediction": None,
        "time_config": tc.model_dump() if tc else None,
        "crit_preview": foresee.crit_preview,  # (refactoring-v3)
        "graduation_info": gi,
        "education_bonus": edu_bonus,  # (v6)
    }


@router.post("/step/execute")
async def step_execute(request: ExecuteRequest):
    """执行选定事件结算"""
    app = _get_app()
    state = await _load_state(app, request.game_id)
    event = app.state.event_system.registry.get_by_id(request.event_id)

    # 兜底事件（平淡的一天）是调度器动态生成的，不在 registry 中
    if not event and request.event_id.startswith("evt_plain_day"):
        event = app.state.scheduler.selector._get_fallback_event()

    if not event:
        raise HTTPException(404, "事件不存在")

    # 幂等性检查
    if request.client_step_number != state.step_number:
        raise HTTPException(409, "步数冲突，请刷新状态后重试")

    # 毕业季时间封顶：学生执行非毕业事件时，强制限制到剩余年限
    time_years = request.time_years
    gi_before = _get_student_graduation_info(state)
    if gi_before["is_student"] and not event.event_id.startswith("evt_student_graduate"):
        remaining = gi_before["years_remaining"]
        if remaining > 0:
            tc = event.mechanics.time_config
            default_t = tc.default_years if tc else 0.4
            actual = time_years if time_years is not None else default_t
            if actual > remaining:
                time_years = remaining  # 封顶：刚好毕业
            elif time_years is None:
                time_years = default_t  # 默认时长也在年限内

    scheduler = app.state.scheduler
    result = scheduler.execute_selected(state, event, request.effort, state.step_number, time_years)

    # 结算后重新检查：刚好到毕业年限则标记 graduation_reached
    gi_after = _get_student_graduation_info(state)
    graduation_reached = (
        gi_after["is_student"]
        and not event.event_id.startswith("evt_student_graduate")
        and gi_after["years_remaining"] <= 0
        and gi_before["years_remaining"] > 0
    )

    # 旁白检查
    narrations = []
    if result.should_trigger_narration:
        ai = app.state.ai_provider
        trigger = app.state.narration_trigger
        is_success = result.record.success if result.record else False
        reqs = trigger.check(state, event, is_success)
        for req in reqs:
            resp = await ai.generate_narration(req)
            narrations.append({
                "text": resp.text,
                "emotion": resp.emotion,
                "generated_by": resp.generated_by,
                "narrator_role": req.narrator_role,
                "narrator_name": req.narrator_name,
                "relationship": req.relationship,
            })
            # 添加到narration_log
            state.narration_log.append({
                "age": state.age,
                "trigger_event_id": event.event_id,
                "narrator_role": req.narrator_role,
                "narrator_name": req.narrator_name,
                "relationship": req.relationship,
                "text": resp.text,
                "emotion": resp.emotion,
                "generated_by": resp.generated_by,
            })

    # 阶段报告检查（每10步）
    stage_report = None
    if state.step_number > 0 and state.step_number % 10 == 0:
        ai = app.state.ai_provider
        # 提取最近10步
        recent_events = state.event_log[:10]
        stage_req = StageReportRequest(
            character_name=state.character_name,
            age_start=max(18.0, state.age - 4.0),
            age_end=state.age,
            state_before=recent_events[-1]["s_before"] if recent_events else state.s_vector.to_dict(),
            state_after=state.s_vector.to_dict(),
            tags_before=recent_events[-1].get("tags_at_time", []) if recent_events else [],
            tags_after=state.tags,
            key_events=[e.model_dump() if hasattr(e, 'model_dump') else e for e in recent_events[:5]],
            step_range=(max(0, state.step_number - 10), state.step_number),
        )
        stage_report = await ai.generate_stage_report(stage_req)

    # 自然结局检查
    if state.age >= 60 and state.phase == GamePhase.MAIN_LOOP:
        state.phase = GamePhase.GAME_OVER
        state.game_over_reason = "natural"
        result.game_over = True
        result.game_over_reason = "natural"

    await app.state.save_manager.save(state)

    settlement_dict = None
    if result.record:
        settlement_dict = result.record.model_dump()
    micro_dict = None
    if result.micro_event:
        micro_dict = result.micro_event.model_dump() if hasattr(result.micro_event, 'model_dump') else result.micro_event

    # (v6) 学历加成信息
    edu_bonus = None
    if event.mechanics.education_bonus_dims and state.education in ("master", "doctor"):
        edu_bonus = {
            "level": state.education,
            "amount": 1 if state.education == "master" else 2,
            "dims": event.mechanics.education_bonus_dims,
        }

    return {
        "game_id": state.game_id,
        "state": state.model_dump(),
        "settlement": settlement_dict,
        "micro_event": micro_dict,
        "narrations": narrations,
        "stage_report": stage_report,
        "game_over": result.game_over,
        "game_over_reason": result.game_over_reason,
        "next_action": "game_over" if result.game_over else "intent",
        "crit_tier": result.crit_tier.value if result.crit_tier else "none",  # (refactoring-v3)
        "crit_multiplier": result.crit_multiplier,  # (refactoring-v3)
        "parent_intervened": result.parent_intervened,  # (v5)
        "graduation_reached": graduation_reached,  # (v5) 结算后刚好毕业→前端立刻弹窗
        "graduation_info": gi_after if graduation_reached else None,  # (v5)
        "education_bonus": edu_bonus,  # (v6)
    }


@router.get("/state/{game_id}")
async def get_state(game_id: str):
    """查询当前游戏状态"""
    app = _get_app()
    state = await _load_state(app, game_id)
    return {"game_id": game_id, "state": state.model_dump()}


@router.get("/saves")
async def list_saves(limit: int = 10):
    """列出存档"""
    app = _get_app()
    saves = await app.state.save_manager.list_saves(limit)
    return {"saves": saves}


# ============================================================
# 辅助函数
# ============================================================

async def _load_state(app, game_id: str) -> GameState:
    state = await app.state.save_manager.load(game_id)
    if state is None:
        raise HTTPException(404, f"游戏存档不存在: {game_id}")
    return state
