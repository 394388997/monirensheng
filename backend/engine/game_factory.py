"""
F1: 游戏状态机 + 存档管理 + 命运推手 + 新游戏工厂
"""

import uuid
import aiosqlite
from datetime import datetime
from typing import Optional, List

from backend.engine.data_models import (
    GameState, SVector, GamePhase, LifeStage, EventDefinition, DIM_KEYS,
)
from backend.engine.random_gen import LayeredRandom


# ============================================================
# 家庭背景配置
# ============================================================

FAMILY_BACKGROUNDS = {
    "wealthy": {
        "W": 65, "S_val": 60, "T": 55, "E": 50, "I": 55, "IQ": 55,
        "desc": "富裕家庭",
        "housing": "has_apartment", "vehicle": "has_car",
        "parent_intervention": 0.30,
    },
    "middle": {
        "W": 50, "S_val": 50, "T": 50, "E": 55, "I": 50, "IQ": 50,
        "desc": "中产家庭",
        "housing": "renting", "vehicle": "no_car",
        "parent_intervention": 0.15,
    },
    "working": {
        "W": 35, "S_val": 40, "T": 45, "E": 55, "I": 50, "IQ": 45,
        "desc": "工薪家庭",
        "housing": "renting", "vehicle": "no_car",
        "parent_intervention": 0.05,
    },
    "rural": {
        "W": 25, "S_val": 30, "T": 50, "E": 60, "I": 50, "IQ": 40,
        "desc": "农村家庭",
        "housing": "renting", "vehicle": "no_car",
        "parent_intervention": 0.0,
    },
    "hard": {
        "W": 15, "S_val": 20, "T": 40, "E": 55, "I": 55, "IQ": 45,
        "desc": "困难家庭",
        "housing": "renting", "vehicle": "no_car",
        "parent_intervention": 0.0,
    },
}


# ============================================================
# 游戏状态机
# ============================================================

class GameStateMachine:
    """游戏状态机——管理阶段转换"""

    TRANSITIONS = {
        GamePhase.INIT: [GamePhase.GAOKAO],
        GamePhase.GAOKAO: [GamePhase.UNIVERSITY, GamePhase.GAME_OVER],
        GamePhase.UNIVERSITY: [GamePhase.MAIN_LOOP, GamePhase.GAME_OVER],
        GamePhase.MAIN_LOOP: [GamePhase.GAME_OVER],
        GamePhase.GAME_OVER: [],
    }

    def can_transition(self, current: GamePhase, target: GamePhase) -> bool:
        return target in self.TRANSITIONS.get(current, [])

    def determine_phase_after_event(
        self,
        state: GameState,
        event: EventDefinition,
        is_success: bool,
    ) -> GamePhase:
        """事件结算后，判断是否应该切换阶段"""
        if is_success and event.outcomes.on_success_set_life_stage:
            ls = LifeStage(event.outcomes.on_success_set_life_stage)
            return self._life_stage_to_phase(ls)
        if not is_success and event.outcomes.on_fail_set_life_stage:
            ls = LifeStage(event.outcomes.on_fail_set_life_stage)
            return self._life_stage_to_phase(ls)
        return self._phase_by_age(state.age)

    def _phase_by_age(self, age: float) -> GamePhase:
        if age < 18.5:
            return GamePhase.GAOKAO
        elif age < 22:
            return GamePhase.UNIVERSITY
        else:
            return GamePhase.MAIN_LOOP

    def _life_stage_to_phase(self, stage: LifeStage) -> GamePhase:
        mapping = {
            LifeStage.GAOKAO_PREP: GamePhase.GAOKAO,
            LifeStage.UNIVERSITY: GamePhase.UNIVERSITY,
            LifeStage.EARLY_CAREER: GamePhase.MAIN_LOOP,
            LifeStage.MID_CAREER: GamePhase.MAIN_LOOP,
            LifeStage.LATE_CAREER: GamePhase.MAIN_LOOP,
            LifeStage.RETIREMENT: GamePhase.MAIN_LOOP,
        }
        return mapping.get(stage, GamePhase.MAIN_LOOP)


# ============================================================
# 存档管理器
# ============================================================

