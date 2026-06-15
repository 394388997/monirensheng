# L2 · 标签系统与注册表

> 加载：标签管理 / 修饰符 / 职业/家庭/社交注册表 / 晋升 / progression。

## 文件

```
backend/engine/
├── tag_manager.py          ← 标签生命周期
├── tag_modifier.py         ← 被动修饰符聚合
├── career_registry.py      ← 23 职业 + 晋升
├── family_registry.py      ← 家庭路径
├── social_registry.py      ← 社交路径（房产/车辆）
└── progression_engine.py   ← tag 年龄自动推进
backend/events/data/
├── careers/                ← 23 职业 JSON
├── family_paths/           ← child.json / parents.json
├── social_paths/           ← housing.json / vehicle.json
└── property_chains/        ← 资产链
```

## 标签管理器 (`tag_manager.py`)

### 标签类型
- 职业：`career:teacher` `career:doctor_junior` `career:programmer_senior`
- 家庭：`family:married` `family:has_child` `family:child_elementary`
- 社交：`social:has_apartment` `social:has_car` `social:has_house`
- 事件：结算后授予的临时/永久标签
- 状态：`status:burnout` `status:inspired` `status:lucky`

### 核心操作
`add_tag(state, tag)` / `remove_tag(state, tag)` / `has_tag(state, tag)` / `get_tags_by_prefix(state, prefix)`
同前缀冲突：新标签替换旧标签（如 career 变更）

## 修饰符引擎 (`tag_modifier.py`)

标签对 SVector/收益率/消耗率的持续被动影响。

### 修饰符类型
- 属性加成：`career:doctor` → IQ+5 W+3
- 收益率修正：`status:inspired` → yield×1.2
- 消耗率修正：`status:burnout` → cost×1.5
- 维度权重偏移：改变结算权重

### 聚合流程
遍历所有 tag → 查 career/family/social registry → 同类叠加(加法) 异类叠乘 → `ModifierSnapshot(yield_mult, cost_mult, dim_bonuses, dim_weight_shifts)`

## 职业注册表 (`career_registry.py`)

### 职业 JSON 结构
```json
{
  "career_id": "teacher", "career_name": "教师",
  "stages": [
    { "stage": "junior", "title": "初级教师", "years": [0,5],
      "s_requirements": {"IQ":40}, "tags": ["career:teacher_junior"],
      "modifiers": {"W":2, "IQ":3} },
    { "stage": "mid", "title": "中级教师", "years": [5,15], ... },
    { "stage": "senior", "title": "高级教师", "years": [15,99], ... }
  ],
  "entry_requirements": { "education": "college", "s_vector_min": {"IQ":30} }
}
```

### 23 个职业
teacher / doctor / programmer / freelancer / delivery_rider / chef / construction_worker / farmer / accountant / police_officer / salesperson / journalist / content_creator / data_analyst / counselor / lawyer / investment_banker / professor / architect / pilot / diplomat / student / (1 more)

### 晋升判定
- 检查 years range + s_requirements → PROMOTION intent → scheduler 触发
- 晋升后旧 tag → 新 tag（`career:teacher_junior` → `career:teacher_mid`）

## 家庭注册表 (`family_registry.py`)

- **子女路径**：`no_child` → `newborn` → `toddler` → `elementary` → `teen` → `adult`，每阶段有年龄范围/父母消耗
- **父母路径**：`healthy` → `aging` → `elderly` → `passed`，随玩家年龄自动推进

## 社交注册表 (`social_registry.py`)

- **住房链**：`homeless` → `renting` → `has_apartment` → `has_house` → `has_villa`
- **车辆链**：`no_car` → `has_bike` → `has_electric_bike` → `has_economy_car` → `has_luxury_car`
- 每阶段：cost / upgrade_requirements / modifiers

## 添加新职业 Checklist

1. 创建 `events/data/careers/<career_id>.json`
2. 定义 stages (≥ junior/mid/senior)，含 years/tags/modifiers
3. 定义 entry_requirements
4. 创建对应职业事件 JSON
5. 无需手动注册（自动扫描 `careers/` 目录）
6. 晋升事件 → PROMOTION pool
