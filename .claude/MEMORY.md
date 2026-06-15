# MEMORY.md — 项目记忆（萃取后）

> Claude Code 每次会话结束时自动萃取关键发现写入此索引。
> 不记录细节，只记录"以后遇到 X 应该注意 Y"。

## 项目
- **双端同构铁律**：backend/web/miniapp 三代码库共享相同用户流程（Splash→Init→Gaokao→Game→Ending→Replay），任何 API/流程变更必须在 web 和 miniapp 两端同步更新。[[跨端约定]]
- **WXML 表达式限制**：微信小程序 WXML 不支持链式三元和方法调用（如 `.toFixed()`），所有展示值必须 JS 侧预计算。详见 `project/pitfalls/wxml-no-chained-ternary.md`。[[wxml-no-chained-ternary]]
- **引擎初始化模式**：所有引擎模块在 `main.py` 的 `lifespan()` 中初始化并注入 `app.state`，路由通过 `request.app.state.xxx` 访问。
- **事件驱动配置**：游戏事件都定义为 JSON 文件（`backend/events/data/`），策划可直接编辑无需改 Python 代码。添加新事件类型时只需加 JSON + 注册到 event_system。
- **API 幂等性**：`/game/step/execute` 通过 `client_step_number` 保证幂等，前端重复提交不会重复结算。
- **数据库极简**：仅一张 `saves` 表，`state_json` 列存完整 GameState JSON 序列化，无需 ORM。

## 用户
- 用户偏好**预防措施优于事后修复**：更愿意在动手前理解影响面，而不是改完再修 bug。
- 用户认可"胶水协议"模式：Claude Code 应作为高级工程师主动建议、预警、沉淀，而不是被动执行指令。
- 用户要求模糊需求必须先澄清再动手，禁止猜测后直接改代码。

## 反馈
<!-- 用户纠正过的事项 → 转为禁止规则 -->

## 参考
- 产品架构决策：`d:/22222py/PycharmProjects/monirensheng/产品架构决策`
- 可执行产品与技术方案：`d:/22222py/PycharmProjects/monirensheng/产品模拟人生：可执行产品与技术方案`
