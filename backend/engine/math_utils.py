"""
A1: 基础数学函数 — 纯函数原子单元

整个引擎的数学基座。四个函数均为纯函数（无副作用、无随机、无IO）。
"""

import math


def R(x: float) -> float:
    """
    收益阻力函数
    R(x) = 1.5 - x / 100

    输入: x ∈ [0, 100]，某维度当前值
    输出: ∈ [0.5, 1.5]，收益阻力系数

    x=0 → 1.5 (一穷二白，努力1.5倍见效)
    x=50 → 1.0 (正常阻力)
    x=100 → 0.5 (顶尖后极难寸进)
    """
    return 1.5 - x / 100.0


def V(x: float) -> float:
    """
    损耗脆弱度函数
    V(x) = 1 + max(0, (35 - x) / 35)

    输入: x ∈ [0, 100]，某维度当前值
    输出: ∈ [1.0, 2.0]，损耗脆弱度系数

    x≥35 → 1.0 (健康区，正常承受)
    x=0 → 2.0 (岌岌可危，伤害翻倍)
    """
    return 1.0 + max(0.0, (35.0 - x) / 35.0)


def M_yield(e: float) -> float:
    """
    收益乘子（线性）
    M_yield(e) = e

    输入: e ∈ [0.1, 1.0]，玩家投入度
    输出: ∈ [0.1, 1.0]
    """
    return e


def M_cost(e: float) -> float:
    """
    代价乘子（非线性二次增长）
    M_cost(e) = 0.5 × e + e²

    输入: e ∈ [0.1, 1.0]，玩家投入度
    输出: ∈ [0.06, 1.5]

    e=0.5时 cost/yield = 1.0 (平衡点)
    e=1.0时 cost/yield = 1.5 (拼命代价大)
    """
    return 0.5 * e + e * e


def clamp_value(value: float, lo: float = 0.0, hi: float = 100.0) -> float:
    """硬钳制：[lo, hi]"""
    return max(lo, min(hi, value))


def calculate_foresee_rate(
    base_success_rate: float,
    effort_bonus_max: float,
    success_cap: float,
    effort: float,
) -> float:
    """
    计算预测成功率
    rate = min(cap, base + bonus_max * sqrt(effort))

    sqrt(e)确保投入度边际递减
    """
    rate = base_success_rate + effort_bonus_max * math.sqrt(effort)
    return min(success_cap, rate)


# ============================================================
# (refactoring-v3) 暴击系统
# ============================================================

def crit_factor(iq: float) -> float:
    """
    IQ映射到暴击因子（凹函数，指数1.5）

    crit = (IQ / 100)^1.5
    IQ=0→0, IQ=50→0.354, IQ=70→0.586, IQ=100→1.0
    """
    return (iq / 100.0) ** 1.5


def calculate_crit_base_rate(
    iq: float,
    iq_dependency: float,
    effort: float,
    time_years: float,
    luck_bonus: float = 0.0,
) -> float:
    """
    (refactoring-v3/v5) 暴击基础率 — v5加入幸运加成

    crit_base = crit_factor(IQ) * iq_dependency * (1 + 0.05*time_years) * (1 + 0.1*effort) * (1 + luck_bonus)
    """
    return crit_factor(iq) * iq_dependency * (1.0 + 0.05 * time_years) * (1.0 + 0.1 * effort) * (1.0 + luck_bonus)


def calculate_luck_bonus(s_vector) -> float:
    """(v5) 高属性幸运加成: 每条属性≥75贡献8%暴击率"""
    if s_vector is None:
        return 0.0
    high_count = sum(1 for d in ["W", "S_val", "T", "E", "I"] if getattr(s_vector, d, 50) >= 75)
    return high_count * 0.08


def calculate_crit_preview(
    iq: float,
    iq_dependency: float,
    effort: float,
    time_years: float,
    luck_bonus: float = 0.0,
) -> dict:
    """
    (refactoring-v3/v5) 暴击预览 — v5加入幸运加成

    返回:
      crit_factor: IQ→暴击潜力
      iq_dependency: 事件IQ依赖度
      luck_bonus: (v5) 高属性幸运加成
      base_rate: 暴击基础率
      minor_prob: 小暴(2x)概率
      major_prob: 中暴(4x)概率
      perfect_prob: 完美暴(8x)概率
    """
    base = calculate_crit_base_rate(iq, iq_dependency, effort, time_years, luck_bonus)
    return {
        "crit_factor": round(crit_factor(iq), 4),
        "iq_dependency": iq_dependency,
        "luck_bonus": round(luck_bonus, 4),
        "base_rate": round(base, 4),
        "minor_prob": round(base * 0.70, 4),
        "major_prob": round(base * 0.25, 4),
        "perfect_prob": round(base * 0.05, 4),
        "minor_mult": 2.0,
        "major_mult": 4.0,
        "perfect_mult": 8.0,
    }
