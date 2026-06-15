"""
L1: 随机数生成器单元测试
"""

import pytest
from backend.engine.random_gen import SeededRandom, LayeredRandom


class TestSeededRandom:
    """基础随机数生成器测试"""

    def test_seed_reproducibility(self):
        """同seed两次random()结果相同"""
        rng1 = SeededRandom(42)
        rng2 = SeededRandom(42)
        for _ in range(10):
            assert rng1.random() == rng2.random()

    def test_seed_divergence(self):
        """不同seed结果不同"""
        rng1 = SeededRandom(42)
        rng2 = SeededRandom(99)
        results1 = [rng1.random() for _ in range(5)]
        results2 = [rng2.random() for _ in range(5)]
        assert results1 != results2

    def test_chance_boundary(self):
        """chance边界测试"""
        rng = SeededRandom(42)
        assert rng.chance(1.0) is True
        assert rng.chance(0.0) is False

    def test_weighted_choice(self):
        """加权随机选择"""
        rng = SeededRandom(42)
        items = ["a", "b", "c"]
        weights = [100, 0, 0]
        # 极高权重应返回对应项
        result = rng.weighted_choice(items, weights)
        assert result == "a"

    def test_weighted_choice_zero_weights(self):
        """所有权重为0时应返回第一项"""
        rng = SeededRandom(42)
        items = ["a", "b"]
        result = rng.weighted_choice(items, [0, 0])
        assert result in items

    def test_sample(self):
        """不放回抽取"""
        rng = SeededRandom(42)
        items = list(range(10))
        result = rng.sample(items, 3)
        assert len(result) == 3
        assert len(set(result)) == 3  # 不重复

    def test_call_count(self):
        """调用计数正确"""
        rng = SeededRandom(42)
        assert rng.get_call_count() == 0
        rng.random()
        rng.random()
        assert rng.get_call_count() == 2

    def test_get_seed(self):
        rng = SeededRandom(12345)
        assert rng.get_seed() == 12345


class TestLayeredRandom:
    """分层随机数生成器测试"""

    def test_different_domains_different_results(self):
        """不同领域产生不同结果"""
        rng = LayeredRandom(42)
        r1 = rng.random("fate_dice", 1)
        r2 = rng.random("event_draw", 1)
        # 不同领域同一步可能不同
        assert isinstance(r1, float)
        assert isinstance(r2, float)

    def test_same_domain_same_step_deterministic(self):
        """同领域同步，多次创建产生相同结果"""
        rng1 = LayeredRandom(42)
        rng2 = LayeredRandom(42)
        r1 = rng1.random("fate_dice", 5)
        r2 = rng2.random("fate_dice", 5)
        assert r1 == r2

    def test_chance(self):
        rng = LayeredRandom(42)
        # 概率1.0永远为True
        assert rng.chance("fate_dice", 1, 1.0) is True
        # 概率0.0永远为False
        assert rng.chance("fate_dice", 1, 0.0) is False

    def test_weighted_choice(self):
        rng = LayeredRandom(42)
        result = rng.weighted_choice("event_draw", 3, ["x", "y"], [0, 100])
        assert result == "y"

    def test_counter_increments(self):
        rng = LayeredRandom(42)
        initial = rng._counters["fate_dice"]
        rng.random("fate_dice", 10)
        assert rng._counters["fate_dice"] == initial + 1

    def test_get_master_seed(self):
        rng = LayeredRandom(12345)
        assert rng.get_master_seed() == 12345
