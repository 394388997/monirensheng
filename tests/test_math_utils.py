"""
L0/L1: 数学函数单元测试
"""

import pytest
from backend.engine.math_utils import R, V, M_yield, M_cost, clamp_value, calculate_foresee_rate


class TestR:
    """收益阻力函数测试"""

    def test_boundaries(self):
        assert R(0) == 1.5
        assert R(50) == 1.0
        assert R(100) == 0.5

    def test_monotonic_decreasing(self):
        assert R(30) > R(70)
        assert R(10) > R(90)

    def test_output_range(self):
        for x in range(0, 101, 5):
            assert 0.5 <= R(x) <= 1.5, f"R({x}) = {R(x)} 超出范围 [0.5, 1.5]"

    def test_midpoint(self):
        assert R(25) == 1.25
        assert R(75) == 0.75


class TestV:
    """损耗脆弱度函数测试"""

    def test_healthy_zone(self):
        for x in range(35, 101, 5):
            assert V(x) == 1.0, f"V({x}) 应为 1.0，实际 {V(x)}"

    def test_max_vulnerability(self):
        assert V(0) == 2.0

    def test_monotonic_decreasing(self):
        assert V(10) > V(20)
        assert V(20) > V(30)
        assert V(30) > V(35)

    def test_output_range(self):
        for x in range(0, 101, 5):
            assert 1.0 <= V(x) <= 2.0, f"V({x}) = {V(x)} 超出范围 [1.0, 2.0]"

    def test_specific_values(self):
        assert V(25) == pytest.approx(1.2857, rel=1e-3)
        assert V(10) == pytest.approx(1.7143, rel=1e-3)


class TestM:
    """努力映射函数测试"""

    def test_breakeven(self):
        """e=0.5时cost=yield"""
        assert M_cost(0.5) == 0.5
        assert M_yield(0.5) == 0.5

    def test_high_effort_penalty(self):
        """e=1.0时cost>yield"""
        assert M_cost(1.0) == 1.5
        assert M_cost(1.0) > M_yield(1.0)

    def test_low_effort_safety(self):
        """e=0.1时cost极小"""
        assert M_cost(0.1) < M_yield(0.1)
        assert M_cost(0.1) == pytest.approx(0.06)

    def test_nonlinear_cost(self):
        """代价是非线性的"""
        c1 = M_cost(0.6)
        c2 = M_cost(0.8)
        # 从0.6到0.8的cost增长应该大于从0.4到0.6的增长
        cost_jump_low = M_cost(0.6) - M_cost(0.4)
        cost_jump_high = M_cost(0.8) - M_cost(0.6)
        assert cost_jump_high > cost_jump_low

    def test_cost_values(self):
        assert M_cost(0.3) == pytest.approx(0.24)
        assert M_cost(0.7) == pytest.approx(0.84)
        assert M_cost(0.9) == pytest.approx(1.26)


class TestClamp:
    """钳制函数测试"""

    def test_normal_range(self):
        assert clamp_value(50) == 50
        assert clamp_value(0) == 0
        assert clamp_value(100) == 100

    def test_below_min(self):
        assert clamp_value(-5) == 0
        assert clamp_value(-100) == 0

    def test_above_max(self):
        assert clamp_value(105) == 100
        assert clamp_value(200) == 100

    def test_custom_range(self):
        assert clamp_value(5, 10, 20) == 10
        assert clamp_value(25, 10, 20) == 20
        assert clamp_value(15, 10, 20) == 15


class TestForeseeRate:
    """预测成功率计算测试"""

    def test_normal_calculation(self):
        rate = calculate_foresee_rate(0.4, 0.3, 0.9, 0.5)
        expected = min(0.9, 0.4 + 0.3 * (0.5 ** 0.5))
        assert rate == expected

    def test_capped_at_max(self):
        rate = calculate_foresee_rate(0.5, 0.5, 0.8, 1.0)
        assert rate == 0.8

    def test_effort_matters(self):
        r1 = calculate_foresee_rate(0.4, 0.3, 0.9, 0.3)
        r2 = calculate_foresee_rate(0.4, 0.3, 0.9, 0.8)
        assert r2 > r1
