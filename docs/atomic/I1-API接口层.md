# I1: API接口层 — FastAPI路由 + 无状态契约

## 定位
前端与后端的唯一通信界面。所有API遵循无状态设计：每次请求携带完整GameState，服务端不做session管理。

## 原子性证明
- **依赖**：所有引擎模块 + FastAPI
- **无状态**：每个请求独立，不依赖session/cookie
- **幂等性**：同一请求重复发送不会重复结算（通过step_number检测）

---

## API总览

| 方法 | 路径 | 功能 | 阶段 |
|------|------|------|------|
| POST | `/game/new` | 创建新游戏 | INIT |
| POST | `/game/gaokao/foresee` | 高考推演预览 | GAOKAO |
| POST | `/game/gaokao/execute` | 高考执行结算 | GAOKAO |
| POST | `/game/step/intent` | 玩家提交意图，获取候选事件 | MAIN_LOOP |
| POST | `/game/step/foresee` | 选定事件的推演预览 | MAIN_LOOP |
| POST | `/game/step/execute` | 执行选定事件结算 | MAIN_LOOP |
| GET | `/game/state/{game_id}` | 查询当前游戏状态 | 通用 |
| GET | `/replay/log/{game_id}` | 获取回忆列表 | 通用 |
| GET | `/replay/stage/{game_id}` | 获取阶段报告 | MAIN_LOOP |
| GET | `/replay/ending/{game_id}` | 获取结局总结（含旁白） | GAME_OVER |
| GET | `/replay/narrations/{game_id}` | 获取所有旁白 | 通用 |
| POST | `/admin/reload-events` | 热加载事件JSON | 管理 |

---

## 路由1: 游戏主流程

```python
# routers/game.py
from fastapi import APIRouter, HTTPException

router = APIRouter(prefix="/game", tags=["game"])

@router.post("/new")
async def create_game(request: CreateGameRequest) -> CreateGameResponse:
    """
    创建新游戏
    
    输入：角色名、家庭背景、seed(可选)
    输出：game_id + 初始状态
    """
    factory = get_game_factory()
    state = factory.create(
        character_name=request.character_name,
        background=request.background,
        seed=request.seed
    )
    
    # 保存初始存档
    save_manager = get_save_manager()
    await save_manager.save(state)
    
    return CreateGameResponse(
        game_id=state.game_id,
        state=state,
        next_action="gaokao"  # 前端据此展示高考界面
    )


@router.post("/gaokao/foresee")
async def gaokao_foresee(request: GaokaoForeseeRequest) -> ForeseeResponse:
    """
    高考推演预览
    
    输入：game_id + 投入度e
    输出：推演结果（预估学校档次、属性变化、风险）
    """
    state = await load_and_validate(request.game_id)
    if state.phase != GamePhase.GAOKAO:
        raise HTTPException(400, "当前阶段不是高考")
    
    event = get_event_system().registry.get_by_id("evt_gaokao")
    if not event:
        raise HTTPException(500, "高考事件缺失")
    
    # 推演（不修改存档）
    foresee = calculate_foresee(state.s_vector, state.age, 
                                 event.mechanics, request.effort)
    
    # 分层预估
    rate = min(event.mechanics.success_cap,
               event.mechanics.base_success_rate +
               event.mechanics.effort_bonus_max * math.sqrt(request.effort))
    tier_prediction = predict_tier(rate, event.mechanics.outcome_tiers)
    
    return ForeseeResponse(
        success_rate=foresee.foresee_rate,
        cost=foresee.foresee_cost,
        yield_success=foresee.foresee_yield_success,
        yield_fail=foresee.foresee_yield_fail,
        age_after=foresee.foresee_age,
        tier_prediction=tier_prediction,
    )


@router.post("/gaokao/execute")
async def gaokao_execute(request: GaokaoExecuteRequest) -> GaokaoExecuteResponse:
    """
    高考执行结算
    
    输入：game_id + 投入度e(玩家确认)
    输出：结算结果（实际学校、专业、属性变化、班主任旁白）
    """
    state = await load_and_validate(request.game_id)
    if state.phase != GamePhase.GAOKAO:
        raise HTTPException(400, "当前阶段不是高考")
    
    # 幂等性检查
    if state.step_number > 0:
        raise HTTPException(400, "高考已执行过")
    
    event = get_event_system().registry.get_by_id("evt_gaokao")
    gaokao_engine = get_gaokao_engine()
    
    result = gaokao_engine.settle_gaokao(state, event, request.effort, 0)
    
    # 触发班主任旁白
    ai = get_ai_provider()
    narration_trigger = get_narration_trigger()
    narrations = narration_trigger.check(state, event, result.settlement.record.success)
    
    narration_results = []
    for req in narrations:
        resp = await ai.generate_narration(req)
        narration_results.append(resp)
        state.narration_log.append(NarrationRecord(
            age=state.age,
            trigger_event_id="evt_gaokao",
            narrator_role=req.narrator_role,
            narrator_name=req.narrator_name,
            relationship=req.relationship,
            text=resp.text,
            emotion=resp.emotion,
            generated_by=resp.generated_by
        ))
    
    # 保存
    await get_save_manager().save(state)
    
    return GaokaoExecuteResponse(
        game_id=state.game_id,
        state=state,
        school_tier=result.school_tier,
        school_label=result.school_label,
        major=result.major,
        settlement=result.settlement,
        narrations=narration_results,
        next_action="university"
    )
```

