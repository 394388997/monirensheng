# 领域约束：UI 与交互

> 加载条件：改动涉及 `web/` 或 `miniapp/`。

## 条件触发红线

### [条件：涉及任何 UI 改动] ⭐ 最高优先级
- **Web + Miniapp 必须同步更新**。不允许只改一端。改完后的检查清单必须列出两端文件。

### [条件：涉及小程序 WXML]
- **禁止链式三元**：`{{a ? b : c ? d : e}}` 不行 → JS 侧预计算。
- **禁止方法调用**：`{{list.map(...)}}` 不行 → JS 侧预计算。
- **WXML 只绑定简单变量**：所有展示值在 JS 的 `data` 中预计算完毕。

### [条件：涉及组件状态流转]
- 必须覆盖 8 种状态：默认 / 空数据 / 加载中 / 报错 / 极端数值(全0/全100) / 长文本溢出 / 边界年龄(0/99) / 阶段过渡。

### [条件：涉及 API 调用格式]
- Web `api/index.ts` + 小程序 `utils/api.js` 必须保持一致。
- 后端 `data_models.py` 是数据格式的**唯一真相源**，前端类型定义必须对齐。

### [条件：涉及表单输入]
- 必须处理：全空格、超长字符（角色名 max 8 字）、非法 effort 值（<0.1 或 >1.0）。

### [条件：涉及小程序页面结构]
- 每个页面 4 文件：`.json`(配置) + `.wxml`(模板) + `.wxss`(样式) + `.js`(逻辑)。
- 新页面需在 `app.json` 的 `pages` 中注册。

## 跨端组件对照

| Web | 小程序 |
|-----|--------|
| `StatPanel` | `stat-panel` |
| `EventCard` | `event-card` |
| `ForeseeModal` | `foresee-modal` |
| `NarrationBubble` | `narration-bubble` |
| `Toast` | `wx.showToast` |
| `LoadingOverlay` | `wx.showLoading` |
| `Modal` | 页面内嵌弹窗 |
| `CareerPanel` *(Web 独有)* | — |
| `GraduationModal` *(Web 独有)* | — |
| `PropertyActionModal` *(Web 独有)* | — |