class SaveManager:
    """存档管理器——SQLite持久化"""

    def __init__(self, db_path: str = "saves.db"):
        self.db_path = db_path

    async def init_db(self):
        """初始化数据库表"""
        async with aiosqlite.connect(self.db_path) as db:
            await db.execute("PRAGMA journal_mode=WAL")
            await db.execute("""
                CREATE TABLE IF NOT EXISTS saves (
                    game_id TEXT PRIMARY KEY,
                    character_name TEXT,
                    seed INTEGER,
                    state_json TEXT,
                    created_at TEXT,
                    updated_at TEXT,
                    is_finished INTEGER DEFAULT 0
                )
            """)
            await db.commit()

    async def save(self, state: GameState):
        """保存游戏状态"""
        state.updated_at = datetime.now().isoformat()
        state_json = state.model_dump_json()

        async with aiosqlite.connect(self.db_path) as db:
            await db.execute("""
                INSERT OR REPLACE INTO saves
                (game_id, character_name, seed, state_json, created_at, updated_at, is_finished)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            """, (
                state.game_id, state.character_name, state.seed,
                state_json, state.created_at or datetime.now().isoformat(),
                state.updated_at,
                1 if state.phase == GamePhase.GAME_OVER else 0
            ))
            await db.commit()

    async def load(self, game_id: str) -> Optional[GameState]:
        """加载游戏状态"""
        async with aiosqlite.connect(self.db_path) as db:
            cursor = await db.execute(
                "SELECT state_json FROM saves WHERE game_id = ?", (game_id,)
            )
            row = await cursor.fetchone()
            if row:
                return GameState.model_validate_json(row[0])
        return None

    async def list_saves(self, limit: int = 10) -> list:
        """列出最近存档"""
        async with aiosqlite.connect(self.db_path) as db:
            cursor = await db.execute(
                """SELECT game_id, character_name, seed, created_at, updated_at, is_finished
                   FROM saves ORDER BY updated_at DESC LIMIT ?""",
                (limit,)
            )
            rows = await cursor.fetchall()
            return [
                {
                    "game_id": r[0], "character_name": r[1], "seed": r[2],
                    "created_at": r[3], "updated_at": r[4], "is_finished": r[5],
                }
                for r in rows
            ]

    async def delete_save(self, game_id: str):
        """删除存档"""
        async with aiosqlite.connect(self.db_path) as db:
            await db.execute("DELETE FROM saves WHERE game_id = ?", (game_id,))
            await db.commit()


# ============================================================
# 新游戏工厂
# ============================================================

class GameFactory:
    """创建新游戏实例"""

    def create(
        self,
        character_name: str,
        background: str = "middle",
        seed: int = None,
        s_vector_dict: dict = None,
    ) -> GameState:
        """创建新的游戏状态"""
        if seed is None:
            seed = abs(hash(str(uuid.uuid4()))) % (2**31)

        # (refactoring-v2) 支持自定义5属性
        if s_vector_dict:
            s_vector = SVector(**s_vector_dict)
        else:
            bg = FAMILY_BACKGROUNDS.get(background, FAMILY_BACKGROUNDS["middle"])
            s_vector = SVector(**{k: bg[k] for k in DIM_KEYS})

        bg = FAMILY_BACKGROUNDS.get(background, FAMILY_BACKGROUNDS["middle"])
        housing = bg.get("housing", "renting")
        vehicle = bg.get("vehicle", "no_car")
        state = GameState(
            game_id=str(uuid.uuid4())[:8],
            seed=seed,
            character_name=character_name,
            background=background,
            s_vector=s_vector,
            age=18.0,
            phase=GamePhase.GAOKAO,
            life_stage=LifeStage.GAOKAO_PREP,
            created_at=datetime.now().isoformat(),
            parents_state="has_parents",
            housing_state=housing,
            vehicle_state=vehicle,
            tags=["has_parents", housing, vehicle],
        )
        return state


# ============================================================
# 命运推手
# ============================================================

class FatePush:
    """命运推手——非侵入式轻量系统介入"""

    OPPORTUNITY_EVENT = "evt_stranger_kindness"
    OPPORTUNITY_PROBABILITY = 0.10
    REFLECTION_EVENT = "evt_midlife_reflection"
    REFLECTION_PROBABILITY = 0.08
    ROMANCE_EVENT = "evt_chance_encounter"
    ROMANCE_PROBABILITY = 0.05
    ROMANCE_AGE_RANGE = (22, 40)

    def check(
        self, state: GameState, step: int, rng: LayeredRandom
    ) -> List[str]:
        """检查所有命运推手条件，返回触发的事件ID列表"""
        triggers = []

        # 机会推手：I<20且E<20时10%概率
        if state.s_vector.I < 20 and state.s_vector.E < 20:
            if rng.chance("fate_push", step, self.OPPORTUNITY_PROBABILITY):
                triggers.append(self.OPPORTUNITY_EVENT)

        # 反思推手：35-50岁，事件够多
        if 35 <= state.age <= 50 and len(state.event_log) >= 15:
            if rng.chance("fate_push", step, self.REFLECTION_PROBABILITY):
                triggers.append(self.REFLECTION_EVENT)

        # 缘分推手：22-40岁单身
        if self.ROMANCE_AGE_RANGE[0] <= state.age <= self.ROMANCE_AGE_RANGE[1]:
            if "married" not in state.tags and "in_relationship" not in state.tags:
                if rng.chance("fate_push", step, self.ROMANCE_PROBABILITY):
                    triggers.append(self.ROMANCE_EVENT)

        return triggers