---

## 路由2: 人生主循环

```python
@router.post("/step/intent")
async def submit_intent(request: IntentRequest) -> IntentResponse:
    """
    提交意图，获取候选事件（二选一）
    
    输入：game_id + 意图
    输出：2个候选事件
    状态转换：state不变，前端进入事件选择阶段
    """
    state = await load_and_validate(request.game_id)
    
    # 阶段一：红线扫描
    scheduler = get_scheduler()
    result = scheduler.step(state, request.intent, effort=0.5,  # effort暂不关心
                            step=state.step_number)
    
    if result.phase == "redline":
        # 红线触发：返回强制事件
        return IntentResponse(
            phase="redline",
            redline_event=result.candidates[0] if result.candidates else None,
            candidates=None,
            message="系统检测到危机状况，请做出应对选择"
        )
    
    # 正常流程：返回候选事件
    return IntentResponse(
        phase="candidate_selection",
        candidates=result.candidates,
        family_timer_warning=state.family_timer >= 4,  # 提前1步预警
    )


@router.post("/step/foresee")
async def step_foresee(request: ForeseeRequest) -> ForeseeResponse:
    """
    选定事件的推演预览
    
    输入：game_id + event_id + 投入度e
    输出：推演结果
    不修改存档
    """
    state = await load_and_validate(request.game_id)
    event = get_event_system().registry.get_by_id(request.event_id)
    
    if not event:
        raise HTTPException(404, "事件不存在")
    
    foresee = calculate_foresee(state.s_vector, state.age,
                                 event.mechanics, request.effort)
    
    return ForeseeResponse(
        success_rate=foresee.foresee_rate,
        cost=foresee.foresee_cost,
        yield_success=foresee.foresee_yield_success,
        yield_fail=foresee.foresee_yield_fail,
        age_after=foresee.foresee_age,
        time_cost_years=event.time_cost_years,
    )


@router.post("/step/execute")
async def step_execute(request: ExecuteRequest) -> ExecuteResponse:
    """
    执行选定事件结算
    
    输入：game_id + event_id + 投入度e
    输出：结算结果 + 可能的软性天意 + 可能的旁白
    修改存档
    """
    state = await load_and_validate(request.game_id)
    event = get_event_system().registry.get_by_id(request.event_id)
    
    if not event:
        raise HTTPException(404, "事件不存在")
    
    # 幂等性检查（同一step_number不重复结算）
    # 通过前端step_number与后端state.step_number比对
    if request.client_step_number != state.step_number:
        raise HTTPException(409, "步数冲突，请刷新状态后重试")
    
    scheduler = get_scheduler()
    result = scheduler.execute_selected(state, event, request.effort, 
                                         state.step_number)
    
    # 旁白检查
    narration_results = []
    if result.should_trigger_narration:
        ai = get_ai_provider()
        trigger = get_narration_trigger()
        narrations = trigger.check(state, event, result.record.success if result.record else False)
        for req in narrations:
            resp = await ai.generate_narration(req)
            narration_results.append(resp)
    
    # 阶段报告检查（每10步）
    stage_report = None
    if state.step_number > 0 and state.step_number % 10 == 0:
        stage_report = await generate_stage_report(state)
    
    # 保存
    await get_save_manager().save(state)
    
    return ExecuteResponse(
        game_id=state.game_id,
        state=state,
        settlement=result,
        micro_event=result.micro_event,
        narrations=narration_results,
        stage_report=stage_report,
        game_over=result.game_over,
        game_over_reason=result.game_over_reason,
        next_action="game_over" if result.game_over else "intent"
    )
```

