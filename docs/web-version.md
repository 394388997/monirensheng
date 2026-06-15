# 模拟人生 · Web 版

> 从小程序（WeChat Mini Program）完整移植的 React SPA，共享同一套 FastAPI 后端。

## 快速启动

```bash
# 终端 1: 启动后端
cd d:\22222py\PycharmProjects\monirensheng
python -m backend.main

# 终端 2: 安装依赖 & 启动 Web 前端
cd web
npm install
npm run dev
```

打开浏览器访问 `http://localhost:5173`。

| 服务 | 地址 | 技术 |
|------|------|------|
| Web 前端 | `http://localhost:5173` | React 18 + TypeScript + Vite |
| API 后端 | `http://localhost:8000` | FastAPI + Uvicorn |

---

## 一、项目结构

```
web/
├── index.html                      # HTML 入口
├── package.json                    # 依赖: react, react-router-dom, zustand
├── tsconfig.json                   # TypeScript 配置
├── vite.config.ts                  # Vite 构建配置
└── src/
    ├── main.tsx                    # ReactDOM.createRoot 入口
    ├── App.tsx                     # HashRouter + 7 条路由 + Toast/Loading 全局组件
    ├── index.css                   # 全局暗色主题（CSS 变量）、动画、工具类
    │
    ├── api/
    │   └── index.ts                # API 客户端（fetch 替代 wx.request）
    │
    ├── stores/
    │   └── gameStore.ts            # Zustand 全局状态（替代 App.globalData）
    │
    ├── utils/
    │   ├── constants.ts            # 游戏常量（INTENT, DIMENSIONS, SCHOOL_TIERS...）
    │   └── format.ts               # 格式化函数（formatPercent, formatEffort...）
    │
    ├── components/                 # 共享组件
    │   ├── StatPanel/              # 五维属性面板
    │   ├── EventCard/              # 事件卡片
    │   ├── ForeseeModal/           # 推演弹窗（底部 sheet）
    │   ├── NarrationBubble/        # 旁白气泡
    │   ├── Toast/                  # 轻提示（替代 wx.showToast）
    │   ├── LoadingOverlay/         # 加载遮罩（替代 wx.showLoading）
    │   └── Modal/                  # 通用弹窗
    │
    └── pages/                      # 页面
        ├── Splash/                 # 闪屏（2秒倒计时 + 进度条）
        ├── Home/                   # 首页（新游戏 / 继续 / 存档列表 / 关于）
        ├── Init/                   # 角色创建（名字 + 5 种家庭背景）
        ├── Gaokao/                 # 高考（推演准备 → 录取结果动画）
        ├── Game/                   # 主循环（5 子状态：意图 / 选择 / 推演 / 结算 / 红线）
        ├── Replay/                 # 回忆页（时间线 + 快照展开 + 加载更多）
        └── Ending/                 # 结局页（人生总结 + 旁白 + 分享）
```

---

## 二、架构对照：小程序 vs Web

| 概念 | 小程序 | Web (React) |
|------|--------|-------------|
| 页面定义 | `app.json` pages | `App.tsx` HashRouter Routes |
| 页面文件 | `.js` + `.wxml` + `.wxss` + `.json` | `.tsx` + `.css` |
| 组件 | `Component({...})` | `function Component(props)` |
| 数据绑定 | `{{variable}}` in WXML | `{variable}` in JSX |
| 条件渲染 | `wx:if` | `{condition && <Element />}` |
| 列表渲染 | `wx:for` | `{arr.map(item => <Element />)}` |
| 事件绑定 | `bindtap` | `onClick` |
| 全局状态 | `App.globalData` | Zustand `useGameStore` |
| 页面跳转 | `wx.navigateTo/switchTab` | `useNavigate()` |
| 网络请求 | `wx.request` | `fetch()` |
| 本地存储 | `wx.setStorageSync` | `localStorage` |
| Toast | `wx.showToast` | 自定义 `<Toast />` 组件 |
| Loading | `wx.showLoading` | 自定义 `<LoadingOverlay />` |
| 样式 | `rpx` (750设计宽) | `px` (2x 换算: 1rpx ≈ 0.5px) |

---

## 三、用户流程

```
[Splash] ──2秒──> [Home]
                    ├── 开始新游戏 ──> [Init] ──创建角色──> [Gaokao]
                    │                                       │
                    │  ┌──── 准备阶段：滑块 + 推演预览        │
                    │  └──── 确认迎战 ──> 录取通知动画 ──> [Game]
                    │
                    └── 继续游戏 ──────────────────────────> [Game]
                                                              │
                              ┌──── 意图选择 (5a): 5 个意图按钮
                              ├──── 事件选择 (5b): 事件卡片列表
                              ├──── 推演弹窗 (5c): 底部 sheet + 滑块
                              ├──── 结算动画 (5d): 4 步动画 → 自动返回
                              └──── 红线危机 (5e): A/B 选项
                                                              │
                    [Game] ──游戏结束──> [Ending]              │
                    [Home] ←── Tab ──→ [Replay]               │
                                        │
                                    时间线 + 展开快照 + 加载更多
```

---

## 四、API 密钥映射

所有 API 调用封装在 `src/api/index.ts`，对应后端路由：

