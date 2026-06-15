# L2 · 前端（Web + 小程序）

> 加载条件：改动涉及 `web/` 或 `miniapp/`

## 技术栈

| 层 | Web | 小程序 |
|---|-----|--------|
| 框架 | React 19 + TypeScript 6 | 微信原生 WXML/WXSS/JS |
| 构建 | Vite 8 | 微信开发者工具 |
| 状态 | Zustand 5 | page data + globalData |
| 路由 | React Router 7 (HashRouter) | page.json |
| 测试 | vitest 4 + @testing-library/react | Jest 29 |

## 用户流程（两端一致）

```
Splash → Home → Init → Gaokao → Game → Replay → Ending
```

## Web 端

```
web/src/
├── main.tsx / App.tsx           ← 入口 + HashRouter (7 routes)
├── pages/
│   ├── Splash/ Home/ Init/      ← 启动/首页/创建
│   ├── Gaokao/                  ← 考试+志愿
│   ├── Game/                    ← 主循环（最大页面）
│   └── Replay/ Ending/          ← 回顾/结局
├── components/                  ← 10 个组件
│   ├── Toast/ Modal/ LoadingOverlay/
│   ├── EventCard/ StatPanel/ NarrationBubble/ ForeseeModal/
│   └── CareerPanel/ GraduationModal/ PropertyActionModal/  ← Web 独有
├── stores/gameStore.ts          ← Zustand 单例 (gameId, gameState, UI)
├── api/index.ts                 ← fetch 封装 + TS 类型
└── utils/                       ← constants / format / career_stages / property_chains
```

**约定**：API 调用全经 `api/index.ts`。Vite 代理 `/game|/replay|/admin|/health` → `:8000`

## 微信小程序

```
miniapp/
├── app.js / app.json / app.wxss  ← 入口 + 2-tab (首页/回忆)
├── pages/                        ← 8 pages
│   ├── splash/ index/ init/
│   ├── gaokao/ gaokao_apply/     ← 考试 + 志愿（Web 合并在 Gaokao 页）
│   ├── game/                     ← 主循环
│   └── replay/ ending/
├── components/                   ← 4 组件
│   └── stat-panel/ event-card/ foresee-modal/ narration-bubble/
└── utils/                        ← api.js / constants.js / format.js / career_stages.js
```

**⚠️ 小程序限制**：
- WXML 禁止链式三元 `{{a?b:c?d:e}}` 和方法调用 `{{list.map(...)}}` — 全部 JS 侧预计算
- 页面固定 4 文件：`.json` `.wxml` `.wxss` `.js`
- 网络请求走 `utils/api.js` 封装（`wx.request` Promise 包装）
- 全局状态 → `app.globalData`

## 跨端同步

**任何 API/流程变更 → 两端同步。** 改完后列出两端文件。

| 改动 | Web | 小程序 |
|------|-----|--------|
| 新 API | `web/src/api/index.ts` | `miniapp/utils/api.js` |
| 新页面 | `web/src/pages/Xxx/Xxx.tsx` | `miniapp/pages/xxx/xxx.js` + 3 文件 |
| 新组件 | `web/src/components/Xxx/Xxx.tsx` | `miniapp/components/xxx/xxx.js` + 3 文件 |
| 新常量 | `web/src/utils/constants.ts` | `miniapp/utils/constants.js` |

### 组件对照

| Web | 小程序 |
|-----|--------|
| StatPanel | stat-panel |
| EventCard | event-card |
| ForeseeModal | foresee-modal |
| NarrationBubble | narration-bubble |
| Toast | wx.showToast |
| LoadingOverlay | wx.showLoading |
| Modal | 页面内嵌弹窗 |
| CareerPanel / GraduationModal / PropertyActionModal | *(Web 独有)* |

## API 层

### Web (`api/index.ts`)
`fetch()` 封装 + TS 类型：`GameState` `EventDefinition` `SettlementResult` `ForeseeResult`
端点：`/game/new|/state|/schedule|/foresee|/settle|/save|/load`  `/replay/log|/ending`  `/admin/*`

### 小程序 (`utils/api.js`)
`wx.request()` Promise 封装，相同端点。真机调试时 `localhost` → 局域网 IP。

## Zustand Store

```typescript
interface GameStore {
  gameId: string | null; gameState: GameState | null;
  isLoading: boolean;
  toast: { message: string; type: 'info'|'error'|'success' } | null;
}
```

## 开发命令

```bash
cd web && npm run dev      ← :5173, API → :8000
cd web && npm run build && npm test
cd miniapp && npm test     ← 微信开发者工具打开 miniapp/
```