---

## 路由3: 复盘API

```python
# routers/replay.py
router = APIRouter(prefix="/replay", tags=["replay"])

@router.get("/log/{game_id}")
async def get_event_log(game_id: str, limit: int = 20) -> EventLogResponse:
    """获取事件回忆列表"""
    state = await load_and_validate(game_id)
    logs = state.event_log[:limit]
    return EventLogResponse(game_id=game_id, logs=logs, total=len(state.event_log))


@router.get("/stage/{game_id}")
async def get_stage_report(game_id: str, stage: int = None) -> StageReportResponse:
    """
    获取阶段报告
    
    如果stage不指定，返回最新的阶段报告
    阶段报告每10步生成一次，在step_execute中触发
    """
    state = await load_and_validate(game_id)
    # 从event_log中提取指定阶段的事件
    # 调用AI生成报告
    ...


@router.get("/ending/{game_id}")
async def get_ending(game_id: str) -> EndingResponse:
    """
    获取结局总结
    
    仅在GAME_OVER阶段可用
    返回：AI人生总结(500-800字) + 所有旁白汇总
    """
    state = await load_and_validate(game_id)
    if state.phase != GamePhase.GAME_OVER:
        raise HTTPException(400, "游戏尚未结束")
    
    ai = get_ai_provider()
    summary_request = LifeSummaryRequest(
        character_name=state.character_name,
        final_age=state.age,
        final_s_vector=state.s_vector.to_dict(),
        final_tags=list(state.tags),
        event_log=[log.model_dump() for log in state.event_log],
        game_over_reason=state.game_over_reason or "natural",
        seed=state.seed
    )
    
    # 人生总结
    summary = await ai.generate_life_summary(summary_request)
    
    # 旁白汇总
    narrations = state.narration_log
    
    return EndingResponse(
        game_id=game_id,
        character_name=state.character_name,
        final_age=state.age,
        life_summary=summary,
        narrations=narrations,
        final_state=state.s_vector.to_dict(),
        final_tags=list(state.tags),
        event_count=len(state.event_log),
        seed=state.seed,
    )
```

---

## API数据契约（请求/响应模型）

