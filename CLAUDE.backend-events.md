# L2 · 事件系统与调度器

> 加载：事件 JSON 结构 / 加载筛选 / 添加修改事件 / 5 阶段调度。

## 文件

```
backend/engine/
├── event_system.py      ← 事件加载/注册表/筛选/权重抽取
├── scheduler.py         ← 5 阶段调度 + 红线扫描
backend/events/data/     ← ~65 JSON 事件
├── careers/             ← 23 职业定义
├── family_paths/ social_paths/ property_chains/
├── gaokao/ black_swans/
└── *.json               ← ~45 职业/通用事件
```

## 事件 JSON 结构

```json
{
  "event_id": "evt_xxx", "event_name": "...",
  "pool": "career_high_pressure | family_interaction | leisure | self_improvement | ...",
  "conditions": {
    "age_range": [min, max], "tag_required": [], "tag_forbidden": [],
    "life_stage": "EARLY_CAREER", "s_vector_min": {}, "s_vector_max": {},
    "career_stage_scope": ["junior"], "education": "college",
    "student_category": "advance", "student_year_range": [1, 4]
  },
  "s_requirements": {"W": 5, "T": 10},
  "effects": {
    "base_yield": {}, "base_cost": {}, "dimension_weights": {},
    "crit_bonus_dimensions": [], "tags_granted": [], "tags_removed": [],
    "trigger_once": true
  },
  "outcomes": {
    "success": { "narrative": "...", "tags": [], "s_vector_delta": {} },
    "failure": { "narrative": "...", "tags": [], "s_vector_delta": {} }
  },
  "narrative": "..."
}
```

## 事件池

| Pool | 意图 | 说明 |
|------|------|------|
| `career_high_pressure` | CAREER | 高压职业 |
| `investment` | CAREER | 投资 |
| `self_improvement` | CAREER/SELF | 自我提升 |
| `family_interaction` | FAMILY | 家庭互动 |
| `friends` | FAMILY | 朋友 |
| `leisure` | SELF | 休闲 |
| `social_random` | SELF/RANDOM | 随机社交 |
| `promotion` | PROMOTION | 晋升 |
| `redline` | 自动 | 红线 |
| `gaokao` | 特殊 | 高考 |

## 事件系统 (`event_system.py`)

### EventRegistry
`load_all(root_dir)` / `get_by_id()` / `get_by_pool()` / `get_load_errors()`

### FilterContext
```python
FilterContext(age, tags, s_vector, life_stage, steps_since_last_event,
              triggered_once_events, education, student_category, career_level, student_year)
```

### 筛选流程
1. 加载：递归扫描 `events/data/` → EventDefinition
2. 索引：按 pool/tag/life_stage 倒排
3. 过滤：`filter_candidates(ctx, pool_list)` — trigger_once/age_range/tag_required/tag_forbidden/career_stage_scope/student_year_range/s_vector_min_max
4. 权重：`calculate_weights(candidates, ctx)` — 稀有度 × 上下文匹配
5. 抽取：`weighted_sample(candidates, weights, rng)`

## 调度器 (`scheduler.py`)

5 阶段管线：
```
RedlineScanner → Intent Routing → Candidate Filter → Weighted Sample → SRV Settlement
```

### 意图→池映射
```python
INTENT_POOL_MAP = {
    CAREER:    ["career_high_pressure", "investment", "self_improvement"],
    FAMILY:    ["family_interaction", "friends"],
    SELF:      ["leisure", "self_improvement", "social_random"],
    RANDOM:    ["social_random"],
    PROMOTION: ["promotion"],
}
```

### RedlineScanner
独立于意图，持续监控：
- W<5 → 财务红线 / T<5 → 时间枯竭 / E<5 → 情感危机
- 红线事件优先级最高，跳过意图路由

### SchedulingResult
```python
SchedulingResult(phase, candidates, settlement, message)
```

## 添加/修改事件 Checklist

1. 创建/编辑 `events/data/xxx.json`，`event_id` 唯一
2. `conditions` 至少含 `age_range` + `pool`
3. `effects` 含 `base_yield` + `base_cost`
4. 如需标签：`tags_granted` / `tags_removed`
5. 如需一次性：`trigger_once: true`
6. 新 pool → 在 `scheduler.py` `INTENT_POOL_MAP` 注册
7. 重启后端验证加载
