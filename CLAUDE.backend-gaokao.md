# L2 · 高考模块

> 加载：高考结算 / 预测 / 志愿分配 / 学历双轨。

## 文件

```
backend/engine/gaokao.py
backend/events/data/gaokao/
├── evt_gaokao_exam.json / evt_gaokao_apply.json
├── student_graduate_events.json / gaokao.json
```

## 流程

```
高考考试 → 成绩计算 → 批次线 → 志愿填报 → 录取 → 大学入学
```

## 核心函数

| 函数 | 说明 |
|------|------|
| `settle_gaokao(state, rng)` | 结算：IQ + 随机 → 总分 → 批次 → 大学 |
| `predict_gaokao_tier(state)` | 预测：不消耗随机，可多次调用 |
| `apply_major(state, major, tier, rng)` | 志愿分配 |

## 批次体系（5 档）

| 批次 | IQ 门槛 | 分数段 | 专业数 |
|------|---------|--------|--------|
| `985` | 85+ | 650-750 | 10 |
| `211` | 70+ | 550-649 | 10 |
| `first_tier` | 55+ | 450-549 | 10 |
| `second_tier` | 40+ | 350-449 | 9 |
| `associate` | <40 | <350 | 8 |

985 率 ~5%、211 率 ~15%（v6 再平衡）

## 学历双轨

```
高中毕业 →
  ├── 985/211 大学 (4年) → 学士
  ├── 一本/二本 (4年) → 学士
  ├── 大专 (3年) → 副学士
  └── 直接就业 → 无学历
```

学历影响：职业门槛（医生/律师/投行需 college+）/ 晋升速度 / 收入基准

## 高考事件

- `evt_gaokao_exam`：投入度(复习) → IQ 临时加成 → 总分
- `evt_gaokao_apply`：冲刺/稳妥/保底策略 → 录取概率
- `student_graduate_events`：学位授予 → 学历 tag → 进入主循环

## 调试

```bash
pytest tests/test_gaokao.py -v  # 批次预测/分数分布/专业分配/学历 tag
```

## 关键约束

- 高考结算**不可逆**，phase GAOKAO → UNIVERSITY 或 MAIN_LOOP
- `predict_gaokao_tier()` 不消耗随机数
