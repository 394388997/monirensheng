# 协议：修复缺陷

## 绝对红线

1. **复现测试锁死**：在修改任何业务代码前，**必须先写一个能精准复现该 Bug 的失败测试**。如果写不出复现测试 → 说明还没理解根因 → 停下来继续分析，不要碰代码。

2. **精准修复**：只允许修改导致 Bug 的直接代码路径。**严禁**顺手重构、优化、改命名、调格式。如果发现确实需要重构 → 停下，申请切换 `[协议栈: action-refactor + domain-xxx]`。

3. **关联回归**：修复后运行关联测试（见下表），确认未破坏周边逻辑。

   | 修改文件 | 必须运行的关联测试 |
   |---------|------------------|
   | `math_utils.py` | `test_math_utils.py` |
   | `srv_engine.py` | `test_srv_engine.py` + `test_integration.py` |
   | `gaokao.py` | `test_gaokao.py` |
   | `event_system.py` / `scheduler.py` | `test_event_system.py` + `test_integration.py` |
   | `tag_manager.py` | `test_tag_manager.py` |
   | `data_models.py` | `test_data_models.py` |
   | `random_gen.py` | `test_random_gen.py` |
   | 路由文件 | 全量集成测试 |

4. **查陷阱库**：修复前 Grep `.claude/project/pitfalls/` 搜索相关关键词，确认不是已知陷阱的重复。修复后如果发现新的陷阱模式，记录入库。
