# L2 · 测试

> 加载：编写/修改/运行/调试测试。

## 测试矩阵

| 端 | 框架 | 文件数 | 命令 |
|----|------|--------|------|
| 后端 | pytest 8.3 + pytest-asyncio | 12 | `pytest tests/ -v` |
| Web | vitest 4 + @testing-library/react | 3 | `cd web && npm test` |
| 小程序 | Jest 29 | 1 | `cd miniapp && npm test` |

## 后端测试 (`tests/`)

| 文件 | 覆盖 |
|------|------|
| `test_data_models.py` | SVector / GameState / EventDefinition 序列化验证 |
| `test_math_utils.py` | R/V/M_yield/M_cost/clamp/crit/luck 纯函数 |
| `test_random_gen.py` | SeededRandom / LayeredRandom 确定性 |
| `test_srv_engine.py` | SRV+ 10 步结算 + foresee |
| `test_event_system.py` | 事件加载/筛选/权重/抽取 |
| `test_tag_manager.py` | 标签添加/移除/冲突/前缀查询 |
| `test_ai_narration.py` | MockAIProvider / Fallback / Trigger |
| `test_gaokao.py` | 结算/预测/志愿分配 |
| `test_integration.py` | 创建→调度→结算→存档 全流程 |
| `test_refactoring_v1.py` | v1 重构回归 |
| `test_refactoring_v3.py` | v3 暴击回归 |

### 运行

```bash
pytest tests/ -v                       # 全部
pytest tests/test_gaokao.py -v         # 单文件
pytest tests/ -v -k "test_foresee"     # 按名称筛选
pytest tests/ --cov=backend/engine     # 覆盖率
```

### 约定
- 异步 → `@pytest.mark.asyncio`
- 纯函数 → 直接调用+断言
- 随机数 → 固定 seed SeededRandom
- 事件 → 手动构造 EventDefinition+GameState，不依赖 JSON

## Web 测试 (`web/src/utils/__tests__/`)

| 文件 | 覆盖 |
|------|------|
| `format.test.ts` | format.ts |
| `constants.test.ts` | constants.ts |
| `graduation.test.ts` | career_stages.ts |

```bash
cd web && npm test && npm run test:watch
```

约定：工具函数优先；组件用 @testing-library/react + jsdom；不 mock Zustand

## 小程序测试 (`miniapp/tests/`)

| 文件 | 覆盖 |
|------|------|
| `api.test.js` | api.js (12 用例：请求/错误/参数) |
| `setup.js` | mock wx 全局对象 |

```bash
cd miniapp && npm test
```

约定：`setup.js` mock 微信 API；只测 API 层，不测 WXML/WXSS

## 添加新测试 Checklist

1. 后端：`tests/test_<module>.py`
2. Web 工具函数：`web/src/utils/__tests__/xxx.test.ts`
3. Web 组件：`@testing-library/react`，组件旁或 `__tests__/`
4. 小程序：`miniapp/tests/`
5. 全量回归：`pytest tests/ && cd web && npm test && cd ../miniapp && npm test`
