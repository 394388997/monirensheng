# 模拟人生 · 命运引擎

FastAPI + React 19 + 微信小程序 — 三端生活模拟游戏。

## 技术栈

| 层 | 技术 |
|---|------|
| 后端 | Python 3.10+ / FastAPI 0.115 / Pydantic 2.9 / aiosqlite 0.20 |
| Web | React 19 / TypeScript 6 / Vite 8 / Zustand 5 / React Router 7 |
| 小程序 | 微信原生 WXML/WXSS/JS, AppID: wxad0b87338fcdd408 |
| 测试 | pytest 8.3 + vitest 4 + Jest 29 |
| 数据库 | SQLite WAL, 单表 saves |

## 核心目录

```
backend/                ← FastAPI
├── main.py             ← lifespan 初始化所有引擎模块
├── engine/             ← 17 个核心引擎模块（路由禁直接调用）
├── routers/            ← game.py / replay.py / admin.py（只做转发）
└── events/data/        ← ~65 JSON 事件 + careers/ family_paths/ social_paths/
web/                    ← React SPA (HashRouter, 7 routes)
miniapp/                ← 微信小程序 (8 pages, 2 tabs)
tests/                  ← 12 pytest + vitest + Jest
```

## L2 文件索引

| 任务涉及 | 必读 |
|---------|------|
| 数据模型 / SRV 结算 / math_utils / random_gen / 存档 | [CLAUDE.backend-engine.md](CLAUDE.backend-engine.md) |
| 事件 JSON / 加载筛选 / 5 阶段调度 | [CLAUDE.backend-events.md](CLAUDE.backend-events.md) |
| 标签 / 修饰符 / 职业/家庭/社交注册表 / 推进 | [CLAUDE.backend-tags.md](CLAUDE.backend-tags.md) |
| 高考 / 预测 / 志愿 / 学历 | [CLAUDE.backend-gaokao.md](CLAUDE.backend-gaokao.md) |
| Web 或小程序前端 | [CLAUDE.frontend.md](CLAUDE.frontend.md) |
| 测试 | [CLAUDE.testing.md](CLAUDE.testing.md) |
| 启动 / 构建 / 运维 | [CLAUDE.devops.md](CLAUDE.devops.md) |
| 不确定中文术语 | [CLAUDE.glossary.md](CLAUDE.glossary.md) |
| 引擎深度解析 | [docs/atomic/](docs/atomic/) |
| 产品需求 | [docs/](docs/) |
| 踩坑记录 | `.claude/project/pitfalls/` |
| 项目规范 | `.claude/project/norms/` |
| 全局 / 跨端 / 项目配置 / 构建 | 本文件 (L1) + `project/norms/` + `project/decisions/` |
| 后端全局（main / 路由 / 配置） | 本文件 + `project/norms/` |
| Web 全局（构建 / 入口 / App） | [CLAUDE.frontend.md](CLAUDE.frontend.md) |
| 小程序全局（app / tabBar / 配置） | [CLAUDE.frontend.md](CLAUDE.frontend.md) |

**规则**：多模块 → 加载所有相关 L2。不确定 → 先读目录树定位。

## 常用命令

```bash
cd backend && pip install -r requirements.txt
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
cd web && npm install && npm run dev      # → :5173, API → :8000
cd web && npm run build && npm run test
cd miniapp && npm install && npm test
pytest tests/ -v                          # 全部后端测试
pytest tests/test_gaokao.py -v            # 单文件
```

## 最高优先级规则

1. **跨端同步**：Web + Miniapp 共享流程；API/流程修改 → 两端同步
2. **路由只转发**：业务逻辑全在 `engine/`，路由不写业务代码
3. **变更前穷举影响面**：API 签名/数据库/配置 → 列影响面 → 确认 → 改
4. **SVector 六维**：W/S_val/T/E/I/IQ，钳制 [0,100]，IQ 静态
5. **规范层级**：`.claude/project/norms/` > 本文件 > L2 文件
