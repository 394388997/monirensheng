// ============================================================
// 格式化工具 — 从小程序 format.js 直接移植
// ============================================================

import { DIMENSIONS, SCHOOL_TIERS } from './constants';

/** 成功率 → 百分比字符串 */
export function formatPercent(rate: number): string {
  return (rate * 100).toFixed(0) + '%';
}

/** 成功率 → 颜色 hex */
export function getRateColorHex(rate: number): string {
  if (rate >= 0.7) return '#66bb6a';
  if (rate >= 0.4) return '#ffa726';
  return '#ef5350';
}

/** 成功率 → CSS 类名 */
export function getRateColor(rate: number): string {
  if (rate >= 0.7) return 'color-green';
  if (rate >= 0.4) return 'color-yellow';
  return 'color-red';
}

/** 风险等级 → 颜色 hex */
export function getRiskColor(riskLevel: string): string {
  const map: Record<string, string> = {
    low: '#66bb6a',
    medium: '#ffa726',
    high: '#ef5350',
  };
  return map[riskLevel] || '#a0a0b0';
}

/** 年龄 → 1位小数 */
export function formatAge(age: number | undefined | null): string {
  if (age == null) return '--';
  return age.toFixed(1);
}

/** 数值变化 → 带符号字符串 */
export function formatDelta(value: number): string {
  const sign = value >= 0 ? '+' : '';
  return sign + value.toFixed(1);
}

/** 维度键 + 变化值 → emoji + 名称 + 符号值 */
export function formatDeltaWithLabel(dimKey: string, value: number): string {
  const dim = DIMENSIONS.find(d => d.key === dimKey);
  const icon = dim?.icon || '';
  const name = dim?.name || dimKey;
  return `${icon} ${name} ${formatDelta(value)}`;
}

/** 变化字典 → 拼接字符串 */
export function formatDeltaList(
  deltaDict: Record<string, number> | null | undefined,
): string {
  if (!deltaDict) return '无变化';
  return Object.entries(deltaDict)
    .filter(([, v]) => v !== 0)
    .map(([k, v]) => formatDeltaWithLabel(k, v))
    .join(' | ');
}

/** 投入度(0-1) → 中文标签 */
export function formatEffort(effort: number): string {
  if (effort <= 0.3) return '敷衍应付';
  if (effort <= 0.5) return '正常应对';
  if (effort <= 0.7) return '认真对待';
  if (effort <= 0.9) return '全力以赴';
  return '孤注一掷';
}

/** 投入度滑块步进值 */
export function getEffortSteps(): number[] {
  return [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0];
}

/** ISO 时间 → 短格式 */
export function formatTime(isoString: string): string {
  return isoString.slice(0, 16).replace('T', ' ');
}

/** 学校等级键 → 中文 */
export function formatSchoolTier(tier: string): string {
  return SCHOOL_TIERS[tier]?.label || tier;
}

/** 背景键 → 中文 */
export function formatBackgroundName(key: string): string {
  const map: Record<string, string> = {
    wealthy: '富裕家庭',
    middle: '中产家庭',
    working: '工薪家庭',
    rural: '农村家庭',
    hardship: '困境家庭',
  };
  return map[key] || key;
}
