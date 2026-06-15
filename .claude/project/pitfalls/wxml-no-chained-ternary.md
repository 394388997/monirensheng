# WXML 表达式限制：不支持链式三元和方法调用

## 症状
- 微信开发者工具报 `Bad value with message: unexpected token '.'`
- 出错位置指向 `{{}}` 闭合处（编译器解析到下一个表达式的 `.` 时状态已乱）
- 编译期错误，页面无法渲染

## 根因
微信小程序 WXML 模板引擎表达式支持严重受限：

### 不支持
1. **链式/嵌套三元表达式**：`a ? b : c ? d : e`
2. **方法调用**（尤其是复杂表达式上的）：`(expr || 0).toFixed(1)`、`Math.abs(x).toFixed(1)`
3. 简单变量上的 `.toFixed()` 可能侥幸通过，但不可靠

### 支持
- 单一变量绑定：`{{rateColor}}`
- 简单三元（非链式）：`{{visible ? 'show' : 'hide'}}`
- 对象属性取值：`{{dimIcons[item]}}`、`{{obj.key}}`
- 基本运算：`{{a + b}}`、`{{a * 100}}`、`{{a && b}}`

## 修复模式
JS 侧预计算所有展示值，WXML 只用简单绑定：

```js
// JS — data 中声明预计算字段
data: {
  rateColor: '#ef5350',
  ratePercent: '0%',
  effortText: '正常应对',
  formattedCost: {},
  formattedYieldSuccess: {},
  formattedYieldFail: {},
}

// JS — methods 中集中计算
_computeDerived() {
  const { successRate, effort, cost, yieldSuccess, yieldFail } = this.data;
  let rateColor;
  if (successRate >= 0.7) rateColor = '#66bb6a';
  else if (successRate >= 0.4) rateColor = '#ffa726';
  else rateColor = '#ef5350';
  // ... 格式化 delta map、ageAfterText 等
  this.setData({ rateColor, ratePercent, ... });
}

// 在所有数据入口调用：onVisibleChange / onEffortChange / _fetchForesee
```

## 涉及文件（2026-06-01）
已修复：
- `miniapp/components/foresee-modal/foresee-modal.wxml` + `.js`
- `miniapp/pages/gaokao/gaokao.wxml` + `.js`
- `miniapp/pages/init/init.wxml` + `.js`
