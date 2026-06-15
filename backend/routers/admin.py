"""
(refactoring-v4) 管理后台API
"""

from fastapi import APIRouter

router = APIRouter(prefix="/admin", tags=["admin"])


def _get_app():
    from backend.main import get_app_instance
    return get_app_instance()


@router.get("/events")
async def list_events():
    """返回所有已加载事件的摘要列表（含iq_dependency）"""
    app = _get_app()
    es = app.state.event_system
    events = []
    for eid in es.registry.get_all_ids():
        evt = es.registry.get_by_id(eid)
        if not evt:
            continue
        events.append({
            "event_id": evt.event_id,
            "event_name": evt.event_name,
            "pool": evt.pool,
            "risk_level": evt.risk_level,
            "iq_dependency": evt.mechanics.iq_dependency,
            "base_success_rate": evt.mechanics.base_success_rate,
            "time_years": evt.time_cost_years,
            "time_config": evt.mechanics.time_config.model_dump() if evt.mechanics.time_config else None,
            "intent_affinity": evt.intent_affinity,
            "life_stages": evt.trigger.life_stages,
            "narration_trigger": evt.narration_trigger,
        })
    return {"total": len(events), "events": events}


@router.get("/events/{event_id}")
async def get_event(event_id: str):
    """返回单个事件完整定义"""
    app = _get_app()
    evt = app.state.event_system.registry.get_by_id(event_id)
    if not evt:
        return {"error": "not found"}
    return evt.model_dump()


@router.get("/stats")
async def get_stats():
    """返回服务统计信息"""
    app = _get_app()
    es = app.state.event_system
    events = es.registry.get_all_ids()
    pools = {}
    for eid in events:
        evt = es.registry.get_by_id(eid)
        if evt:
            p = evt.pool
            pools[p] = pools.get(p, 0) + 1
    saves = await app.state.save_manager.list_saves(100)
    return {
        "event_count": len(events),
        "pool_distribution": pools,
        "save_count": len(saves),
        "career_count": len(app.state.career_registry.get_all_careers()) if hasattr(app.state, 'career_registry') else 0,
    }
