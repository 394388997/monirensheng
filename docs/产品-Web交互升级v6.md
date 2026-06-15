# Web 交互升级 v6 — 产品与技术方案

> 分支：`/ref+ui @fe-global` | 日期：2026-06-09 | 关联：[[产品原型]] [[产品-游戏主循环]] [[产品-角色创建]]

## 产品变更摘要

本次升级覆盖 Web 端全部 7 页面 + 10 组件，聚焦四个维度：**好看、会用、准确、便利**。

| 维度 | 用户感知 | 对应 Phase |
|------|---------|-----------|
| 好看 | Splash 星空动画、雷达图高清化、暴击白光闪屏 | E |
| 会用 | 首次引导 4 步 overlay、意图卡 hover 解释、家庭计时器含义说明 | C |
| 准确 | 事件卡显示后果预览（50%投入成功率 + delta）、内联表单校验 | B |
| 便利 | 结算倒计时可暂停/跳过、设置改用 Modal、桌面宽屏适配 | B + E |

### 用户可见改动清单

1. **Splash 启动页** — 星空粒子背景 + 标题逐行入场动画 + 渐变发光进度条
2. **Home 首页** — 键盘 Tab 可遍历全部菜单项
3. **Init 创建角色** — 名称为空时不再弹浏览器 `alert()`，改为输入框下方红色提示；雷达图 Retina 高清 + 光晕
4. **Gaokao 高考** — 无功能变更（仅底层 CSS Token 升级）
5. **Game 主循环** —
   - **意图卡** hover 显示 tooltip 说明每种意图的含义
   - **事件卡** 新增后果预览区（基于 50% 投入度的预估成功率 + 成功/失败 delta）
   - **结算倒计时** 可见 3→2→1 秒递减，可暂停/跳过
   - **家庭计时器** 圆点字符 → 进度条 + "长期不选避风港将触发家庭危机" 说明
   - **设置** 不再弹浏览器 `confirm()` → 应用内 Modal
   - **完美暴击** 触发全屏白色闪光瞬间
   - **键盘可访问** Tab 遍历全部交互元素，Enter/Space 触发
6. **Replay 回忆** — 过往事件 `opacity` 提升（0.7→0.85），提升可读性
7. **Ending 结局** — 无功能变更
8. **首次进入 /init 或 /game** — 弹出 4 步引导 overlay（可跳过，永久记忆）

---

## 技术方案

### 架构决策

| 决策 | 选择 | 理由 |
|------|------|------|
| 设计 Token 策略 | CSS 自定义属性（`:root` 变量） | 零依赖，浏览器原生，与现有纯 CSS 体系一致 |
| 对比度修复 | `--text-muted: #606078→#808098` | 在 `#16213e` 背景上 ~5.3:1，满足 WCAG AA |
| 键盘可访问性 | `<div onClick>` → `role="button" tabIndex={0} onKeyDown` | 最小改动，不改组件结构 |
| 引导系统 | 4 步 overlay + `localStorage` 标记 | 不用第三方 tour 库，不阻塞可跳过 |
| 事件卡预览 | 内部 `useEffect` 调 `stepForesee(effort=0.5, showLoading:false)` | 静默获取，API 失败只隐藏预览不影响功能 |
| 结算倒计时 | `setInterval` + `useRef(autoPausedRef)` | 解决闭包陈旧问题，ref 在 interval 内读最新暂停状态 |
| Game 页拆分 | 5 个子视图组件（无单独 hook） | 避免大型接口定义，状态逻辑保留在 Game.tsx，渲染抽离 |
| 减弱动画 | 全局 `@media (prefers-reduced-motion: reduce)` 一条规则覆盖 | `animation-duration:0.01ms !important` 禁用全部动画 |
| 响应式 | 纯 CSS 媒体查询 | 不改组件结构，`.page` 容器自适应 max-width |

### 文件变更索引

```
web/src/
├── index.css                           ← Token 体系 + 对比度 + 焦点 + 减弱动画 + 响应式 + flash keyframe
├── App.tsx                             ← 挂载 <TutorialManager>
├── components/
│   ├── Tutorial/  (新建)               ← 首次引导 overlay + 步骤圆点
│   ├── Tooltip/   (新建)               ← 轻量 hover tooltip（备用，当前用 title 属性）
│   ├── EventCard/                       ← 后果预览（stepForesee 静默调用 + delta 展示）
│   ├── Modal/                          ← aria-dialog + Escape 关闭
│   ├── Toast/                          ← aria-live + Escape 关闭
│   ├── StatPanel/                      ← 属性 tile 键盘事件 + 图标 aria-hidden
│   ├── NarrationBubble/                ← 情绪图标 aria-label
│   ├── PropertyActionModal/            ← 键盘事件 + aria-dialog
│   ├── CareerPanel/                    ← （仅 CSS: #606078→var(--text-muted)）
│   ├── ForeseeModal/                   ← （仅 CSS: #606078→var(--text-muted)）
│   └── ...
├── pages/
│   ├── Splash/                         ← 星空背景 + staggered 入场 + 键盘事件 + aria
│   ├── Home/                           ← 全部菜单项键盘事件 + 图标 aria-hidden
│   ├── Init/                           ← alert→内联错误 + 雷达 DPR+glow + 键盘
│   ├── Gaokao/                         ← 内联 #606078→var(--text-muted)
│   ├── Game/
│   │   ├── Game.tsx                    ← 状态逻辑集中，渲染路由到子视图
│   │   ├── GameIntentView.tsx  (新建)  ← 意图卡网格 + title tooltip
│   │   ├── GameSelectView.tsx  (新建)  ← 事件候选列表
│   │   ├── GameSettlementView.tsx(新建) ← 结算动画 + 倒计时 + crit flash
│   │   ├── GameRedlineView.tsx  (新建)  ← 红线危机
│   │   └── GameOverView.tsx    (新建)  ← 游戏结束
│   ├── Replay/                         ← opacity:0.7→0.85 + CSS token
│   └── Ending/                         ← （无功能变更）
└── api/index.ts                        ← （无变更）
```