```python
# 请求模型
class CreateGameRequest(BaseModel):
    character_name: str = Field(..., max_length=10)
    background: str = "middle"  # wealthy/middle/working/rural/hard
    seed: Optional[int] = None

class GaokaoForeseeRequest(BaseModel):
    game_id: str
    effort: float = Field(..., ge=0.1, le=1.0)

class GaokaoExecuteRequest(BaseModel):
    game_id: str
    effort: float = Field(..., ge=0.1, le=1.0)

class IntentRequest(BaseModel):
    game_id: str
    intent: str  # "💼 搏杀场" | "🏠 避风港" | "🌌 自留地" | "🎲 随波流"

class ForeseeRequest(BaseModel):
    game_id: str
    event_id: str
    effort: float = Field(..., ge=0.1, le=1.0)

class ExecuteRequest(BaseModel):
    game_id: str
    event_id: str
    effort: float = Field(..., ge=0.1, le=1.0)
    client_step_number: int  # 幂等性检查

# 响应模型
class ForeseeResponse(BaseModel):
    success_rate: float
    cost: Dict[str, float]
    yield_success: Dict[str, float]
    yield_fail: Dict[str, float]
    age_after: float
    time_cost_years: float = 0.0

class ExecuteResponse(BaseModel):
    game_id: str
    state: GameState
    settlement: SettlementResult
    micro_event: Optional[EventRecord]
    narrations: List[NarrationResponse]
    stage_report: Optional[str]
    game_over: bool
    game_over_reason: str = ""
    next_action: str

class EndingResponse(BaseModel):
    game_id: str
    character_name: str
    final_age: float
    life_summary: str
    narrations: List[NarrationRecord]
    final_state: Dict[str, float]
    final_tags: List[str]
    event_count: int
    seed: int
```

---

## 全局中间件

```python
# 幂等性中间件
from functools import wraps

def idempotent_by_step(func):
    """基于step_number的幂等性保证"""
    @wraps(func)
    async def wrapper(request, *args, **kwargs):
        # 从请求中提取game_id和client_step_number
        # 比对服务端state.step_number
        # 如果冲突，返回409
        ...
    return wrapper

# 异常处理
@router.exception_handler(HTTPException)
async def http_exception_handler(request, exc):
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": exc.detail, "code": exc.status_code}
    )

# 存档加载辅助
async def load_and_validate(game_id: str) -> GameState:
    state = await get_save_manager().load(game_id)
    if state is None:
        raise HTTPException(404, f"游戏存档不存在: {game_id}")
    return state
```

---

## 逻辑闭合性审查

### ⚠️ 无状态设计的并发问题
- **场景**：用户快速点击两次"执行"按钮
- **问题**：两个请求可能同时读取同一state，各自结算，两次写入覆盖
- **方案**：`client_step_number`比对。第二个请求发现step_number已被修改，返回409冲突
- **前端处理**：收到409后重新获取state，提示"操作已完成"

### ⚠️ AI旁白超时与用户体验
- **场景**：`/step/execute`中旁白生成超过3秒
- **问题**：用户等待结算结果时被旁白阻塞
- **方案**：旁白异步生成。结算结果立即返回（不含旁白），旁白通过WebSocket推送或轮询获取
- **优化**：结算API返回`narration_pending: true`，前端显示"旁白生成中..."

### ✅ 阶段报告生成的触发时机
- 每10步时在`/step/execute`中同步生成（不超过1秒，用Mock模板）
- AI版本异步生成，后续通过WebSocket推送更新

---

## 测试清单

```
test_create_game:             POST /game/new 返回正确初始状态
test_gaokao_foresee:          不同投入度产生不同推演结果
test_gaokao_execute:          高考结算正确，返回学校和专业
test_gaokao_idempotent:       重复执行被拒绝
test_intent_submit:           提交意图后返回2个候选事件
test_intent_redline:          红线状态下返回强制事件
test_step_foresee:            推演不修改存档
test_step_execute:            结算后状态正确更新
test_step_idempotent:         step冲突被拒绝
test_replay_log:              事件回忆正确返回
test_replay_ending:           结局包含AI总结和全部旁白
test_narration_pending:       旁白异步标记正确
test_stage_report_trigger:    每10步触发阶段报告
```

## 依赖
- FastAPI
- 所有引擎模块(SRV/Scheduler/EventSystem/Narration/AI)
- B1(数据模型)

## 被依赖
- 微信小程序前端
