# L2 · 项目运维

> 加载：启动 / 构建 / 部署 / 环境配置。

## 环境速查

| 端 | 运行时 | 包管理 | 入口 |
|---|--------|--------|------|
| 后端 | Python 3.10+ | pip + requirements.txt | `backend/main.py` |
| Web | Node 18+ | npm | `web/package.json` |
| 小程序 | 微信开发者工具 | npm | `miniapp/project.config.json` |

## 端口映射

| 服务 | 端口 | 说明 |
|------|------|------|
| Backend (FastAPI) | `8000` | `--host 0.0.0.0` 监听所有网卡 |
| Web (Vite) | `5173` | API 请求代理到 `:8000` |
| 小程序 | — | 通过微信开发者工具预览/真机调试 |

## 启动后端

```bash
# 安装依赖（首次）
cd backend && pip install -r requirements.txt

# 开发模式（热重载）
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload

# 生产模式（无热重载）
uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

启动成功标志：
```
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
INFO:     Application startup complete.
```

健康检查：`GET http://localhost:8000/health`

## 启动 Web 前端

```bash
# 安装依赖（首次）
cd web && npm install

# 开发模式（HMR 热更新）
cd web && npm run dev        # → http://localhost:5173

# 生产构建
cd web && npm run build      # → web/dist/
```

启动成功标志：
```
VITE v8.0.15  ready in xxxx ms
➜  Local:   http://localhost:5173/
```

Vite 代理配置（`web/vite.config.ts`）自动将 `/game|/replay|/admin|/health` 转发到 `:8000`。

## 启动小程序

```bash
cd miniapp && npm install    # 首次
```

然后用微信开发者工具打开 `miniapp/` 目录，AppID: `wxad0b87338fcdd408`。

## 一键启动（后端 + Web）

```bash
# 终端 1 — 后端
cd d:/22222py/PycharmProjects/monirensheng
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload

# 终端 2 — Web
cd d:/22222py/PycharmProjects/monirensheng/web
npm run dev
```

或使用后台运行：
```bash
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload &
cd web && npm run dev &
```

## 常见问题

| 症状 | 原因 | 解决 |
|------|------|------|
| `ModuleNotFoundError: backend` | PYTHONPATH 不含项目根目录 | 在 `d:/22222py/PycharmProjects/monirensheng` 下执行 uvicorn |
| `Address already in use` (8000) | 端口被占用 | `netstat -ano \| findstr :8000` 查占用进程 |
| `Address already in use` (5173) | Vite 端口冲突 | Vite 会自动尝试 5174，或 `npm run dev -- --port 3000` |
| Web 请求后端报 404 | 后端未启动 | 确认 `:8000/health` 可访问 |
| `npm: command not found` | Node.js 未安装 | 安装 Node.js 18+ |
| `uvicorn: command not found` | 未安装依赖 | `pip install uvicorn` 或 `cd backend && pip install -r requirements.txt` |

## 相关 L2

- 后端引擎细节 → [CLAUDE.backend-engine.md](CLAUDE.backend-engine.md)
- 前端架构 → [CLAUDE.frontend.md](CLAUDE.frontend.md)
- 测试命令 → [CLAUDE.testing.md](CLAUDE.testing.md)
