# 演进日志

## 2026-05-28 — v5.0.0（当前版本）
- 重新定位为"胶水协议"：Claude Code → 高级工程师
- 新增行为准则：需求澄清、方案建议、影响预警
- 新增记忆萃取：每次会话自动写入 MEMORY.md
- 新增 skill 自动生成：同类模式 ≥5 次提案创建专属 skill
- 移除 templates/（格式统一在 doc-record.md）
- token 优化：norms 优先级最高，减少重复分析

## 2026-06-01 — v5.1.0
- 新增 pitfall：WXML 不支持链式三元和方法调用

## 2026-06-09 — v6.0.0
- **重构 CLAUDE.md**：从纯行为协议变为"项目导航 + 行为协议"
- **新增 .claudeignore**：排除 node_modules/、__pycache__/、图片、DB 等无效文件
- **优化 settings.json**：移除安全风险通配符，添加项目专用命令
- **填充知识库**：MEMORY.md、decisions/architecture-v4.md、norms/CHANGELOG.md

## 2026-06-09 — v6.1.0
- **路由引擎升级**：意图路由引擎 → 三维制导路由引擎。语法：`/<action>[+<domain>]@<scope>`
- **新增 @scope 映射表**：10 个 scope 精确映射到代码目录 + L2 知识 + pitfalls 检索词
- **新增别名系统**：`@gk`→`@gaokao` / `@evt`→`@events` / `@job`→`@career` / `@tag`→`@tags` / `@eng`→`@engine` / `@fe`→`@web` / `@mp`|`@wx`→`@miniapp` / `@api`→`@router`
- **新增 L2 去重机制**：多 scope 指向同一 L2 只加载一次
- **新增 @scope 自动 pitfalls 检索**：限定 scope 时按映射表检索词 Grep pitfalls/，命中必读
- **执行流升级为 5 步**：解析指令 → 声明 → 加载 Scope（定位+L2+pitfalls） → 加载协议 → 精准打击
- **协议文件增加斜杠命令映射**：action-create→`/feat` / action-fix→`/fix` / action-refactor→`/ref` / action-chore→`/chore` / domain-engine→`+core` / domain-data→`+data` / domain-ui→`+ui`

## 2026-06-09 — v6.2.0
- **Web 交互全面升级**： `/ref+ui @fe-global` 5 Phase 渐进交付
- Phase A 设计基座：扩展 40+ CSS Token（字号/间距/z-index/阴影/动画时长），修复 `--text-muted` 对比度 `#606078→#808098`（~3:1→~5.3:1），全局 `:focus-visible` + 键盘事件（11 组件），`prefers-reduced-motion` 全局开关，emoji aria-label
- Phase B 核心 UX：`alert()`→内联校验（Init），`confirm()`→Modal（Game），EventCard 后果预览（`stepForesee` 静默调用 + delta 展示），结算倒计时可视化（可暂停/跳过），家庭计时器进度条化+说明
- Phase C 引导系统：4 步首次引导 overlay（`localStorage` 记忆），意图卡 hover tooltip（5 种意图各有说明）
- Phase D Game 页拆分：Game.tsx 664 行 → 5 子视图组件（`GameIntentView`/`GameSelectView`/`GameSettlementView`/`GameRedlineView`/`GameOverView`），状态逻辑保留在 Game.tsx
- Phase E 视觉打磨：Canvas 雷达图 Retina 缩放+glow，Splash 星空背景+staggered 入场，完美暴击白色 flash，桌面响应式 768px/1200px 双断点
- 新增文件：`Tutorial/*` `Tooltip/*` `GameIntentView` `GameSelectView` `GameSettlementView` `GameRedlineView` `GameOverView`
- 沉淀文档：`docs/产品-Web交互升级v6.md`（含验收 checklist + 跨端同步备忘 + 后续建议）

## 2026-06-09 — v6.1.1
- **全量 CLAUDE.md 精炼**：9 个文件 1188→957 行 (-19.4%)，按机器读取优化
- 砍修辞、留规则、表优先、路径化：砍 ASCII 流程图 / emoji / footer 链接 / 冗余描述
- 精炼原则：Claude Code 机器读取 — 保留触发器、文件路径、表数据、规则关键词；砍掉隐喻、解释性文本、人类审美内容

<details>
<summary>已废弃版本（折叠）</summary>

### v4.0.0（已废弃）
- 修复触发时机、陷阱判断客观化、自检清单

### v3.0.0（已废弃）
- session-log 演进引擎（触发时机未定义）

### v2.0.0（已废弃）
- 精简：移除 atom/YAML/registry

### v1.0.0（已废弃）
- 过度设计：5 Skill + 8 Atom
</details>