### 新增/变更的 CSS Token

```css
:root {
  /* 新增 Token 体系 */
  --text-xs…--text-3xl       /* 7 级字号 */
  --space-1…--space-10       /* 8 级间距 (4px base) */
  --z-base…--z-toast         /* 7 级 z-index */
  --elevation-1…-3           /* 3 级阴影 */
  --duration-fast…-slow      /* 3 级动画时长 */
  --ease-out                  /* 标准缓动曲线 */

  /* 修复的 Token */
  --text-muted: #808098;     /* 原 #606078，对比度 ~3:1→~5.3:1 */
}
```

### 新增 Keyframe

```css
@keyframes flash { 0%{opacity:0} 30%{opacity:.15} 100%{opacity:0} }  /* 暴击闪屏 */
@keyframes starPulse { 0%{opacity:.6} 100%{opacity:1} }               /* Splash 星空呼吸 */
@keyframes logoIn { from{opacity:0;translateY(20px)} to{opacity:1;translateY(0)} } /* Splash 入场 */
```

---

## 验收 Checklist

- [ ] `npm run build`（Vite）通过
- [ ] Splash 页 — 星空动画可见，元素依次入场
- [ ] Init 页 — 名称 <2 字提交 → 输入框下方红色提示（非 alert）
- [ ] Init 页 — 雷达图在 Retina 屏幕上清晰无锯齿
- [ ] Game 页 — 首次进入弹出引导 overlay，4 步走完后不再出现
- [ ] Game 页 — 意图卡 hover 显示 tooltip 说明
- [ ] Game 页 — 事件卡显示后果预览（成功率 + delta）
- [ ] Game 页 — 结算倒计时数字递减，暂停/跳过按钮有效
- [ ] Game 页 — 家庭计时器显示为进度条 + 文字说明
- [ ] Game 页 — 设置按钮 → Modal 弹窗（非浏览器 confirm）
- [ ] Game 页 — 完美暴击触发白色闪屏
- [ ] Replay — 过往事件可读性改善
- [ ] 全页面 — Tab 键可遍历交互元素，Enter/Space 触发
- [ ] 全页面 — `prefers-reduced-motion: reduce` 下所有动画静止
- [ ] 全页面 — Axe DevTools 扫描无对比度/aria 违规
- [ ] 桌面宽屏 — 768px/1200px breakpoint 下布局正常

---

## 跨端同步备忘

> 协议：`domain-ui.md` — Web + Miniapp 必须同步更新

| 改动 | Web 已做 | 小程序待做 |
|------|---------|-----------|
| 家庭计时器说明文字 | ✅ | 同步文案到 `miniapp/pages/game/game.wxml` |
| 意图卡 tooltip 文本 | ✅ title 属性 | 小程序无 hover，考虑用 `wx:if` + `bindtap` |
| 事件卡后果预览 | ✅ stepForesee 调用 | 小程序需在 `utils/api.js` 确认 `stepForesee` 可用 |
| 设置改用 Modal | ✅ | 小程序已用 `wx.showModal`（无需改） |
| 引导 overlay | ✅ Tutorial 组件 | 小程序需单独实现引导页或首屏提示 |
| 结算倒计时 | ✅ 可暂停/跳过 | 小程序同步 UX 逻辑 |

### 小程序无需同步的部分

- CSS Token 体系（WXSS 独立）
- 键盘事件（小程序无键盘）
- 响应式断点（小程序固定视口）
- prefers-reduced-motion（小程序不支持）
- 雷达图 Retina（Canvas 由微信引擎处理）

---

## 后续建议

1. **E3 Replay 时间线** — 从平列表升级为年龄纵轴 + 事件圆点 + 成功率头
2. **E4 分享卡** — HTML 卡片预览 + `navigator.share` / clipboard
3. **E5 属性演化图** — Ending 页 SVG 折线图（取 `getEventLog` 数据）
4. **小程序同步** — 按上表逐项对齐
5. **设计 Token 推广** — CSS 文件中仍大量使用硬编码值（`#a0a0b0`、`#2a2a4a` 等），可逐步迁移到 Token
