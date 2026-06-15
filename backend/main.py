"""
模拟人生 · 命运引擎 — FastAPI 主入口
"""

import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.engine.math_utils import R, V, M_yield, M_cost, clamp_value
from backend.engine.random_gen import LayeredRandom, SeededRandom
from backend.engine.data_models import GameState, SVector, Intent
from backend.engine.srv_engine import SRVEngine, calculate_foresee
from backend.engine.event_system import EventSystem
from backend.engine.tag_manager import TagManager
from backend.engine.scheduler import Scheduler
from backend.engine.gaokao import settle_gaokao, predict_gaokao_tier
from backend.engine.game_factory import GameFactory, SaveManager, FatePush
from backend.engine.career_registry import CareerRegistry
from backend.engine.family_registry import FamilyRegistry
from backend.engine.social_registry import SocialRegistry
from backend.engine.tag_modifier import TagModifierEngine
from backend.engine.progression_engine import ProgressionEngine
from backend.engine.ai_narration import (
    MockAIProvider, AIProviderWithFallback, NarrationTrigger
)
from backend.routers import game, replay, admin


# 全局app引用
_app_instance = None


def get_app_instance():
    """获取当前FastAPI app实例"""
    global _app_instance
    return _app_instance


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理"""
    global _app_instance
    _app_instance = app

    # 启动时初始化
    events_root = os.path.join(os.path.dirname(__file__), "events", "data")
    db_path = os.path.join(os.path.dirname(__file__), "..", "saves.db")

    # 创建引擎实例
    rng = LayeredRandom(master_seed=42)
    event_system = EventSystem(events_root)

    # v1: 加载三大标签体系
    career_registry = CareerRegistry(os.path.join(events_root, "careers"))
    family_registry = FamilyRegistry(os.path.join(events_root, "family_paths"))
    social_registry = SocialRegistry(os.path.join(events_root, "social_paths"))

    modifier_engine = TagModifierEngine(career_registry, family_registry, social_registry)
    progression_engine = ProgressionEngine(career_registry, family_registry, social_registry)

    srv_engine = SRVEngine(rng)
    srv_engine.modifier_engine = modifier_engine
    srv_engine.progression_engine = progression_engine

    tag_manager = TagManager()
    scheduler = Scheduler(srv_engine, event_system, rng)
    scheduler.career_registry = career_registry
    scheduler.family_registry = family_registry
    scheduler.social_registry = social_registry

    factory = GameFactory()
    save_manager = SaveManager(db_path)
    await save_manager.init_db()

    ai_provider = AIProviderWithFallback(MockAIProvider(), MockAIProvider())
    narration_trigger = NarrationTrigger()

    # 存储到app.state
    app.state.rng = rng
    app.state.event_system = event_system
    app.state.srv_engine = srv_engine
    app.state.tag_manager = tag_manager
    app.state.scheduler = scheduler
    app.state.factory = factory
    app.state.save_manager = save_manager
    app.state.ai_provider = ai_provider
    app.state.narration_trigger = narration_trigger
    app.state.career_registry = career_registry
    app.state.family_registry = family_registry
    app.state.social_registry = social_registry
    app.state.modifier_engine = modifier_engine

    load_errors = event_system.get_load_errors()
    load_errors += career_registry.get_load_errors()
    load_errors += family_registry.get_load_errors()
    load_errors += social_registry.get_load_errors()
    if load_errors:
        print(f"[WARN] 事件加载警告: {len(load_errors)}个错误")
        for err in load_errors[:5]:
            print(f"  - {err['file']}: {err['error']}")

    event_count = len(event_system.registry.get_all_ids())
    print(f"[OK] 命运引擎启动完成 - {event_count}个事件已加载")

    yield

    # 关闭时清理
    print("命运引擎已关闭")


app = FastAPI(
    title="模拟人生 · 命运引擎",
    description="Destiny Engine — 可执行产品与技术方案 v4",
    version="4.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(game.router)
app.include_router(replay.router)
app.include_router(admin.router)


@app.get("/")
async def root():
    return {
        "name": "模拟人生 · 命运引擎",
        "version": "4.0.0",
        "status": "running",
    }


@app.get("/health")
async def health():
    return {"status": "ok"}


# ============================================================
# 直接运行入口
# ============================================================

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