| 函数 | 方法 | 路径 | 页面调用 |
|------|------|------|---------|
| `createGame` | POST | `/game/new` | Init |
| `getGameState` | GET | `/game/state/{id}` | Game.onLoad |
| `listSaves` | GET | `/game/saves?limit=N` | Home |
| `gaokaoForesee` | POST | `/game/gaokao/foresee` | Gaokao |
| `gaokaoExecute` | POST | `/game/gaokao/execute` | Gaokao |
| `submitIntent` | POST | `/game/step/intent` | Game (5a) |
| `stepForesee` | POST | `/game/step/foresee` | Game (5c) |
| `stepExecute` | POST | `/game/step/execute` | Game (5d, 5e) |
| `getEventLog` | POST | `/replay/log/{id}` | Replay |
| `getEnding` | GET | `/replay/ending/{id}` | Ending |

### API 客户端特性

```typescript
// 自动 Loading 遮罩管理（可配置关闭）
request(path, { showLoading: true });  // 默认：显示遮罩
request(path, { showLoading: false }); // 后台静默请求（如推演防抖）

// 自动 Toast 错误提示
// 非 2xx → 自动弹出 Toast，2 秒消失

// fetch 超时：依赖浏览器默认超时
// 网络错误 → Toast "网络连接失败，请确认后端已启动"
```

---

## 五、动画时序

### 闪屏
```
0ms ──进度条 0%→100% (2秒)──> 自动跳转 Home
      点击任意位置 → 立即跳转
```

### 结算动画（Game 5d）
```
0ms     Step 0: 结果文字 bounce-in
500ms   Step 1: 属性变化 slide-up
1000ms  Step 2: 记录卡片 slide-up
1200ms  微事件卡片 slide-up（如有，3秒后自动消失）
2000ms  Step 3: 旁白气泡 + "继续下一步" 按钮
3000ms  自动返回意图选择
```

### 高考结果（Gaokao）
```
0ms     录取通知 bounce-in
600ms   Step 1: 属性变化 + StatPanel
1200ms  Step 2: 旁白气泡（如有）
1800ms  Step 3: "开启大学生活" 按钮 fade-in
```

---

## 六、测试方案

### 6.1 冒烟测试（每次改完必跑）

```bash
# TypeScript 类型检查
cd web && npx tsc --noEmit

# Vite 构建（确认能 build）
npx vite build

# 后端健康检查
curl http://localhost:8000/health
```

### 6.2 页面测试矩阵

| # | 页面 | 测试点 | 通过标准 |
|---|------|--------|---------|
| 1 | Splash | 进度条动画、2秒自动跳转、点击跳过 | 2秒后进入 Home |
| 2 | Home | 新游戏按钮、继续游戏按钮、存档列表展开、关于弹窗 | 各按钮正确跳转 |
| 3 | Init | 名字输入校验、背景选择高亮、随机按钮、提交 | 创建成功 → 进入 Gaokao |
| 4 | Gaokao | 滑块防抖推演、确认迎战、录取动画 | 正确动画 → 进入 Game |
| 5 | Game | 意图选择、事件列表、推演弹窗、结算动画、红线流程 | 完整游戏循环 |
| 6 | Replay | 时间线展示、展开快照、加载更多 | 正确分页展开 |
| 7 | Ending | 人生总结、最终属性、旁白、分享按钮 | 全部数据正确渲染 |

### 6.3 关键边界测试

- **空存档**：清除 localStorage → Home 只显示「开始新游戏」
- **网络断开**：停掉后端 → 任何 API 调用弹出「网络连接失败」
- **快速点击**：连续点击意图按钮 → debounce 正确处理，无重复请求
- **步数冲突**：后端返回 409 → Toast 提示步数冲突
- **游戏结束**：game_over=true → 显示终章卡片 → 点击查看结局
- **红线危机**：submitIntent 返回 redline phase → 显示红色危机横幅

### 6.4 localStorage 测试

```js
// 浏览器控制台
localStorage.getItem('currentGameId');  // 应返回当前 gameId
localStorage.clear();                   // 清除后刷新 → 只显示「开始新游戏」
```

---

## 七、已知限制与后续优化

| 项目 | 说明 |
|------|------|
| HashRouter | 使用 `#/path` 路由，未来可切换 BrowserRouter（需服务端配置 fallback） |
| 响应式 | `max-width: 480px` 移动优先，桌面端居中。不做平板适配 |
| 分享 | 使用 `navigator.share()` Web Share API，不支持时降级为复制到剪贴板 |
| 动画 | 纯 CSS animation，无第三方动画库 |
| 字体 | 使用系统默认字体栈，不引入 Web 字体 |
| 图标 | 全部使用 Emoji，不引入图标库 |
| 路由守卫 | 当前无路由守卫，直接 URL 访问 `/game` 会尝试从 store 读 gameId 加载 |

---

## 八、目录对照

```
monirensheng/
├── backend/          ← FastAPI 后端（不变）
├── miniapp/          ← 微信小程序（源码参考）
├── web/              ← React Web 版（新增）
├── docs/
│   ├── atomic/       ← 后端原子文档
│   ├── refactoring-v1/
│   ├── 产品原型.md
│   └── web-version.md  ← 本文档
└── tests/            ← 后端 Python 测试
```
