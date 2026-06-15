"""
I1: API接口层 — 复盘路由
"""

from fastapi import APIRouter, HTTPException
from backend.engine.data_models import GamePhase
from backend.engine.ai_narration import LifeSummaryRequest

router = APIRouter(prefix="/replay", tags=["replay"])


def _get_app():
    from backend.main import get_app_instance
    return get_app_instance()


async def _load_state(app, game_id: str):
    state = await app.state.save_manager.load(game_id)
    if state is None:
        raise HTTPException(404, f"游戏存档不存在: {game_id}")
    return state


@router.get("/log/{game_id}")
async def get_event_log(game_id: str, limit: int = 20, offset: int = 0):
    """获取事件回忆列表"""
    app = _get_app()
    state = await _load_state(app, game_id)
    logs = state.event_log[offset:offset + limit]
    return {
        "game_id": game_id,
        "logs": [log.model_dump() for log in logs],
        "total": len(state.event_log),
    }


@router.get("/ending/{game_id}")
async def get_ending(game_id: str):
    """获取结局总结"""
    app = _get_app()
    state = await _load_state(app, game_id)

    if state.phase != GamePhase.GAME_OVER:
        raise HTTPException(400, "游戏尚未结束")

    ai = app.state.ai_provider
    summary_request = LifeSummaryRequest(
        character_name=state.character_name,
        final_age=state.age,
        final_s_vector=state.s_vector.to_dict(),
        final_tags=list(state.tags),
        event_log=[log.model_dump() for log in state.event_log],
        game_over_reason=getattr(state, 'game_over_reason', 'natural') or 'natural',
        seed=state.seed,
    )

    summary = await ai.generate_life_summary(summary_request)

    return {
        "game_id": game_id,
        "character_name": state.character_name,
        "final_age": state.age,
        "life_summary": summary,
        "narrations": [
            n.model_dump() if hasattr(n, 'model_dump') else n
            for n in state.narration_log
        ],
        "final_state": state.s_vector.to_dict(),
        "final_tags": state.tags,
        "event_count": len(state.event_log),
        "seed": state.seed,
    }


@router.get("/narrations/{game_id}")
async def get_narrations(game_id: str):
    """获取所有旁白"""
    app = _get_app()
    state = await _load_state(app, game_id)
    return {
        "game_id": game_id,
        "narrations": [
            n.model_dump() if hasattr(n, 'model_dump') else n
            for n in state.narration_log
        ],
    }
