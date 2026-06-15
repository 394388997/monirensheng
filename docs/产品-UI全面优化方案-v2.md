# 产品 UI 全面优化方案 v2 — 双轨感官架构

> 分支：`/ref+ui @fe-all` | 日期：2026-06-10
>
> 关联：[[产品-UI全面优化方案]] (v1 原始版) · [[产品-Web交互升级v6]] · [[产品原型]] · [[产品-游戏主循环]]
>
> **v2 核心升级**：将 "静态 UI 修补" 升级为 "双轨感官架构"——固定基建（方案 A）保下限，插拔主题（方案 B）提上限。两轨互补，互不阻塞。

---

## 零、设计理论基础

在展开具体方案前，先明确驱动所有设计决策的经典理论，确保每个改动都有据可依。

### 0.1 指导理论

| 理论 | 核心主张 | 在本方案的应用 |
|------|---------|-------------|
| **菲茨定律** (Fitts's Law) | 目标越大越近，点击越快 | CTA 按钮加大 + sticky 置顶，缩短光标移动距离 |
| **希克定律** (Hick's Law) | 选项越多，决策越慢 | 预填默认值、推荐标签、智能排序，减少用户选择负担 |
| **雅各布定律** (Jakob's Law) | 用户习惯迁移自其他产品 | 弹窗动画、Toast、骨架屏遵循 OS 原生规范 |
| **多尔蒂阈值** (Doherty Threshold) | 系统响应 < 400ms 保持心流 | 操作反馈必须即时（<100ms 动画启动） |
| **特斯勒定律** (Tesler's Law) | 复杂度守恒 | 把复杂性交给系统（预填、推荐），不让用户承担 |
| **峰终定律** (Peak-End Rule) | 记忆由峰值时刻 + 终值决定 | 暴击、红线、结局是感官重点投入的高光时刻 |
| **冯·雷斯托夫效应** (Von Restorff) | 与众不同的被记住 | 红线危机用红光呼吸 + 褪色，与其他 UI 状态拉开差异 |
| **米勒定律** (Miller's Law) | 人类工作记忆 ≈ 7±2 项 | Game 页信息密度过高 → 步骤标签 + 折叠非关键区 |
| **渐进呈现** (Progressive Disclosure) | 先展示核心，按需展开 | 专业大类卡片折叠详情、EventCard 预览渐进获取 |
| **反馈闭环** (Feedback Loop) | 每个操作必有可感知的结果 | 方案 A 的通用动画/音效保证零"死寂"操作 |

### 0.2 改动原则（继承 v1）

| # | 原则 | 说明 |
|---|------|------|
| 1 | **空状态必有引导** | 任何空白/无数据状态 → 必须显示原因 + 下一步操作按钮 |
| 2 | **可选必有默认** | 下拉框/滑块/单选 → 必须有预选值或推荐值 |
| 3 | **可点必有提示** | 任何可交互元素 → hover/焦点样式 + tooltip + 按压反馈 |
| 4 | **CTA 置顶或居中** | 用户操作按钮不放底部角落，向上提升 |
| 5 | **操作后必有反馈** | 每次点击 → toast / 动画 / 状态变化，不能静默（< 100ms） |

---

## 一、双轨架构总览

```
┌─────────────────────────────────────────────────────┐
│                    业务层（不改动）                    │
│  Game.tsx · Init.tsx · Gaokao.tsx · 全部 15 组件      │
│                                                     │
│  组件只负责：渲染静态 UI + 触发状态变化                  │
│  不需要关心：动画怎么播 / 语音怎么读 / 粒子长什么样       │
└──────────┬──────────────────────────┬───────────────┘
           │ 文本挂载 / Store 状态变化  │
           ▼                          ▼
┌──────────────────────┐  ┌──────────────────────────┐
│  方案 A：固定感官基建   │  │  方案 B：插拔式动态主题      │
│  （兜底线 · 保下限）    │  │  （拔高线 · 提上限）        │
│                      │  │                          │
│  全局通用，不区分职业    │  │  基于职业/属性/状态注入       │
│  只认组件状态和操作行为  │  │  被动感知文本 + 语义匹配      │
│                      │  │                          │
│  ┌─ 物理微交互 ─────┐  │  │  ┌─ 主题粒子/视觉扭曲 ──┐  │
│  │ scale(0.96) 按压 │  │  │  │ 黑客→代码流         │  │
│  │ 上浮+阴影 hover  │  │  │  │ 富豪→金币雨         │  │
│  │ 弹性入场 Modal   │  │  │  │ 红线→红光呼吸       │  │
│  │ 数字绿升红降     │  │  │  └──────────────────┘  │
│  └────────────────┘  │  │  ┌─ 职业声线变体 ──────┐  │
│  ┌─ 通用 UI 音效 ───┐  │  │  │ 富豪→低沉缓慢       │  │
│  │ Tick 点击        │  │  │  │ 黑客→高亢极快       │  │
│  │ Whoosh 弹窗      │  │  │  │ 危机→压抑颤抖       │  │
│  │ Ding 成功        │  │  │  └──────────────────┘  │
│  │ Thud 错误        │  │  │  ┌─ 专属前置音效 ────┐  │
│  └──────────────────┘  │  │  │ 键盘声/金币声/盖章  │  │
│  ┌─ 基础 TTS ──────┐   │  │  └──────────────────┘  │
│  │ Toast 朗读       │  │  │                          │
│  │ Modal 标题朗读   │  │  │  执行顺序：先 A 后 B       │
│  │ 标准声线         │  │  │  B 可拦截并覆盖 A          │
│  └─────────────────┘  │  │                          │
└──────────────────────┘  └──────────────────────────┘
           │                          │
           └──────────┬───────────────┘
                      ▼
           ┌──────────────────┐
           │  SensoryProvider  │  ← 挂在 App.tsx 根部
           │  感知层 + 调度层    │
           └──────────────────┘
```

**两轨关系**：
- **方案 A（土壤）**：没有它，界面卡顿、生硬、无反馈。确保产品永远符合 UI 交互底线。
- **方案 B（花朵）**：没有它，游戏只是干瘪的数值模拟器。在暴击、红线、结算等核心节点注入职业灵魂。
- **并行不悖**：实施时先铺 A（所有按钮/弹窗/空状态的基础微动效和基础 TTS），再雕琢 B（高光时刻注入职业声线和特效）。

---

## 二、方案 A — 固定感官基建（全组件通用）

> 定位：全局通用的交互法则。不区分职业、不区分属性，只认组件状态和操作行为。

### 2.1 物理微交互规范

基于菲茨定律和反馈即时性，所有通用组件必须具备统一的物理动感。

#### A1. 按压反馈（Active）

**所有可点击元素**（按钮、卡片、tile、列表项）：

```css
/* 统一使用 scale 下沉，禁止用 opacity 或颜色变化替代 */
.interactive:active {
  transform: scale(0.96);
  transition: transform 0.08s ease-out;
}
.interactive {
  transition: transform 0.12s ease-out; /* 松手弹回 */
}
```

| 元素 | 按压 scale | 弹回 duration |
|------|-----------|---------------|
| 主按钮 (.btn-primary) | 0.95 | 150ms |
| 次级按钮 (.btn-ghost) | 0.97 | 120ms |
| 卡片 (EventCard, 意图卡) | 0.97 | 150ms |
| 小图标按钮 (关闭 ✕) | 0.90 | 100ms |

#### A2. 悬浮反馈（Hover）

**所有可交互元素**：

```css
.interactive:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
  cursor: pointer;
  transition: transform 0.15s ease-out, box-shadow 0.15s ease-out;
}
```

**适用范围**：按钮、卡片、StatPanel tiles、IdentityPool modules、EventCard、意图选择卡、专业大类卡、省份卡。

#### A3. 入场/退场动画

| 场景 | 入场 | 退场 | 缓动函数 |
|------|------|------|---------|
| **Modal / 弹窗** | `scale(0.9)` + `opacity(0)` → `scale(1)` + `opacity(1)` | 反向 | `cubic-bezier(0.34,1.56,0.64,1)` 弹性 |
| **页面切换** | `translateY(20px)` + `opacity(0)` → 原位 | — | `cubic-bezier(0.4,0,0.2,1)` 标准 |
| **Toast** | `translateY(-10px)` + `opacity(0)` → 原位 | `opacity(1→0)` 200ms | 标准缓出 |
| **列表项新增** | `translateX(-10px)` + `opacity(0)` → 原位，逐条 stagger 50ms | — | 标准缓出 |
| **Tooltip** | `opacity(0→1)` 100ms | `opacity(1→0)` 100ms | 线性 |

#### A4. 数据变化动画

```css
.number-change {
  transition: all 0.3s ease-out;
}
.number-change.positive { color: #22c55e; }  /* 绿升 → 300ms 后褪回 */
.number-change.negative { color: #ef4444; }  /* 红降 → 300ms 后褪回 */
```

**适用场景**：属性面板数字、delta 结算值、RingChart 数值、CareerPanel 职业分进度条。

### 2.2 通用 UI 音效（极简克制）

> 所有音效文件 < 0.3 秒，共 6 个文件。使用原生 `Audio` API，零依赖。

| ID | 触发条件 | 音效 | 描述 |
|----|---------|------|------|
| `click` | 任何按钮/卡片点击 | 极轻微 Tick | 确认操作已触发，80ms |
| `modal_open` | Modal 弹窗打开 | 柔和 Whoosh | 空间层次切换提示，150ms |
| `modal_close` | Modal 弹窗关闭 | 反向 Whoosh | 回归原位，120ms |
| `success` | Toast type='success' / 结算成功 | 清脆 Ding | 正向确认，200ms |
| `error` | Toast type='error' / 阻断提示 | 低沉 Thud | 需要关注，180ms |
| `warning` | 家庭计时器警告条出现 | 轻微 Bip | 注意但不打断，100ms |

**音效文件**：`web/src/sensory/assets/sounds/click.mp3` 等 6 个文件。

### 2.3 基础 TTS 朗读（无差别播报）

底座监听全局 Toast 和重要 Modal 标题，使用浏览器默认 TTS 标准声线朗读。

| 触发源 | 朗读内容 | 优先级 | 目的 |
|--------|---------|--------|------|
| Toast 弹出 | Toast message 文本 | P1 | 辅助视障 + 确认操作 |
| 确认 Modal 标题 | Modal title 文本 | P1 | 辅助确认（如 "确认删除？"） |
| 错误阻断 | 错误提示文本 | P0 | 必须引起注意 |
| 空状态提示 | 空状态说明文本 | P2 | 可丢弃，信息性播报 |

**参数**：使用浏览器默认声线，不调整 pitch/rate。全局开关 `voice_enabled`。

---

## 三、方案 B — 插拔式动态主题（职业/属性驱动）

> 定位：基于游戏核心机制（职业、属性、红线状态）注入的情感化沉浸层。通过被动感知文本/状态，让固定的 UI 焕发不同的生命力。

### 3.1 职业主题视觉包

底座根据当前角色职业/属性，将动画中的粒子和颜色替换为对应主题资源。

| 主题 | 触发条件 | 粒子贴图 | 主色 | 辅助色 |
|------|---------|---------|------|--------|
| 默认 | fallback | 彩色碎片 | `#FFD700` | `#FF6B6B` |
| 黑客 | 职业含 程序员/科研/工程师 | 绿色代码字符 | `#00FF41` | `#0D0D0D` |
| 富豪 | 职业含 企业家/投资人，或 W ≥ 80 | 金币/金砖 | `#FFD700` | `#8B0000` |
| 政客 | 职业含 公务员/律师/官员，或 S ≥ 80 | 红色印章/小旗 | `#CC0000` | `#FFD700` |
| 艺人 | 职业含 演员/歌手/主播，或 E ≥ 80 | 星星/闪光 | `#FF69B4` | `#FFD700` |
| 学者 | 职业含 教授/研究员/医生，或 IQ ≥ 80 | 书本/公式符号 | `#4169E1` | `#FFFFFF` |
| 工人 | 职业含 工人/农民/服务员 | 齿轮/工具 | `#8B4513` | `#D2691E` |

**粒子贴图**：`web/src/sensory/assets/particles/` 下 7 个 PNG 文件，每个 < 1KB。

### 3.2 职业声线变体

底座读取 `gameState.s_vector` 最高属性或当前职业，动态调整 Web Speech API 的 `pitch` 和 `rate`。

| 主题 | pitch | rate | 描述 |
|------|-------|------|------|
| 富豪 | 0.8 | 0.85 | 低沉、缓慢、从容 |
| 黑客/学者 | 1.2 | 1.3 | 高亢、语速极快、思维敏捷 |
| 政客 | 0.95 | 1.0 | 中性、稳重、字正腔圆 |
| 艺人 | 1.15 | 1.1 | 热情、多变的语调起伏 |
| 工人 | 0.9 | 0.95 | 朴实、厚重 |
| 学生 | 1.0 | 1.0 | 标准青年声 |
| 红线危机 | 0.7 | 0.7 | 强制压低、压抑颤抖 |
| 终末（GameOver） | 0.6 | 0.6 | 虚弱、沙哑 |

### 3.3 专属前置音效

在 TTS 朗读前，底座自动插入极短的职业标志性声音（< 0.5 秒，共 6 个文件）。

| 主题 | 音效 | 描述 |
|------|------|------|
| 黑客 | 快速键盘敲击咔哒声 | 120ms |
| 富豪 | 清脆收银机叮-钱币掉落声 | 150ms |
| 政客 | 盖公章的砰声 | 100ms |
| 艺人 | 闪光灯快门声 | 100ms |
| 工人 | 工具锤击声 | 120ms |
| 通用·危机 | 低沉鼓点 | 200ms |
| 通用·终末 | 悠远钟声 | 250ms |

### 3.4 关键词→动画映射表（Sensory Map 核心）

底座通过这份配置表将业务层的静态文本与动态感官连接起来。**业务组件不需要引用这份表**——底座自动监听 DOM 文本节点挂载并匹配。

```typescript
// web/src/sensory/sensoryMap.ts（核心配置，后续实现时细化）

const SENSORY_MAP = {

  // ══════ 暴击 ══════
  crit_perfect: {
    triggers: [{ textContains: '完美暴击' }],
    priority: 0,
    voice: { source: 'matched-text', theme: 'career', prefix: 'career' },
    animation: [
      { type: 'screen_shake',    intensity: 4, duration: 600 },
      { type: 'flash_white',     duration: 300 },
      { type: 'slowmo',          duration: 800, scale: 0.5 },
      { type: 'particle_burst',  intensity: 5, duration: 2000, themed: true },
    ],
  },
  crit_normal: {
    triggers: [{ textContains: '暴击' }],  // 不含"完美"
    priority: 0,
    voice: { source: 'matched-text', theme: 'career', prefix: 'career' },
    animation: [
      { type: 'screen_shake',    intensity: 2, duration: 400 },
      { type: 'particle_burst',  intensity: 3, duration: 1200, themed: true },
    ],
  },

  // ══════ 红线危机 ══════
  redline_activate: {
    triggers: [{ componentMount: 'GameRedlineView' }],
    priority: 0,
    voice: { source: 'matched-text', theme: 'crisis' },
    animation: [
      { type: 'screen_red_pulse', intensity: 3, duration: 0 },   // 持续直到卸载
      { type: 'screen_desaturate', to: 0.6, duration: 500 },
    ],
    ambience: { bgm: 'heartbeat' },
  },

  // ══════ 游戏结束 ══════
  gameover: {
    triggers: [{ componentMount: 'GameOverView' }],
    priority: 0,
    voice: { source: 'matched-text', theme: 'death' },
    animation: [
      { type: 'edge_crack',       intensity: 2, duration: 3000 },
      { type: 'screen_desaturate', to: 0, duration: 2500 },
    ],
    ambience: { bgm: 'bell_toll' },
  },

  // ══════ 高考 ══════
  gaokao_success: {
    triggers: [{ textContains: '录取' }, { textContains: '考上' }],
    priority: 0,
    voice: { source: 'matched-text', theme: 'career', prefix: 'cheer' },
    animation: [
      { type: 'confetti',         intensity: 4, duration: 3000, themed: true },
      { type: 'golden_pillar',    intensity: 2, duration: 1200 },
    ],
  },
  gaokao_fail: {
    triggers: [{ textContains: '未达线' }, { textContains: '失利' }],
    priority: 0,
    voice: { source: 'matched-text', theme: 'default' },
    animation: [
      { type: 'particle_rain', intensity: 2, duration: 2000, color: '#888' },
      { type: 'screen_desaturate', to: 0.5, duration: 800 },
    ],
  },

  // ══════ 结算成功/失败 ══════
  settlement_success: {
    triggers: [{ textContains: '✅ 成功' }],
    priority: 1,
    voice: { source: 'fixed', fixedText: '成功', theme: 'career' },
    animation: [
      { type: 'golden_pillar', intensity: 1, duration: 600 },
    ],
  },
  settlement_fail: {
    triggers: [{ textContains: '❌ 失败' }],
    priority: 1,
    voice: { source: 'fixed', fixedText: '失败', theme: 'default' },
    animation: [
      { type: 'screen_shake', intensity: 1, duration: 300 },
    ],
  },

  // ══════ 数字变化 ══════
  number_change: {
    triggers: [{ textMatches: /[+-]\d+\.?\d*/ }],  // +3.5 / -2.0
    priority: 2,
    voice: { source: 'none' },   // 只用音效，不朗读
    animation: [
      { type: 'number_pulse', intensity: 1, duration: 400 },
    ],
  },

  // ══════ 旁白朗读 ══════
  narration: {
    triggers: [{ componentMount: 'NarrationBubble' }],
    priority: 1,
    voice: { source: 'matched-text', theme: 'narrator' },  // 根据旁白角色选声线
    animation: [],  // 无动画，不打断阅读
  },

  // ══════ 毕业 ══════
  graduation: {
    triggers: [{ componentMount: 'GraduationModal' }],
    priority: 0,
    voice: { source: 'fixed', fixedText: '恭喜毕业！', theme: 'career', prefix: 'cheer' },
    animation: [
      { type: 'confetti', intensity: 3, duration: 2500, themed: true },
    ],
  },

  // ══════ 晋升 ══════
  promotion: {
    triggers: [{ storePath: 'careerLevel' }],  // Zustand store 变化
    priority: 0,
    voice: { source: 'store-path', path: 'careerLevel.label', theme: 'career', prefix: 'career' },
    animation: [
      { type: 'golden_pillar',  intensity: 2, duration: 1200 },
      { type: 'particle_burst', intensity: 3, duration: 1500, themed: true },
    ],
  },

  // ══════ 结局锁屏通知 ══════
  ending_notification: {
    triggers: [{ componentMount: 'EndingNotification' }],
    priority: 1,
    voice: { source: 'matched-text', theme: 'narrator' },
    animation: [
      { type: 'fade_in_stagger', intensity: 1, duration: 500 },
    ],
  },

  // ══════ 滑块交互 ══════
  slider_tick: {
    triggers: [{ sliderInput: '*' }],
    priority: 2,
    voice: { source: 'none' },
    // 无附加动画——数字脉冲由方案 A 的 CSS transition 处理
  },
}
```

---

## 四、页面改动详情（融合 A+B 标注）

> 每个改动项标注所属方案轨：
> - 🅰️ = 方案 A（固定基建）
> - 🅱️ = 方案 B（插拔主题）
> - 🅰️🅱️ = 两轨都涉及

---

### 4.1 Splash 启动页

| # | 轨 | 项 | 内容 | 优先级 |
|---|-----|----|------|--------|
| S1 | — | 无改动 | 当前体验已足够，星空动画 + 倒计时保持现状 | — |

---

### 4.2 Home 首页

**现状**：3 张卡片（新游戏、继续游戏、存档列表），"关于"在底部小字。首次访问无欢迎引导，无存档时页面空旷。

| # | 轨 | 项 | 内容 | 优先级 |
|---|-----|----|------|--------|
| H1 | 🅰️ | **新用户欢迎横幅** | 首次访问（localStorage 无标记）时，卡片上方显示渐变横幅："🎮 从18岁高考开始，每个选择决定你的一生"。箭头指向"开始新游戏"。点任意处关闭，记录已读 | P0 |
| H2 | 🅰️ | **"关于"位置提升** | 从底部小字 → 右上角 ℹ️ icon 按钮。hover 上浮 + tooltip "游戏说明"，点击打开 About Modal（方案 A 弹性入场 + Whoosh 音效） | P0 |
| H3 | 🅰️ | **无存档占位引导** | "继续游戏"卡片位置显示半透明卡片："📭 还没有存档记录" + "开始你的第一次人生 →" 可点击跳转 `/init` | P0 |
| H4 | 🅰️ | **骨架屏增加文案** | 加载中显示 "正在检查存档..." 替代空白 | P1 |
| H5 | 🅰️ | **存档列表增加删除** | 每条存档右侧 🗑️ 按钮，点击弹出确认 Modal（A 弹性入场 + "确认删除？" TTS 朗读 + 按压反馈），需后端 DELETE API | P2 |
| H6 | 🅰️ | **卡片按压/悬浮统一** | 所有卡片统一方案 A 的 `scale(0.97)` 按压 + `translateY(-2px)` 悬浮 + `click` Tick 音效 | P0 |

---

### 4.3 Init 创建角色页

**现状**：名字输入（有随机预填）+ 6 维滑块 + 雷达图 + 预设按钮 + "开始人生"。属性含义无解释，背景与滑块脱节，无返回入口。

| # | 轨 | 项 | 内容 | 优先级 |
|---|-----|----|------|--------|
| I1 | 🅰️ | **属性 tooltip** | 每个滑块标签旁加 `?` icon，hover/点击弹出 Tooltip（方案 A 淡入），解释该属性影响什么。内容：W="影响住房、车辆、消费能力"; S="影响社交圈、人脉、家庭关系"; T="影响可投入的时间资源"; E="影响情感关系质量、心理韧性"; I="影响他人对你的认同度、职业声誉" | P0 |
| I2 | 🅰️ | **默认选中推荐预设** | 进入页面默认选中 "middle" 预设，雷达图和洞察文案有初始内容，不让用户面对全空状态（希克定律：减少决策负担） | P0 |
| I3 | 🅰️ | **手动微调联动背景提示** | 滑块总和偏离预设 ±15 以上时，背景信息卡下方黄色提示："⚠️ 当前分配与 middle 预设不匹配，点击预设按钮可自动匹配" | P1 |
| I4 | 🅰️ | **左上角返回链接** | "← 返回首页" 文字链接 | P1 |
| I5 | 🅰️ | **"开始人生"按钮置顶** | sticky 顶部固定栏 CTA（菲茨定律：缩短光标移动距离） | P0 |
| I6 | 🅱️ | **洞察文案变体** | 按最高属性生成：最高 W→"财富导向型"、最高 E→"情感丰富型"、最低 W→"白手起家型" 等。【🅱️ 附魔】TTS 用对应职业声线朗读洞察标签（如 "财富导向型" → 富豪声线） | P2 |
| I7 | 🅰️ | **名字校验提前** | 实时校验：<2 字红色提示抖动（方案 A shake），>8 字截断 + Thud 错误音效 | P1 |
| I8 | 🅰️ | **滑块交互反馈** | 拖动滑块时数字 `scale(1.1)` 瞬间脉冲（方案 A 数据变化动画），松手弹回。音频：【🅱️】音高随数值变大而变高的滴答声 | P1 |
| I9 | 🅰️ | **预设按钮按压反馈** | 点击预设按钮 → `scale(0.95)` 按压 + 雷达图 canvas 平滑过渡动画 | P1 |

---

### 4.4 Gaokao 高考页（3 步）

**现状**：步骤1 选省份+调 effort → 步骤2 锁定 effort+选专业大类 → 步骤3 结果。

| # | 轨 | 项 | 内容 | 优先级 |
|---|-----|----|------|--------|
| G1 | 🅰️ | **省份预选推荐** | 根据角色背景自动推荐：wealthy→北京/上海，rural→河南/山东。下拉框默认显示推荐省（希克定律：减少选项搜索） | P0 |
| G2 | 🅰️ | **省份卡片式展示** | 下拉框 → 小型卡片列表（每行 3 个）：省名 + 考生数 + 难度标签（🔥激烈 / 适中 / 🍃宽松）。选中高亮边框 + 方案 A 按压反馈 | P1 |
| G3 | 🅰️ | **专业大类详情** | 6 张卡片，hover/点击展开该大类对应职业列表 + 建议能力维度（渐进呈现）。方案 A 弹性展开动画 | P0 |
| G4 | 🅰️ | **effort 实时差值提示** | 滑块下方动态文字："当前 effort 0.5 预计 211 (580分)，调到 0.8 → 预计 985 (630分)" | P1 |
| G5 | 🅰️ | **失败页增加"重新创建角色"** | "🔄 重新创建角色" → `/init` | P0 |
| G6 | 🅰️ | **专业大类预选推荐** | 根据角色最高属性自动推荐：IQ→理工，S→政法，E→教育（特斯勒定律：系统承担复杂度） | P0 |
| G7 | 🅰️ | **步骤指示器** | 顶部固定步骤条："① 估分 → ② 确认提交 → ③ 结果"，当前步高亮，已完成步打勾（渐进呈现 + 菲茨定律醒目位置） | P0 |
| G8 | 🅱️ | **高考结果附魔** | 【🅱️ 感知 "录取"→彩带+光柱+职业TTS宣布】/【🅱️ 感知 "未达线"→灰色细雨+低沉TTS】 | P1 |

---

### 4.5 Game 主循环页（6 子视图）

这是最复杂的页面，按子视图拆分。Game 页面整体先列出跨子视图的改动。

#### 4.5.0 Game 页面整体

| # | 轨 | 项 | 内容 | 优先级 |
|---|-----|----|------|--------|
| GG1 | 🅰️ | **Dashboard 固定置顶** | RingChart + IdentityPool 区域 sticky 置顶，滚动时始终可见 | P1 |
| GG2 | 🅰️ | **当前步骤标签** | 顶部导航栏下方步骤标签："📍 选择意图" / "📍 选择事件" / "📍 预测调参" / "📍 结算"（米勒定律：让用户知道身处何阶段，不被 6 个子视图淹没） | P0 |
| GG3 | 🅰️ | **首次教学提示卡** | 首次进入 Game 时意图选择区上方显示可关闭提示卡："💡 先选择生活方向，游戏会为你生成相关事件" | P0 |
| GG4 | 🅰️ | **设置 Modal 标题修正** | "返回首页" → "游戏菜单"，增加 "继续游戏" + "保存并返回首页" + "取消"。方案 A 弹性入场 + Whoosh | P1 |

#### 4.5.1 GameIntentView — 选择生活意图

| # | 轨 | 项 | 内容 | 优先级 |
|---|-----|----|------|--------|
| V1 | 🅰️ | **Tooltip 替代 title** | 5 张意图卡片描述从原生 `title` → Tooltip 组件（方案 A 淡入），移动端长按可见 | P0 |
| V2 | 🅰️ | **"主线/副线"说明文字** | `opacity:0.5 fontSize:11` → 正常字重："📌 主线：决定人生大方向 · 🌿 副线：生活中的调剂" | P0 |
| V3 | 🅰️ | **上次选择标记** | 非首次循环时，上次选中的意图卡片角标显示 "上次选择" | P1 |
| V4 | 🅰️ | **不可选卡片灰显+tooltip** | 晋升积累对无职业角色 → 卡片变灰 + tooltip "需要先有职业"，点击时 Thud 错误音效 | P0 |
| V5 | 🅰️ | **卡片按压反馈** | 所有意图卡片统一方案 A `scale(0.97)` 按压 + `translateY(-2px)` 悬浮 + click Tick 音效 | P0 |

#### 4.5.2 GameSelectView — 选择事件

| # | 轨 | 项 | 内容 | 优先级 |
|---|-----|----|------|--------|
| S1 | 🅰️ | **空状态分类说明** | "暂无事件" → 区分原因："该意图所有事件你都已经历过" vs "此方向暂无更多事件" | P0 |
| S2 | 🅰️ | **排序切换** | 按钮组：按成功率 ↓ / 按风险 ↓ / 按耗时 ↓，默认"综合推荐"（希克定律：帮用户筛选） | P2 |
| S3 | 🅰️ | **预估值标签优化** | "预估值 (50%投入)" → "基于正常投入的预估（可在下一步调整）" + tooltip | P1 |

#### 4.5.3 GameSettlementView — 结算动画

| # | 轨 | 项 | 内容 | 优先级 |
|---|-----|----|------|--------|
| ST1 | 🅰️ | **默认手动继续** | 当前 3 秒自动倒计时 → 默认不自动，用户手动点击 "继续 →"。自动模式改为右上角开关 "⏱ 自动继续 (3s)" | P0 |
| ST2 | 🅰️ | **暂停/继续按钮加大** | `fontSize:12 padding:4px 10px` → `fontSize:14 padding:8px 16px`，与 "继续" 按钮同级（菲茨定律） | P0 |
| ST3 | 🅰️🅱️ | **暴击说明+附魔** | 静态文本："⚡ 完美暴击！属性变化 ×8 倍！"。【🅰️】方案 A 的 Ding 成功音效 + 数字绿冲动画。【🅱️】方案 B 根据职业注入粒子爆炸（黑客→代码流、富豪→金币）、震屏、闪白、职业TTS朗读、前置职业音效 | P0 |
| ST4 | 🅰️ | **微事件不自动消失** | 增加 "✕ 关闭" 按钮，手动关闭（方案 A 按压反馈） | P1 |

#### 4.5.4 GameRedlineView — 命运危机

| # | 轨 | 项 | 内容 | 优先级 |
|---|-----|----|------|--------|
| R1 | 🅰️ | **危机说明段落** | 事件卡上方增加："🚨 这是你人生中的关键时刻，无法回避。无论成败，都将深刻影响你的未来。" | P0 |
| R2 | 🅰️🅱️ | **按钮+附魔** | 文案 "💔 命运如此" → "⚡ 面对命运 →"。【🅱️】视图激活时底座自动：屏幕红光呼吸 + 饱和度降至 0.6 + 危机TTS声线朗读说明 + 低频心跳BGM | P1 |
| R3 | 🅰️ | **后果预告** | 按钮下方小字："成功可获得双倍收益，失败则损失加倍" | P2 |
| R4 | 🅱️ | **红线消退** | 结算完成后红光渐退、饱和度恢复，与 A 的 `transition` 叠加 | P2 |

#### 4.5.5 GameOverView — 人生结束

| # | 轨 | 项 | 内容 | 优先级 |
|---|-----|----|------|--------|
| O1 | 🅰️ | **增加"返回首页"按钮** | "查看结局" 下方 "🏠 返回首页" ghost 按钮 → `/` | P0 |
| O2 | 🅰️ | **一生统计预览** | 3 行摘要：活到 X 岁 · 经历 Y 个事件 · 最终职业 Z | P0 |
| O3 | 🅰️🅱️ | **结束原因人性化+附魔** | 非 "自然终老" 做文案映射（`"W==0"` → "财富耗尽，穷困潦倒"）。【🅱️】底座感知 GameOverView 挂载 → 终末TTS声线朗读死因 + 黑色裂纹从边缘向中心蔓延 + 画面褪色至黑白 + 钟声 | P1 |

---

### 4.6 Replay 人生回忆页

| # | 轨 | 项 | 内容 | 优先级 |
|---|-----|----|------|--------|
| RP1 | 🅰️ | **统一展开行为** | "更早" 条目也可展开（当前只有 "最近" 可展开），方案 A 弹性展开动画 | P0 |
| RP2 | 🅰️ | **空状态增加导航按钮** | "还没有人生记录" + "开始你的人生旅程吧 → [开始新游戏]"（可点击按钮，方案 A 按压反馈） | P0 |
| RP3 | 🅰️ | **返回按钮** | 顶部 "← 返回"，根据来源（Game/Ending）回到对应页面 | P1 |
| RP4 | 🅰️ | **统计摘要行** | "共 23 条记录 · 15 次成功 · 8 次失败 · 成功率 65%" | P2 |

---

### 4.7 Ending 结局页

| # | 轨 | 项 | 内容 | 优先级 |
|---|-----|----|------|--------|
| E1 | 🅰️ | **锁屏增加"全部跳过"** | 通知阶段右上角 "跳过 →" 按钮，直接进入完整结局 | P0 |
| E2 | 🅰️ | **加载态增加进度提示** | "AI 正在为你书写人生总结..." 下增加 "预计需要 10-15 秒" 或动画进度条 | P1 |
| E3 | 🅰️ | **通知已读/未读区分** | 已读通知 opacity 降低 + "已读" 标记 | P2 |
| E4 | 🅱️ | **结局通知朗读** | 【🅱️】每条通知根据旁白角色关系变换声线（妈妈→年长女声、好友→年轻声线） | P2 |

---

## 五、组件级别改动（融合 A+B 标注）

### 5a. StatPanel 属性面板

| # | 轨 | 项 | 内容 | 优先级 |
|---|-----|----|------|--------|
| SP1 | 🅰️ | **可点击 tile 加视觉提示** | 房产/车辆/家庭/父母 tile → hover 上浮 + 阴影 + 右侧 `→` 箭头 + tooltip "点击查看详情"（方案 A 悬浮反馈规范） | P0 |
| SP2 | 🅰️ | **折叠状态记忆** | 折叠/展开状态记入 localStorage | P2 |
| SP3 | 🅰️ | **数字变化动画** | 属性条数值变化时方案 A 的 `transition: all 0.3s` + 绿升红降颜色闪烁 | P1 |

### 5b. IdentityPool 身份池

| # | 轨 | 项 | 内容 | 优先级 |
|---|-----|----|------|--------|
| IP1 | 🅰️ | **翻转提示** | 每个 module 右上角小 `🔄` icon，tooltip "长按查看详情"（方案 A 淡入） | P0 |
| IP2 | 🅰️ | **点击反馈增强** | 点击 module → `scale(0.95→1.0)` 缩放动画 + click Tick 音效（方案 A 按压规范） | P1 |

### 5c. CareerPanel 职业面板

| # | 轨 | 项 | 内容 | 优先级 |
|---|-----|----|------|--------|
| CP1 | 🅰️ | **无职业占位卡** | 当前无职业返回 null → 半透明占位卡："📋 暂无职业 · 完成学业后将获得职业" | P0 |
| CP2 | 🅰️ | **学生按钮 tooltip** | 禁用状态的 tooltip 从原生 title → Tooltip 组件（方案 A 淡入） | P1 |
| CP3 | 🅱️ | **晋升附魔** | 【🅱️】Store 感知 careerLevel 升级 → 晋升动画：golden_pillar 光柱 + 职业主题粒子 + 职业TTS声线朗读新职级 + 职业专属前置音效 | P1 |

### 5d. EventCard 事件卡片

| # | 轨 | 项 | 内容 | 优先级 |
|---|-----|----|------|--------|
| EC1 | 🅰️ | **预览获取失败提示** | API 失败 → 卡片底部 "⚠️ 无法获取预览" 小字，卡片仍可点击 | P1 |
| EC2 | 🅰️ | **风险标签颜色说明** | 风险标签旁 `?` tooltip："低风险：成功率≥70% · 中风险：40-70% · 高风险：<40%" | P2 |
| EC3 | 🅰️ | **卡片按压反馈** | 统一方案 A `scale(0.97)` 按压 + `translateY(-2px)` 悬浮 + click Tick 音效 | P0 |

### 5e. ForeseeModal 预测弹窗

| # | 轨 | 项 | 内容 | 优先级 |
|---|-----|----|------|--------|
| FM1 | 🅰️ | **effort/time 含义说明** | 滑块上方说明行："💪 投入度越高，成功率越高，但消耗也越大" + "⏱ 时间越长，准备越充分，但年岁不等人" | P0 |
| FM2 | 🅰️🅱️ | **数值变化实时预览** | 拖动滑块时数字实时跳动（现有逻辑）。【🅰️】方案 A `number_pulse` 缩放脉冲 + 绿升红降。【🅱️】音高随值变化的滴答声 | P2 |
| FM3 | 🅰️ | **弹窗入场退场** | 方案 A 弹性入场（`scale(0.9)→scale(1)` + `opacity(0→1)`）+ Whoosh 音效 | P0 |

### 5f. GraduationModal 毕业弹窗

| # | 轨 | 项 | 内容 | 优先级 |
|---|-----|----|------|--------|
| GM1 | 🅰️ | **空职业列表提示** | `categoryCareers` 为空时显示 "该类别暂无可选职业，请选择其他类别或深造" | P0 |
| GM2 | 🅱️ | **毕业附魔** | 【🅱️】弹窗打开时底座感知 → confetti 彩带 + 学生TTS朗读 "恭喜毕业！" + cheer 音效 | P1 |

### 5g. PropertyActionModal 财产操作弹窗

| # | 轨 | 项 | 内容 | 优先级 |
|---|-----|----|------|--------|
| PA1 | 🅰️ | **不可用操作点击反馈** | 灰色操作可点击 → 点击时 toast "条件不满足：需要 W≥50" + Thud 错误音效（多尔蒂阈值：即时反馈） | P0 |
| PA2 | 🅰️ | **"完成"按钮加大** | `btn-sm` → `btn-primary` 标准尺寸（菲茨定律） | P1 |

### 5h. NarrationPeek 旁白浮窗

| # | 轨 | 项 | 内容 | 优先级 |
|---|-----|----|------|--------|
| NP1 | 🅰️ | **桌面端可见性增强** | 浮动头像 40px→52px，初次出现弹跳动画（方案 A）+ 红点脉冲。tooltip "有新的故事" | P0 |
| NP2 | 🅰️ | **自动展开首条** | 结算完成后第一条旁白自动展示 peek bubble（半展开），引导用户查看 | P1 |

### 5i. RingChart 环形图

| # | 轨 | 项 | 内容 | 优先级 |
|---|-----|----|------|--------|
| RC1 | 🅰️ | **compact 模式展开提示** | "点击展开详情" tooltip | P1 |

---

## 六、全局系统改动

### 6.1 方案 A 基础设施

| # | 项 | 内容 | 优先级 |
|---|----|------|--------|
| GA1 | **CSS Token 全局动画变量** | `index.css` 新增：`--ease-press: cubic-bezier(...)`、`--ease-bounce: cubic-bezier(0.34,1.56,0.64,1)`、`--dur-press: 0.08s` 等，统一所有组件动画参数 | P0 |
| GA2 | **全局 `.interactive` 基类** | 所有可交互元素默认获得按压+悬浮反馈，组件只需加 class | P0 |
| GA3 | **页面切换动画** | React Router 路由切换增加 `translateY(20px)+opacity` 淡入上滑 | P1 |
| GA4 | **减弱动画媒体查询** | `@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: 0.01ms !important } }` | P0 |

### 6.2 方案 B 基础设施

| # | 项 | 内容 | 优先级 |
|---|----|------|--------|
| GB1 | **SensoryProvider 根容器** | 挂载在 App.tsx 根部，默认 `enabled=false`。全局开关 localStorage `sensory_enabled` | P1 |
| GB2 | **KeywordObserver** | MutationObserver 监听 #root 下新增文本节点，匹配 sensoryMap 关键词 | P1 |
| GB3 | **StoreWatcher** | subscribe Zustand gameStore，监听 careerLevel/s_vector 变化 | P1 |
| GB4 | **AnimationEngine** | 调度器 + 预设动画（screen_shake/flash_white/screen_red_pulse/particle_burst/confetti/edge_crack/golden_pillar/number_pulse） | P1 |
| GB5 | **TTSEngine** | Web Speech API 封装 + 优先级队列 | P2 |
| GB6 | **VoiceThemes** | 职业声线参数表 + 切换逻辑 | P2 |
| GB7 | **SoundPrefix** | 音效前缀播放（原生 Audio，6 个文件） | P2 |
| GB8 | **ThemeParticles** | 职业粒子贴图映射 + Canvas 渲染 | P2 |

### 6.3 全局 UI 改进

| # | 项 | 内容 | 优先级 |
|---|----|------|--------|
| GU1 | **Tutorial 扩展** | 当前仅 `/init`(2步)+`/game`(2步) → 增加 `/gaokao`(3步)+`/ending`(1步) | P1 |
| GU2 | **Game 教程步骤增加** | 2 步 → 4 步（意图→选事件→预测调参→结算） | P1 |
| GU3 | **Tooltip 全量替换** | 搜索所有 `title={` → `<Tooltip content={...}>`，移动端长按可见 | P0 |
| GU4 | **空状态统一规范** | ES1 数据为空：图标+原因+按钮 / ES2 组件不适用：半透明占位卡+触发条件 / ES3 API 异常：区分"暂无"vs"失败" | P0 |
| GU5 | **设置增加感官开关** | 设置 Modal 增加 "🔊 语音" "✨ 动画" 两个 toggle，持久化 localStorage | P2 |

---

## 七、预填策略汇总

| 页面 | 字段 | 预填/默认策略 | 理论依据 |
|------|------|-------------|---------|
| Init | 角色名 | `randomName()` → "玩家"+4位随机数 | 特斯勒定律 |
| Init | 属性滑块 | 默认选中 "middle" 预设（50/50/50/55/50/50） | 希克定律 |
| Init | 背景 | 默认 "middle"，手动调滑块超出范围时联动提示 | 反馈闭环 |
| Gaokao | 省份 | 根据背景推荐：wealthy→北京/上海, rural→河南/山东 | 特斯勒定律 |
| Gaokao | 专业大类 | 根据最高属性推荐：IQ→理工, S→政法, E→教育 | 特斯勒定律 |
| Gaokao | effort | 默认 0.5（正常），标记为 "推荐" | 希克定律 |
| Game | 意图选择 | 首次不默认选，后续循环标记上次选择 | 渐进呈现 |
| Game | 事件选择 | EventCard 按成功率降序排列 | 希克定律 |
| Game | ForeseeModal effort | 默认 0.5，time 默认 event 建议值 | 希克定律 |
| PropertyActionModal | 操作选择 | 按可承担性排列，可承担的在上面 | 希克定律 |

---

## 八、CTA 醒目化策略

| 页面 | 当前 | 改为 | 设计原理 |
|------|------|------|---------|
| Init | "开始人生" 在页面底部 | sticky 顶部固定栏，始终可见 | 菲茨定律：目标更大更近 |
| Gaokao | "确认提交" 在卡片下方 | 步骤条下方 sticky CTA 栏 | 菲茨定律 |
| Game | 各子视图按钮在内容区底部 | 统一在子视图顶部固定操作栏 | 菲茨定律 + 冯·雷斯托夫突出显示 |
| GameSettlement | "继续" 按钮 + 小暂停按钮 | 底部固定栏，大按钮 | 菲茨定律 |
| Home | "开始新游戏" 卡片 | 已够醒目，增加新用户箭头引导 | 渐进呈现 |
| Ending | 4 个操作按钮在底部 | 不变，已够醒目 | — |
| Replay | "加载更多" 在底部 | 不变 | — |

---

## 九、文件结构

```
web/src/
├── index.css                          ← 方案 A 全局 Token + .interactive 基类 + 减弱动画
├── App.tsx                            ← 挂载 SensoryProvider
├── sensory/                           ← 方案 B 感官底座（全部新建）
│   ├── SensoryProvider.tsx            ← 根容器，感知 + 调度
│   ├── sensoryMap.ts                  ← 关键词→动画/语音 映射配置
│   ├── perception/
│   │   ├── KeywordObserver.ts         ← MutationObserver 文本监听
│   │   ├── StoreWatcher.ts            ← Zustand subscribe
│   │   └── ComponentTracker.ts        ← 组件挂载/卸载追踪
│   ├── voice/
│   │   ├── TTSEngine.ts               ← Web Speech API 封装 + 优先级队列
│   │   ├── VoiceThemes.ts             ← 职业声线参数表
│   │   └── SoundPrefix.ts             ← 音效前缀播放
│   ├── animation/
│   │   ├── AnimationEngine.ts         ← 调度器
│   │   ├── presets/
│   │   │   ├── screenShake.ts
│   │   │   ├── particleBurst.ts
│   │   │   ├── confetti.ts
│   │   │   ├── goldenPillar.ts
│   │   │   ├── edgeCrack.ts
│   │   │   └── numberPulse.ts
│   │   └── ThemeParticles.ts          ← 职业粒子贴图映射
│   └── assets/
│       ├── sounds/                    ← 6 个方案 A UI 音效 + 7 个方案 B 前置音效
│       │   ├── click.mp3 ding.mp3 thud.mp3 whoosh_open.mp3 whoosh_close.mp3 bip.mp3
│       │   ├── keyboard.mp3 coin.mp3 stamp.mp3 shutter.mp3 hammer.mp3 drum.mp3 bell.mp3
│       └── particles/                 ← 7 个职业粒子贴图 PNG
│           ├── default.png code.png coin.png seal.png star.png book.png gear.png
├── components/
│   ├── Tooltip/                       ← 已存在，确保移动端长按可用
│   └── Tutorial/                      ← 扩展步骤
└── pages/                             ← 各页面按本文改动表修改
```

---

## 十、实施阶段

### Phase 1：方案 A 基础铺底（保下限）

**目标**：所有按钮/卡片/弹窗有统一按压/悬浮/入场动画 + 通用 UI 音效。

| 步骤 | 内容 | 涉及文件 |
|------|------|---------|
| 1.1 | `index.css` 增加动画 Token + `.interactive` 基类 + 减弱动画查询 | 1 文件 |
| 1.2 | 全部 P0 静态 UI 改动（空状态/预填/CTA/步骤指示器/Tooltip替换） | ~15 文件 |
| 1.3 | 6 个 UI 音效文件导入 + 全局点击/弹窗/Toast 音效挂载 | 3 文件 |
| 1.4 | 全局验证：所有按钮有按压反馈、所有弹窗弹性入场、所有操作有反馈 | — |

### Phase 2：方案 B 感知引擎（提上限）

**目标**：感官底座监听文本/状态，高光时刻自动注入职业主题动画和 TTS。

| 步骤 | 内容 | 涉及文件 |
|------|------|---------|
| 2.1 | `SensoryProvider` + `KeywordObserver` + `StoreWatcher` | 5 文件 |
| 2.2 | `AnimationEngine` + 预设动画实现 | 8 文件 |
| 2.3 | `sensoryMap.ts` 配置暴击/红线/GameOver/高考/毕业/晋升规则 | 1 文件 |
| 2.4 | 7 个粒子贴图 + 粒子和视觉扭曲效果验证 | — |

### Phase 3：方案 B 语音引擎

**目标**：TTS 职业声线 + 专属音效前缀。

| 步骤 | 内容 | 涉及文件 |
|------|------|---------|
| 3.1 | `TTSEngine` + `VoiceThemes` | 2 文件 |
| 3.2 | `SoundPrefix` + 7 个音效文件 | 2 文件 + 7 mp3 |
| 3.3 | sensoryMap 全部语音规则接入 | 1 文件 |
| 3.4 | 全局感官开关接入设置 Modal | 1 文件 |

### Phase 4：P1/P2 打磨

| 步骤 | 内容 |
|------|------|
| 4.1 | 全部 P1 项（教程扩展、动画增强、联动提示、实时校验） |
| 4.2 | 全部 P2 项（排序筛选、统计摘要、翻转提示、已读标记） |

---

## 十一、不改动清单

- **Splash 页**：体验恰到好处
- **Modal 组件**：通用容器，无业务体验问题
- **Toast 组件**：行为正确，无需调整交互逻辑（仅挂载 A 入场动画 + 音效）
- **LoadingOverlay**：功能完整
- **NarrationBubble**：纯展示组件，不增加交互改动（仅挂载 B 语音朗读）
- **后端 API**：本次仅前端 UI 优化，不涉及 API 变更（除 H5 可选 DELETE 存档）
- **小程序**：本次仅讨论 Web 端（小程序需单独评估双端同步）

---

## 十二、v1 → v2 变更摘要

| v1 | v2 |
|----|----|
| 纯静态 UI 修补 | 双轨架构：A 固定基建 + B 插拔主题 |
| 无设计理论支撑 | 10 项经典理论指导每个决策 |
| 改动项孤岛 | 每个改动标注 🅰️ / 🅱️ / 🅰️🅱️ 所属轨 |
| 无动画/语音 | 方案 A 通用微交互+音效 + 方案 B 职业主题附魔 |
| 无 Sensory Map | 核心配置表连接文本→感官 |
| 无感官开关 | 用户可控的动画/语音全局开关 |
