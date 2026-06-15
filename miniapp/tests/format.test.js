/**
 * 格式化工具测试
 *
 * 覆盖 format.js 中所有导出函数
 */
const {
  formatPercent,
  getRateColor,
  getRateColorHex,
  getRiskColor,
  formatAge,
  formatDelta,
  formatDeltaWithLabel,
  formatDeltaList,
  formatEffort,
  getEffortSteps,
  formatTime,
  formatSchoolTier,
  formatBackgroundName,
} = require('../utils/format');

// ============================================================
// formatPercent
// ============================================================
describe('formatPercent', () => {
  it('0.72 → "72%"', () => expect(formatPercent(0.72)).toBe('72%'));
  it('0 → "0%"', () => expect(formatPercent(0)).toBe('0%'));
  it('1.0 → "100%"', () => expect(formatPercent(1.0)).toBe('100%'));
  it('null → "--%"', () => expect(formatPercent(null)).toBe('--%'));
  it('undefined → "--%"', () => expect(formatPercent(undefined)).toBe('--%'));
  it('NaN → "--%"', () => expect(formatPercent(NaN)).toBe('--%'));
  it('0.255 → "26%" (四舍五入)', () => expect(formatPercent(0.255)).toBe('26%'));
  it('0.999 → "100%"', () => expect(formatPercent(0.999)).toBe('100%'));
});

// ============================================================
// getRateColor
// ============================================================
describe('getRateColor', () => {
  it('>=0.7 → "color-green"', () => {
    expect(getRateColor(0.7)).toBe('color-green');
    expect(getRateColor(0.85)).toBe('color-green');
  });
  it('>=0.4 → "color-yellow"', () => {
    expect(getRateColor(0.4)).toBe('color-yellow');
    expect(getRateColor(0.5)).toBe('color-yellow');
  });
  it('<0.4 → "color-red"', () => {
    expect(getRateColor(0.39)).toBe('color-red');
    expect(getRateColor(0.1)).toBe('color-red');
    expect(getRateColor(0)).toBe('color-red');
  });
});

// ============================================================
// getRateColorHex
// ============================================================
describe('getRateColorHex', () => {
  it('>=0.7 → #66bb6a', () => expect(getRateColorHex(0.8)).toBe('#66bb6a'));
  it('>=0.4 → #ffa726', () => expect(getRateColorHex(0.5)).toBe('#ffa726'));
  it('<0.4 → #ef5350', () => expect(getRateColorHex(0.1)).toBe('#ef5350'));
});

// ============================================================
// getRiskColor
// ============================================================
describe('getRiskColor', () => {
  it('low → green', () => expect(getRiskColor('low')).toBe('#66bb6a'));
  it('medium → orange', () => expect(getRiskColor('medium')).toBe('#ffa726'));
  it('high → red', () => expect(getRiskColor('high')).toBe('#ef5350'));
  it('unknown → fallback gray', () => expect(getRiskColor('extreme')).toBe('#a0a0b0'));
  it('empty string → fallback', () => expect(getRiskColor('')).toBe('#a0a0b0'));
});

// ============================================================
// formatAge
// ============================================================
describe('formatAge', () => {
  it('25.456 → "25.5"', () => expect(formatAge(25.456)).toBe('25.5'));
  it('18 → "18.0"', () => expect(formatAge(18)).toBe('18.0'));
  it('null → "--"', () => expect(formatAge(null)).toBe('--'));
  it('undefined → "--"', () => expect(formatAge(undefined)).toBe('--'));
  it('NaN → "--"', () => expect(formatAge(NaN)).toBe('--'));
  it('0 → "0.0"', () => expect(formatAge(0)).toBe('0.0'));
  it('string 数字 → 格式化', () => expect(formatAge('25.5')).toBe('25.5'));
});

// ============================================================
// formatDelta
// ============================================================
describe('formatDelta', () => {
  it('+5.0', () => expect(formatDelta(5.0)).toBe('+5.0'));
  it('-3.1', () => expect(formatDelta(-3.1)).toBe('-3.1'));
  it('0 → "0"', () => expect(formatDelta(0)).toBe('0'));
  it('null → "--"', () => expect(formatDelta(null)).toBe('--'));
  it('undefined → "--"', () => expect(formatDelta(undefined)).toBe('--'));
  it('NaN → "--"', () => expect(formatDelta(NaN)).toBe('--'));
  it('+0.1', () => expect(formatDelta(0.1)).toBe('+0.1'));
  it('-0.1', () => expect(formatDelta(-0.1)).toBe('-0.1'));
  it('12.345 → "+12.3"', () => expect(formatDelta(12.345)).toBe('+12.3'));
});

// ============================================================
// formatDeltaWithLabel
// ============================================================
describe('formatDeltaWithLabel', () => {
  it('W +5.0 → "💰 财富 +5.0"', () => {
    const result = formatDeltaWithLabel('W', 5.0);
    expect(result).toContain('💰');
    expect(result).toContain('财富');
    expect(result).toContain('+5.0');
  });

  it('null/undefined/0 → 返回空字符串', () => {
    expect(formatDeltaWithLabel('W', null)).toBe('');
    expect(formatDeltaWithLabel('W', undefined)).toBe('');
    expect(formatDeltaWithLabel('W', 0)).toBe('');
  });

  it('未知维度键 → 使用键名', () => {
    const result = formatDeltaWithLabel('XYZ', 3);
    expect(result).toContain('XYZ');
    expect(result).toContain('+3.0');
  });

  it('S_val → 🌐', () => {
    const result = formatDeltaWithLabel('S_val', 5);
    expect(result).toContain('🌐');
  });
});

