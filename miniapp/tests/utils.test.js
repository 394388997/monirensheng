/**
 * utils 单元测试
 *
 * 覆盖 format.js 和 constants.js 中所有纯函数
 * 可独立运行：npx jest tests/utils.test.js
 */

require('./setup');

// 动态加载工具模块（兼容 ESM + CJS）
let format, constants;

beforeAll(() => {
  // 模拟小程序环境下的模块加载
  // 由于 mini-program 构建系统处理 ESM，这里直接测试函数逻辑
  format = require('../utils/format');
  constants = require('../utils/constants');
});

// ============================================================
// format.js
// ============================================================

describe('formatPercent', () => {
  it('将 0-1 的比率转为百分比字符串', () => {
    expect(format.formatPercent(0.72)).toBe('72%');
    expect(format.formatPercent(0.0)).toBe('0%');
    expect(format.formatPercent(1.0)).toBe('100%');
    expect(format.formatPercent(0.333)).toBe('33%');
  });

  it('处理边界值和异常输入', () => {
    expect(format.formatPercent(null)).toBe('--%');
    expect(format.formatPercent(undefined)).toBe('--%');
    expect(format.formatPercent(NaN)).toBe('--%');
    expect(format.formatPercent(-0.1)).toBe('-10%');
  });
});

describe('getRateColor & getRateColorHex', () => {
  it('>=70% 返回绿色', () => {
    expect(format.getRateColor(0.7)).toBe('color-green');
    expect(format.getRateColor(0.85)).toBe('color-green');
    expect(format.getRateColor(1.0)).toBe('color-green');
    expect(format.getRateColorHex(0.7)).toBe('#66bb6a');
  });

  it('40%-70% 返回黄色', () => {
    expect(format.getRateColor(0.4)).toBe('color-yellow');
    expect(format.getRateColor(0.55)).toBe('color-yellow');
    expect(format.getRateColor(0.69)).toBe('color-yellow');
    expect(format.getRateColorHex(0.5)).toBe('#ffa726');
  });

  it('<40% 返回红色', () => {
    expect(format.getRateColor(0.39)).toBe('color-red');
    expect(format.getRateColor(0.1)).toBe('color-red');
    expect(format.getRateColor(0)).toBe('color-red');
    expect(format.getRateColorHex(0.1)).toBe('#ef5350');
  });
});

describe('getRiskColor', () => {
  it('映射风险等级到对应颜色', () => {
    expect(format.getRiskColor('low')).toBe('#66bb6a');
    expect(format.getRiskColor('medium')).toBe('#ffa726');
    expect(format.getRiskColor('high')).toBe('#ef5350');
  });

  it('未知等级返回默认灰色', () => {
    expect(format.getRiskColor('unknown')).toBe('#a0a0b0');
    expect(format.getRiskColor(null)).toBe('#a0a0b0');
  });
});

describe('formatAge', () => {
  it('格式化年龄保留1位小数', () => {
    expect(format.formatAge(18.0)).toBe('18.0');
    expect(format.formatAge(32.45)).toBe('32.5'); // toFixed rounds
    expect(format.formatAge(61.2)).toBe('61.2');
  });

  it('异常输入返回占位符', () => {
    expect(format.formatAge(null)).toBe('--');
    expect(format.formatAge(undefined)).toBe('--');
    expect(format.formatAge(NaN)).toBe('--');
  });
});

describe('formatDelta', () => {
  it('正数带+号', () => {
    expect(format.formatDelta(12.0)).toBe('+12.0');
    expect(format.formatDelta(5)).toBe('+5.0');
  });

  it('负数自带-号', () => {
    expect(format.formatDelta(-8.4)).toBe('-8.4');
    expect(format.formatDelta(-3)).toBe('-3.0');
  });

  it('零不带符号', () => {
    expect(format.formatDelta(0)).toBe('0');
  });

  it('异常输入', () => {
    expect(format.formatDelta(null)).toBe('--');
    expect(format.formatDelta(NaN)).toBe('--');
  });
});

describe('formatDeltaWithLabel', () => {
  it('返回带 icon 和维度名的格式化变化', () => {
    const result = format.formatDeltaWithLabel('W', 8.0);
    expect(result).toContain('💰');
    expect(result).toContain('财富');
    expect(result).toContain('+8.0');
  });

  it('零值返回空字符串', () => {
    expect(format.formatDeltaWithLabel('W', 0)).toBe('');
    expect(format.formatDeltaWithLabel('S_val', 0)).toBe('');
  });

  it('异常输入返回空', () => {
    expect(format.formatDeltaWithLabel('X', null)).toBe('');
    expect(format.formatDeltaWithLabel('X', NaN)).toBe('');
  });
});

