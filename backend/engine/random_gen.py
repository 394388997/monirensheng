"""
A2: 随机数生成器 — 基于Seed的可复现随机

游戏唯一随机源。支持seed复现和分层独立。
"""

import random
import hashlib
from typing import Any, List, Optional


def _make_domain_seed(master_seed: int, domain: str) -> int:
    """从主seed+域名生成子seed"""
    h = hashlib.md5(f"{master_seed}:{domain}".encode()).hexdigest()
    return int(h[:8], 16)


class SeededRandom:
    """基于seed的简单随机数生成器，支持复现"""

    def __init__(self, seed: int):
        self._seed = seed
        self._rng = random.Random(seed)
        self._call_count = 0

    def random(self) -> float:
        """返回 [0, 1) 的均匀随机浮点数"""
        self._call_count += 1
        return self._rng.random()

    def chance(self, probability: float) -> bool:
        """以 probability 概率返回True"""
        return self.random() < probability

    def weighted_choice(self, items: list, weights: list) -> Any:
        """加权随机选择，返回items中的一项"""
        if not items:
            return None
        total = sum(weights)
        if total == 0:
            return items[0]
        return self._rng.choices(items, weights=weights, k=1)[0]

    def choices(self, items: list, weights: list, k: int) -> list:
        """加权随机选择k项(可重复)"""
        return self._rng.choices(items, weights=weights, k=k)

    def sample(self, items: list, k: int) -> list:
        """不放回随机抽取k项"""
        return self._rng.sample(items, min(k, len(items)))

    def get_seed(self) -> int:
        return self._seed

    def get_call_count(self) -> int:
        return self._call_count


class LayeredRandom:
    """
    分层随机：每类随机使用独立子seed，互不干扰

    解决新增随机调用导致后续结果全部变化的问题。
    """

    RNG_DOMAINS = [
        "fate_dice",        # 命运掷骰
        "event_draw",       # 事件抽取
        "fate_interlude",   # 软性天意判定
        "redline_dice",     # 崩盘概率判定
        "fate_push",        # 命运推手
        "crit_dice",        # (refactoring-v3) 暴击判定
        "initial_roll",     # 初始设定随机
    ]

    def __init__(self, master_seed: int):
        self._master_seed = master_seed
        self._rngs = {}
        for domain in self.RNG_DOMAINS:
            domain_seed = _make_domain_seed(master_seed, domain)
            self._rngs[domain] = random.Random(domain_seed)
        self._counters = {d: 0 for d in self.RNG_DOMAINS}

    def _get_rng_state(self, domain: str, step: int) -> random.Random:
        """获取确定性RNG状态"""
        counter = self._counters.get(domain, 0)
        offset_seed = _make_domain_seed(
            self._master_seed, f"{domain}:{step}:{counter}"
        )
        rng = random.Random(offset_seed)
        self._counters[domain] = counter + 1
        return rng

    def random(self, domain: str, step: int) -> float:
        """使用指定领域的RNG"""
        rng = self._get_rng_state(domain, step)
        return rng.random()

    def chance(self, domain: str, step: int, probability: float) -> bool:
        """以 probability 概率返回True"""
        return self.random(domain, step) < probability

    def weighted_choice(
        self, domain: str, step: int, items: list, weights: list
    ) -> Any:
        """加权随机选择"""
        if not items:
            return None
        total = sum(weights)
        if total == 0:
            return items[0]
        rng = self._get_rng_state(domain, step)
        return rng.choices(items, weights=weights, k=1)[0]

    def get_master_seed(self) -> int:
        return self._master_seed