// ============================================================
// formatDeltaList
// ============================================================
describe('formatDeltaList', () => {
  it('{W:10, S_val:5} → 拼接字符串', () => {
    const result = formatDeltaList({ W: 10, S_val: 5 });
    expect(result).toContain('财富');
    expect(result).toContain('社会');
  });

  it('过滤掉 0 值的维度', () => {
    const result = formatDeltaList({ W: 10, S_val: 0, T: 5 });
    expect(result).toContain('财富');
    expect(result).toContain('时间');
    expect(result).not.toContain('社会');
  });

  it('null → ""', () => {
    expect(formatDeltaList(null)).toBe('');
  });

  it('undefined → ""', () => {
    expect(formatDeltaList(undefined)).toBe('');
  });

  it('全部为 0 → ""', () => {
    expect(formatDeltaList({ W: 0, E: 0 })).toBe('');
  });
});

// ============================================================
// formatEffort
// ============================================================
describe('formatEffort', () => {
  it('0.1 → "敷衍应付"', () => expect(formatEffort(0.1)).toBe('敷衍应付'));
  it('0.2 → "略微分心"', () => expect(formatEffort(0.2)).toBe('略微分心'));
  it('0.3 → "略微分心"', () => expect(formatEffort(0.3)).toBe('略微分心'));
  it('0.4 → "正常应对"', () => expect(formatEffort(0.4)).toBe('正常应对'));
  it('0.5 → "正常应对"', () => expect(formatEffort(0.5)).toBe('正常应对'));
  it('0.6 → "认真对待"', () => expect(formatEffort(0.6)).toBe('认真对待'));
  it('0.7 → "认真对待"', () => expect(formatEffort(0.7)).toBe('认真对待'));
  it('0.8 → "全力以赴"', () => expect(formatEffort(0.8)).toBe('全力以赴'));
  it('0.9 → "全力以赴"', () => expect(formatEffort(0.9)).toBe('全力以赴'));
  it('1.0 → "孤注一掷"', () => expect(formatEffort(1.0)).toBe('孤注一掷'));
});

// ============================================================
// getEffortSteps
// ============================================================
describe('getEffortSteps', () => {
  it('返回 10 个步进值', () => {
    const steps = getEffortSteps();
    expect(steps).toHaveLength(10);
    expect(steps).toEqual([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0]);
  });
});

// ============================================================
// formatTime
// ============================================================
describe('formatTime', () => {
  it('ISO 字符串 → MM-DD HH:mm', () => {
    // 使用固定日期以确保跨时区测试一致性
    const result = formatTime('2025-06-15T14:30:00');
    expect(result).toBeTruthy();
    expect(result).toMatch(/06-15/);
    expect(result).toMatch(/14:30/);
  });

  it('空字符串 → ""', () => {
    expect(formatTime('')).toBe('');
  });

  it('null/undefined → ""', () => {
    expect(formatTime(null)).toBe('');
    expect(formatTime(undefined)).toBe('');
  });
});

// ============================================================
// formatSchoolTier
// ============================================================
describe('formatSchoolTier', () => {
  it('985 → "985 工程大学"', () => expect(formatSchoolTier('985')).toBe('985 工程大学'));
  it('211 → "211 工程大学"', () => expect(formatSchoolTier('211')).toBe('211 工程大学'));
  it('first_tier → "一本院校"', () => expect(formatSchoolTier('first_tier')).toBe('一本院校'));
  it('second_tier → "二本院校"', () => expect(formatSchoolTier('second_tier')).toBe('二本院校'));
  it('vocational → "专科院校"', () => expect(formatSchoolTier('vocational')).toBe('专科院校'));
  it('unknown → 返回原值', () => expect(formatSchoolTier('unknown')).toBe('unknown'));
  it('空 → "未知"', () => expect(formatSchoolTier('')).toBe('未知'));
  it('null → "未知"', () => expect(formatSchoolTier(null)).toBe('未知'));
});

// ============================================================
// formatBackgroundName
// ============================================================
describe('formatBackgroundName', () => {
  it('wealthy → "富裕家庭"', () => expect(formatBackgroundName('wealthy')).toBe('富裕家庭'));
  it('middle → "中产家庭"', () => expect(formatBackgroundName('middle')).toBe('中产家庭'));
  it('working → "工薪家庭"', () => expect(formatBackgroundName('working')).toBe('工薪家庭'));
  it('rural → "农村家庭"', () => expect(formatBackgroundName('rural')).toBe('农村家庭'));
  it('hardship → "困难家庭"', () => expect(formatBackgroundName('hardship')).toBe('困难家庭'));
  it('unknown → 原值', () => expect(formatBackgroundName('rich')).toBe('rich'));
});

// ============================================================
// 边缘情况 & 空值安全
// ============================================================
describe('边缘情况 & 空值安全', () => {
  it('所有函数对 null/undefined 不抛异常', () => {
    // 这些函数都应该安全处理 null/undefined
    expect(() => formatPercent(null)).not.toThrow();
    expect(() => getRateColor(null)).not.toThrow();
    expect(() => formatAge(null)).not.toThrow();
    expect(() => formatDelta(null)).not.toThrow();
    expect(() => formatDeltaWithLabel('W', null)).not.toThrow();
    expect(() => formatDeltaList(null)).not.toThrow();
    expect(() => formatTime(null)).not.toThrow();
    expect(() => formatSchoolTier(null)).not.toThrow();
    expect(() => formatBackgroundName(null)).not.toThrow();
  });
});