describe('formatEffort', () => {
  it('根据投入度返回描述文字', () => {
    expect(format.formatEffort(0.05)).toBe('敷衍应付');
    expect(format.formatEffort(0.1)).toBe('敷衍应付');
    expect(format.formatEffort(0.2)).toBe('略微分心');
    expect(format.formatEffort(0.3)).toBe('略微分心');
    expect(format.formatEffort(0.5)).toBe('正常应对');
    expect(format.formatEffort(0.7)).toBe('认真对待');
    expect(format.formatEffort(0.9)).toBe('全力以赴');
    expect(format.formatEffort(1.0)).toBe('孤注一掷');
  });
});

describe('getEffortSteps', () => {
  it('返回 0.1 到 1.0 的 10 个刻度', () => {
    const steps = format.getEffortSteps();
    expect(steps).toHaveLength(10);
    expect(steps[0]).toBe(0.1);
    expect(steps[9]).toBe(1.0);
    expect(steps[4]).toBe(0.5);
  });
});

describe('formatSchoolTier', () => {
  it('映射学校档次到中文名', () => {
    expect(format.formatSchoolTier('985')).toBe('985 工程大学');
    expect(format.formatSchoolTier('211')).toBe('211 工程大学');
    expect(format.formatSchoolTier('first_tier')).toBe('一本院校');
    expect(format.formatSchoolTier('second_tier')).toBe('二本院校');
    expect(format.formatSchoolTier('vocational')).toBe('专科院校');
  });

  it('未知档次返回原值', () => {
    expect(format.formatSchoolTier('custom')).toBe('custom');
    expect(format.formatSchoolTier(null)).toBe('未知');
  });
});

describe('formatBackgroundName', () => {
  it('映射家庭背景 key 到显示名', () => {
    expect(format.formatBackgroundName('wealthy')).toBe('富裕家庭');
    expect(format.formatBackgroundName('middle')).toBe('中产家庭');
    expect(format.formatBackgroundName('working')).toBe('工薪家庭');
    expect(format.formatBackgroundName('rural')).toBe('农村家庭');
    expect(format.formatBackgroundName('hardship')).toBe('困难家庭');
  });
});

describe('formatTime', () => {
  it('格式化 ISO 时间戳为简短格式', () => {
    const result = format.formatTime('2026-06-01T12:30:00');
    expect(result).toMatch(/^\d{2}-\d{2} \d{2}:\d{2}$/);
  });

  it('空输入返回空字符串', () => {
    expect(format.formatTime('')).toBe('');
    expect(format.formatTime(null)).toBe('');
  });
});

// ============================================================
// constants.js
// ============================================================

describe('Constants', () => {
  it('INTENT 包含所有 5 种意图', () => {
    expect(constants.INTENT.CAREER).toBe('💼 搏杀场');
    expect(constants.INTENT.FAMILY).toBe('🏠 避风港');
    expect(constants.INTENT.SELF).toBe('🌌 自留地');
    expect(constants.INTENT.RANDOM).toBe('🎲 随波流');
    expect(constants.INTENT.PROMOTION).toBe('📈 晋升积累');
  });

  it('INTENT_LIST 有 5 项', () => {
    expect(constants.INTENT_LIST).toHaveLength(5);
    expect(constants.INTENT_LIST[0].key).toBe('CAREER');
  });

  it('PRESETS 包含初始家庭设定', () => {
    // (v4) FAMILY_BACKGROUNDS 重构为 PRESETS 对象
    const presets = constants.PRESETS;
    expect(presets).toBeTruthy();
    const keys = Object.keys(presets);
    expect(keys.length).toBeGreaterThanOrEqual(5);
    // 验证包含主流背景
    expect(presets.middle).toBeTruthy();
    expect(presets.middle.W).toBeGreaterThan(0);
    expect(presets.middle.S_val).toBeGreaterThan(0);
  });

  it('DIMENSIONS 包含五维基础维度', () => {
    const dims = constants.DIMENSIONS;
    expect(dims).toBeTruthy();
    expect(dims.length).toBeGreaterThanOrEqual(5);
    // 前5个必须是五维
    const keys = dims.slice(0, 5).map(d => d.key);
    expect(keys).toEqual(['W', 'S_val', 'T', 'E', 'I']);
  });

  it('RISK_LABEL 映射 3 个风险等级', () => {
    expect(constants.RISK_LABEL.low).toContain('低风险');
    expect(constants.RISK_LABEL.medium).toContain('中风险');
    expect(constants.RISK_LABEL.high).toContain('高风险');
  });

  it('REDLINE 定义了正确的阈值', () => {
    expect(constants.REDLINE.W_CRITICAL).toBe(10);
    expect(constants.REDLINE.I_CRITICAL).toBe(15);
    expect(constants.REDLINE.GAMEOVER_W).toBe(5);
  });

  it('SCHOOL_TIERS 定义了 5 个学校档次', () => {
    expect(Object.keys(constants.SCHOOL_TIERS)).toHaveLength(5);
    expect(constants.SCHOOL_TIERS['985'].label).toContain('985');
    expect(constants.SCHOOL_TIERS['985'].color).toBe('#ffd54f');
  });
});
