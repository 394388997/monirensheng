# 领域约束：后端引擎

> 加载条件：改动涉及 `backend/engine/` 下的任意文件。

## 条件触发红线

### [条件：涉及 GameState / SVector]
- 所有维度值必须经 `clamp_value()` 钳制 [0, 100]。
- IQ 为静态属性，只用于暴击判定，**不允许在普通结算中增长 IQ**。
- GameState 序列化/反序列化必须向后兼容旧存档。

### [条件：涉及随机数]
- **必须使用 `LayeredRandom`**，禁止直接调用 `random.random()` 或 `Math.random()`。
- 相同 seed + 相同调用序列 → 相同结果（确定性可复现）。

### [条件：涉及结算逻辑]
- 引擎函数优先设计为纯函数（输入 state → 输出 new_state，不依赖全局变量）。
- `app.state` 上的引擎实例通过 lifespan 注入，不在路由层直接实例化。

### [条件：涉及 API 路由]
- 路由只做请求/响应转发，**业务逻辑全在 `engine/`**，`routers/` 层不写业务代码。
- 新 API 必须同步更新：`web/src/api/index.ts` + `miniapp/utils/api.js`。

### [条件：涉及 AI 叙事]
- 当前为 `MockAIProvider`（模板驱动），非生产 LLM。修改叙事逻辑时注意模板系统的限制。
