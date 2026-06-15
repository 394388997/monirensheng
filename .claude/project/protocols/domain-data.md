# 领域约束：事件与数据

> 加载条件：改动涉及事件 JSON、`event_system.py`、`scheduler.py`、标签/注册表、高考数据。

## 条件触发红线

### [条件：新增/修改事件 JSON]
- 必须包含标准字段：`event_id`(唯一), `event_name`, `pool`, `conditions`, `effects`(`base_yield`+`base_cost`)。
- `trigger_once: true` 的事件 → 在 `triggered_once_events` 中正确追踪。
- 新事件 `event_id` 必须全局唯一，建议前缀 `evt_`。
- 重启后端后验证事件加载无报错（检查 `get_load_errors()`）。

### [条件：涉及事件池]
- 新 pool 必须在 `scheduler.py` 的 `INTENT_POOL_MAP` 中注册，否则永远不会被调度到。

### [条件：涉及标签]
- 同前缀标签默认冲突（如 `career:teacher_junior` 替换 `career:doctor_mid`）。
- 标签增删必须经 `tag_manager.py`，不直接在 state.tags 上操作。

### [条件：涉及职业注册表]
- 23 个职业定义在 `careers/*.json`，自动扫描加载，无需手动注册。
- 职业阶段（junior/mid/senior）的 `years` 范围不能有断档或重叠。

### [条件：涉及高考模块]
- 高考结算**不可逆**，结算后 phase → UNIVERSITY 或 MAIN_LOOP。
- 批次映射（985/211/一本/二本/专科）的 IQ 门槛和比例需保持一致。
- `predict_gaokao_tier()` 不消耗随机数，可供 UI 多次调用。

### [条件：涉及数据库/存档]
- 单表 `saves`，WAL 模式。修改 GameState 结构时确保旧存档可反序列化。
- `state_json` 通过 Pydantic `.model_dump_json()` 序列化。
