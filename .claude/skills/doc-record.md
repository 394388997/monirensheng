# doc-record — 知识沉淀

> CLAUDE.md 第二节自动驱动。用户无需手动触发。

## 一、追加 session-log

在 `project/session-log.md` 表格末尾追加一行：

```
| {{YYYY-MM-DD}} | {{type}} | {{one-line-summary}} | {{ref}} |
```

type: bugfix / feature / refactor / config / other
ref: 有关联填 `pitfall:<slug>` 或 `decision:<slug>`，无则 `—`

## 二、创建 pitfall（CLAUDE.md 2.2 条件触发）

用 Write 创建 `project/pitfalls/<slug>.md`：

```markdown
# {{标题}}

- **日期**: {{date}}
- **来源**: session-log 第 {{N}} 行

## 场景
<!-- 什么操作/条件触发 -->

## 现象
<!-- 错误表现 -->

## 根因
<!-- 为什么发生 -->

## 修复/规避

## 关键词
<!-- Grep 用：kw1, kw2, kw3 -->
```

slug 命名：英文短横线，如 `api-mutates-input`。
关键词必须包含：文件名、函数名、API 名、错误类型名。

## 三、10 次分析（CLAUDE.md 2.1 触发）

session-log 行数是 10 的倍数时：
- 统计各 type 数量
- pitfall 关联 ≥2 次 → 提醒升级预防
- 同类修复 ≥3 次 → 提案写入 norms/
- 同类模式 ≥5 次 → 提案创建项目专属 skill

提案格式："[模式] 已出现 [N] 次，建议写入规范/创建 skill，是否同意？"

## 四、记忆萃取（每次会话结束时）

将本次会话关键发现写入 `MEMORY.md` 对应分类：

```
### 项目
- 项目使用 X 框架，Y 版本，有 Z 自定义约定
- 目录结构遵循 XXX 模式

### 用户
- 用户偏好：XXX（从对话中观察到的习惯）

### 反馈
- 用户说"不要做 X"→ 记录为禁止规则

### 参考
- 相关文档/API 链接
```

**萃取原则**：不是记录所有细节，是记录"以后遇到什么应该注意什么"。

## 禁止
- 记录敏感信息
- 杜撰事件
- 跳过 session-log 追加
