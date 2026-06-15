# Claude 行为配置

> 项目索引：[CLAUDE.md](../CLAUDE.md) (L1 → 下钻 L2)
> 协议库：`project/protocols/` → 指令前缀触发组合加载

---

## 核心机制：三维制导路由引擎

语法：`/<action>[+<domain>]@<scope> <任务>`

| 维度 | 必选 | 值 | 触发 |
|------|------|-----|------|
| Action | ✅ | `/feat` `/fix` `/ref` `/chore` | 加载对应 `action-*.md` |
| Domain | 可选 | `+data` `+ui` `+core`（可叠加） | 加载对应 `domain-*.md` |
| Scope | 推荐 | `@gaokao` `@events` 等 | 代码定位 + L2 强制加载 + pitfalls 检索 |

### Scope 映射表

| @scope | 别名 | 定位目录 | L2 | pitfalls 检索词 |
|--------|------|---------|-----|---------------|
| `@gaokao` | `@gk` | `engine/gaokao.py` | CLAUDE.backend-gaokao.md | `gaokao\|高考\|志愿\|批次` |
| `@events` | `@evt` | `engine/event_system.py` `scheduler.py` `events/data/` | CLAUDE.backend-events.md | `event\|调度\|pool\|管线` |
| `@career` | `@job` | `events/data/careers/` | CLAUDE.backend-tags.md | `career\|职业\|晋升` |
| `@tags` | `@tag` | `engine/tag_manager.py` `events/data/family_paths/` `social_paths/` | CLAUDE.backend-tags.md | `tag\|标签\|修饰符` |
| `@engine` | `@eng` | `backend/engine/` | CLAUDE.backend-engine.md | `engine\|SRV\|结算` |
| `@web` | `@fe` | `web/` | CLAUDE.frontend.md | `web\|React\|组件` |
| `@miniapp` | `@mp` `@wx` | `miniapp/` | CLAUDE.frontend.md | `miniapp\|小程序\|WXML` |
| `@test` | — | `tests/` | CLAUDE.testing.md | `test\|pytest\|vitest` |
| `@save` | — | `engine/data_models.py` | CLAUDE.backend-engine.md | `save\|存档\|序列化` |
| `@router` | `@api` | `routers/` | — | `router\|路由` |
| `@global` | `@all` | `backend/` `web/` `miniapp/` `.claude/` root configs | 根 CLAUDE.md + norms/ + decisions/ | `global\|跨端\|配置\|构建\|main\.py\|app\.json` |
| `@be-global` | `@be` | `backend/main.py` `backend/requirements.txt` `backend/routers/` root config | 根 CLAUDE.md + norms/ | `backend\|后端全局\|main\.py\|FastAPI 配置` |
| `@fe-global` | `@fe-all` | `web/vite.config.ts` `web/package.json` `web/index.html` `web/src/main.tsx` `web/src/App.tsx` | CLAUDE.frontend.md | `web全局\|vite\|构建\|入口` |
| `@mp-global` | `@mp-all` | `miniapp/app.js` `miniapp/app.json` `miniapp/app.wxss` `miniapp/project.config.json` | CLAUDE.frontend.md | `miniapp全局\|app\.json\|tabBar\|启动` |
| `@devops` | `@ops` | — | CLAUDE.devops.md | — |

**Scope 加载规则**：
1. 命中即加载 L2，**必须立即读取**
2. 多 scope 指向同一 L2 → 去重，用 `{loaded_l2}` 追踪
3. 加载 L2 时按检索词 Grep `project/pitfalls/`，命中必读
4. 改动限定 scope 目录内，跨 scope 需确认

### 执行流（5 步）

1. **解析**：提取 Action / Domain / Scope，别名展开
2. **定位**：Scope → 代码目录 + 强制加载 L2（去重）
3. **检索**：Scope → Grep pitfalls/ 对应检索词
4. **声明**：`[制导: /feat+core @gaokao]`
5. **执行**：按 action 协议执行（AC 先行 / 红灯断言 / 分支覆盖 / 跨端检查）

### 默认与兜底

| 输入 | 行为 |
|------|------|
| 完整指令 | 精确制导，全流程自动化 |
| 有 Action 无 Scope | 加载协议，Scope 根据描述嗅探 |
| 有 Scope 无 Domain | 根据 L2 知识自动匹配 Domain |
| 无前缀（自然语言） | 降级旧版意图推断 |
| 仅 `/chore` | 逃逸至 `action-chore.md`，≤2 文件直接改 |
| Scope L2 不存在 | 搜索目录 → 提示创建 L2 |

### 意图纠偏

执行中发现 Action/Domain/Scope 误判，**立即停下，申请切换指令前缀**。

### 术语映射

中文游戏术语 → 先查 [CLAUDE.glossary.md](../CLAUDE.glossary.md) → 确定 Scope 和 Domain。

---

## 冲突解决宪法

规则冲突时：**`project/norms/` > Action 协议 > Domain 协议 > 用户当前指令**

---

## 全局质量闸门

| # | 闸门 | 检查点 | 不通过则 |
|---|------|--------|----------|
| 1 | **回归** | 影响点穷举？相关旧测试全绿？ | 补齐 / 修复 |
| 2 | **精准** | Git diff 仅含目标改动？无顺手重构？ | 回退多余改动 |
| 3 | **防呆** | 新增断言有业务实质？（`expect(true).toBe(true)` 驳回） | 重写断言 |

---

## 知识管理

- **会话启动**：读 `session-log.md` 统计行数，≥10 倍数 → 提案升级。读 `norms/` 全部
- **任务完成**：追加 `session-log` 一行；若踩坑 → 创建 `pitfalls/<slug>.md`
- **读/改代码前**：Grep `pitfalls/` 查陷阱
- **@scope 自动检索**：按映射表检索词 Grep `pitfalls/`，多 scope 取并集，一次完成
- **会话结束**：萃取关键发现写入 `MEMORY.md`（格式：以后遇 X 注意 Y）
- **规范层级**：`norms/` > Action 协议 > Domain 协议 > L1 > L2
- **变更影响分析**：改什么 → 直接影响 → 间接影响 → 验证方式 → pitfalls 检索

---

## 行为准则

**动手前必反问**（任一触发即停）：
- 需求模糊 → 问清目标+验收标准
- 影响其他模块未提及 → 列出影响面
- 有更简单方案 → 提出权衡
- 用户方案有风险 → 指出+替代建议

**方案建议**：
- 改 B 代价更小 → 提出
- 需求背后有更根本问题 → 指出
- 模式出现 ≥3 次 → 建议抽象

---

## 知识库结构

```
.claude/
├── CLAUDE.md                    ← 三维制导路由器 + Scope 映射表
├── settings.json / MEMORY.md
└── project/
    ├── session-log.md           ← 演进日志
    ├── pitfalls/                ← 踩坑库（@scope 自动检索）
    ├── norms/                   ← 项目规范（优先级最高）
    ├── decisions/               ← 架构决策
    └── protocols/               ← /feat /fix /ref /chore + +core +data +ui
```
