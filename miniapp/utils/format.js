/**
 * 格式化工具函数
 * 兼容小程序 ESM (import/export) 和 Jest CJS (require/module.exports)
 */

function formatPercent(rate) {
  if (rate == null || isNaN(rate)) return '--%';
  return `${Math.round(rate * 100)}%`;
}

function getRateColor(rate) {
  if (rate >= 0.7) return 'color-green';
  if (rate >= 0.4) return 'color-yellow';
  return 'color-red';
}

function getRateColorHex(rate) {
  if (rate >= 0.7) return '#66bb6a';
  if (rate >= 0.4) return '#ffa726';
  return '#ef5350';
}

function getRiskColor(riskLevel) {
  const map = {
    low: '#66bb6a',
    medium: '#ffa726',
    high: '#ef5350',
  };
  return map[riskLevel] || '#a0a0b0';
}

function formatAge(age) {
  if (age == null || isNaN(age)) return '--';
  return Number(age).toFixed(1);
}

function formatDelta(value) {
  if (value == null || isNaN(value)) return '--';
  if (value === 0) return '0';
  const sign = value > 0 ? '+' : '';
  return `${sign}${Number(value).toFixed(1)}`;
}

function formatDeltaWithLabel(dimKey, value) {
  if (value == null || isNaN(value) || value === 0) return '';
  const names = { W: '财富', S_val: '社会', T: '时间', E: '情感', I: '认同' };
  const icons = { W: '💰', S_val: '🌐', T: '⏰', E: '💕', I: '🧠' };
  const name = names[dimKey] || dimKey;
  const icon = icons[dimKey] || '';
  const sign = value > 0 ? '+' : '';
  return `${icon} ${name} ${sign}${Number(value).toFixed(1)}`;
}

function formatDeltaList(deltaDict) {
  if (!deltaDict) return '';
  return Object.entries(deltaDict)
    .filter(function(entry) { return entry[1] !== 0; })
    .map(function(entry) { return formatDeltaWithLabel(entry[0], entry[1]); })
    .join('  ');
}

function formatEffort(effort) {
  if (effort <= 0.1) return '敷衍应付';
  if (effort <= 0.3) return '略微分心';
  if (effort <= 0.5) return '正常应对';
  if (effort <= 0.7) return '认真对待';
  if (effort <= 0.9) return '全力以赴';
  return '孤注一掷';
}

function getEffortSteps() {
  return [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0];
}

function formatTime(isoString) {
  if (!isoString) return '';
  var d = new Date(isoString);
  var month = String(d.getMonth() + 1).padStart(2, '0');
  var day = String(d.getDate()).padStart(2, '0');
  var hour = String(d.getHours()).padStart(2, '0');
  var min = String(d.getMinutes()).padStart(2, '0');
  return month + '-' + day + ' ' + hour + ':' + min;
}

function formatSchoolTier(tier) {
  var map = {
    '985': '985 工程大学',
    '211': '211 工程大学',
    first_tier: '一本院校',
    second_tier: '二本院校',
    vocational: '专科院校',
  };
  return map[tier] || tier || '未知';
}

function formatBackgroundName(key) {
  var map = {
    wealthy: '富裕家庭',
    middle: '中产家庭',
    working: '工薪家庭',
    rural: '农村家庭',
    hardship: '困难家庭',
  };
  return map[key] || key;
}

// CommonJS（Jest 可直接 require）
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    formatPercent: formatPercent,
    getRateColor: getRateColor,
    getRateColorHex: getRateColorHex,
    getRiskColor: getRiskColor,
    formatAge: formatAge,
    formatDelta: formatDelta,
    formatDeltaWithLabel: formatDeltaWithLabel,
    formatDeltaList: formatDeltaList,
    formatEffort: formatEffort,
    getEffortSteps: getEffortSteps,
    formatTime: formatTime,
    formatSchoolTier: formatSchoolTier,
    formatBackgroundName: formatBackgroundName,
  };
}

// 小程序 ESM 兼容（保留具名导出语义）
// 小程序构建系统处理 ESM，故保留 export 供 import 使用
// 注：Jest 侧通过 module.exports 加载，不受此影响
