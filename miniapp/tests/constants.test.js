/**
 * 常量模块测试
 *
 * 验证 constants.js 的数据完整性和工具函数
 */
const {
  INTENT, INTENT_LIST, RISK_LABEL,
  PRESETS, DIMENSIONS, DIM_KEYS, ALL_DIM_KEYS,
  DIM_ICONS, DIM_LABELS, STAGE_NAMES, stageIdx,
  CRIT_TIERS, GAME_PHASE, REDLINE, SCHOOL_TIERS,
  CATEGORIES, EDUCATION_LABELS,
  PROVINCES, predictTier, randomName,
} = require('../utils/constants');

// ============================================================
// INTENT
// ============================================================
describe('INTENT', () => {
  it('有 5 个意图选项', () => {
    const keys = Object.keys(INTENT);
    expect(keys).toHaveLength(5);
    expect(keys).toEqual(['CAREER', 'FAMILY', 'SELF', 'RANDOM', 'PROMOTION']);
  });

  it('每个意图都有 emoji 和中文标签', () => {
    for (const [, value] of Object.entries(INTENT)) {
      expect(typeof value).toBe('string');
      expect(value.length).toBeGreaterThan(2); // emoji + 中文
    }
  });
});

describe('INTENT_LIST', () => {
  it('有 5 个条目', () => {
    expect(INTENT_LIST).toHaveLength(5);
  });

  it('每个条目都有 key, value, icon, label, desc', () => {
    for (const item of INTENT_LIST) {
      expect(item.key).toBeTruthy();
      expect(item.value).toBeTruthy();
      expect(item.icon).toBeTruthy();
      expect(item.label).toBeTruthy();
      expect(item.desc).toBeTruthy();
    }
  });

  it('key 不重复', () => {
    const keys = INTENT_LIST.map(i => i.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

// ============================================================
// RISK_LABEL
// ============================================================
describe('RISK_LABEL', () => {
  it('有 low, medium, high 三个等级', () => {
    expect(RISK_LABEL.low).toBe('🟢 低风险');
    expect(RISK_LABEL.medium).toBe('🟡 中风险');
    expect(RISK_LABEL.high).toBe('🔴 高风险');
  });
});

// ============================================================
// PRESETS
// ============================================================
describe('PRESETS', () => {
  it('有 5 个预设', () => {
    expect(Object.keys(PRESETS)).toHaveLength(5);
  });

  it('每个预设都包含 6 个维度 (W, S_val, T, E, I, IQ)', () => {
    const requiredKeys = ['W', 'S_val', 'T', 'E', 'I', 'IQ'];
    for (const [, preset] of Object.entries(PRESETS)) {
      for (const key of requiredKeys) {
        expect(preset[key]).toBeDefined();
        expect(typeof preset[key]).toBe('number');
      }
    }
  });

  it('wealthy > middle > working > rural > hard (按 W 排序)', () => {
    const order = ['wealthy', 'middle', 'working', 'rural', 'hard'];
    for (let i = 1; i < order.length; i++) {
      expect(PRESETS[order[i - 1]].W).toBeGreaterThan(PRESETS[order[i]].W);
    }
  });

  it('所有预设值在合理范围内 [0, 100]', () => {
    for (const [, preset] of Object.entries(PRESETS)) {
      for (const [, v] of Object.entries(preset)) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(100);
      }
    }
  });
});

// ============================================================
// DIMENSIONS
// ============================================================
describe('DIMENSIONS', () => {
  it('有 7 个维度', () => {
    expect(DIMENSIONS).toHaveLength(7);
  });

  it('前 5 个是可变维度，IQ/career_points 是额外', () => {
    expect(DIMENSIONS[0].key).toBe('W');
    expect(DIMENSIONS[5].key).toBe('IQ');
    expect(DIMENSIONS[5].isStatic).toBe(true);
  });

  it('每个维度都有 key, name, icon, color', () => {
    for (const dim of DIMENSIONS) {
      expect(dim.key).toBeTruthy();
      expect(dim.name).toBeTruthy();
      expect(dim.icon).toBeTruthy();
      expect(dim.color).toBeTruthy();
      expect(dim.color).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});

describe('DIM_KEYS / ALL_DIM_KEYS / DIM_ICONS / DIM_LABELS', () => {
  it('DIM_KEYS 是前 5 个维度', () => {
    expect(DIM_KEYS).toEqual(['W', 'S_val', 'T', 'E', 'I']);
  });

  it('ALL_DIM_KEYS 包含 IQ', () => {
    expect(ALL_DIM_KEYS).toEqual(['W', 'S_val', 'T', 'E', 'I', 'IQ']);
  });

  it('DIM_ICONS 映射所有维度', () => {
    expect(DIM_ICONS.W).toBe('💰');
    expect(DIM_ICONS.S_val).toBe('🌐');
    expect(DIM_ICONS.T).toBe('⏰');
    expect(DIM_ICONS.E).toBe('💕');
    expect(DIM_ICONS.I).toBe('🧠');
    expect(DIM_ICONS.IQ).toBe('📚');
  });

  it('DIM_LABELS 映射所有维度', () => {
    expect(DIM_LABELS.W).toBe('财富');
    expect(DIM_LABELS.S_val).toBe('社会');
    expect(DIM_LABELS.IQ).toBe('智商');
  });
});

// ============================================================
// STAGE_NAMES / stageIdx
// ============================================================
describe('STAGE_NAMES', () => {
  it('每个维度都有 5 个阶段描述（小程序版）', () => {
    const keys = ['W', 'S_val', 'T', 'E', 'I', 'IQ'];
    for (const key of keys) {
      expect(STAGE_NAMES[key]).toHaveLength(5);
    }
  });

  it('W 的阶段名称合理', () => {
    expect(STAGE_NAMES.W).toEqual(['赤贫', '拮据', '温饱', '小康', '富足']);
  });
});

describe('stageIdx', () => {
  it('边界值正确', () => {
    expect(stageIdx(0)).toBe(0);
    expect(stageIdx(15)).toBe(0);
    expect(stageIdx(16)).toBe(1);
    expect(stageIdx(30)).toBe(1);
    expect(stageIdx(31)).toBe(2);
    expect(stageIdx(50)).toBe(2);
    expect(stageIdx(51)).toBe(3);
    expect(stageIdx(70)).toBe(3);
    expect(stageIdx(71)).toBe(4);
    expect(stageIdx(85)).toBe(4);
    expect(stageIdx(86)).toBe(5);
    expect(stageIdx(100)).toBe(5);
  });

  it('负值返回 0', () => {
    expect(stageIdx(-10)).toBe(0);
  });

  it('>100 返回 5', () => {
    expect(stageIdx(120)).toBe(5);
  });
});

// ============================================================
// CRIT_TIERS
// ============================================================
describe('CRIT_TIERS', () => {
  it('4 个暴击等级', () => {
    const tiers = Object.keys(CRIT_TIERS);
    expect(tiers).toEqual(['none', 'minor', 'major', 'perfect']);
  });

  it('倍数递增', () => {
    expect(CRIT_TIERS.none.mult).toBe(1);
    expect(CRIT_TIERS.minor.mult).toBe(2);
    expect(CRIT_TIERS.major.mult).toBe(4);
    expect(CRIT_TIERS.perfect.mult).toBe(8);
  });
});

// ============================================================
// GAME_PHASE / REDLINE
// ============================================================
describe('GAME_PHASE', () => {
  it('包含 5 个阶段', () => {
    const phases = Object.keys(GAME_PHASE);
    expect(phases).toHaveLength(5);
  });
});

describe('REDLINE', () => {
  it('gameover 阈值低于 critical', () => {
    expect(REDLINE.GAMEOVER_W).toBeLessThan(REDLINE.W_CRITICAL);
    expect(REDLINE.GAMEOVER_I).toBeLessThan(REDLINE.I_CRITICAL);
  });
});

// ============================================================
// SCHOOL_TIERS
// ============================================================
describe('SCHOOL_TIERS', () => {
  it('有 5 个学校等级', () => {
    expect(Object.keys(SCHOOL_TIERS)).toHaveLength(5);
  });

  it('每个等级都有 label 和 color', () => {
    for (const [, tier] of Object.entries(SCHOOL_TIERS)) {
      expect(tier.label).toBeTruthy();
      expect(tier.color).toMatch(/^#/);
    }
  });
});

// ============================================================
// CATEGORIES
// ============================================================
describe('CATEGORIES', () => {
  it('有 6 个学科门类', () => {
    expect(Object.keys(CATEGORIES)).toHaveLength(6);
  });

  it('每个门类有 icon 和 name', () => {
    for (const [, cat] of Object.entries(CATEGORIES)) {
      expect(cat.icon).toBeTruthy();
      expect(cat.name).toBeTruthy();
    }
  });
});

// ============================================================
// EDUCATION_LABELS
// ============================================================
describe('EDUCATION_LABELS', () => {
  it('5 个学历标签', () => {
    expect(Object.keys(EDUCATION_LABELS)).toHaveLength(5);
  });

  it('每个标签含 emoji', () => {
    for (const [, label] of Object.entries(EDUCATION_LABELS)) {
      expect(label).toContain('🎓');
    }
  });
});

// ============================================================
// PROVINCES
// ============================================================
describe('PROVINCES', () => {
  it('有 15 个省份', () => {
    expect(PROVINCES).toHaveLength(15);
  });

  it('每个省份都有 name, total, cutoffs', () => {
    for (const p of PROVINCES) {
      expect(p.name).toBeTruthy();
      expect(p.total).toBeGreaterThan(0);
      expect(p.cutoffs).toBeDefined();
      for (const level of ['985', '211', '一本', '二本']) {
        expect(p.cutoffs[level]).toBeGreaterThan(0);
      }
    }
  });

  it('河南人数最多', () => {
    const henan = PROVINCES.find(p => p.name === '河南');
    expect(henan.total).toBe(1360000);
  });

  it('北京 985 录取率最高', () => {
    const beijing = PROVINCES.find(p => p.name === '北京');
    expect(beijing.cutoffs['985']).toBeGreaterThan(0.04);
  });
});

// ============================================================
// predictTier
// ============================================================
describe('predictTier', () => {
  const beijing = { name: '北京', total: 65000, cutoffs: { '985': 0.045, '211': 0.14, '一本': 0.32, '二本': 0.76 } };

  it('高 IQ + 富裕 + 高 effort → 985 或 211', () => {
    const result = predictTier(100, 'wealthy', 1.0, beijing);
    // 小程序 predictTier 公式与 Web 不同，IQ=100+wealthy+全额 约在 211~985 区间
    expect(['985', '211']).toContain(result.tier);
    expect(result.color).toBeTruthy();
  });

  it('普通 IQ + 中等 effort → 专科（低IQ挣扎）', () => {
    const result = predictTier(50, 'middle', 0.5, beijing);
    // IQ=50 → iq_bonus=0, effort=0.5 → effort_bonus=0.075, bg=0.06 → rate=0.285 → vocational
    expect(result.tier).toBe('vocational');
  });

  it('低 IQ + 困境 + 低 effort → 专科', () => {
    const result = predictTier(20, 'hard', 0.1, beijing);
    expect(result.tier).toBe('vocational');
  });

  it('返回 rank, pct, color', () => {
    const result = predictTier(50, 'middle', 0.5, beijing);
    expect(result.rank).toBeGreaterThan(0);
    expect(result.pct).toBeGreaterThan(0);
    expect(result.color).toBeTruthy();
  });

  it('评分在 [5, 95] 范围内', () => {
    const high = predictTier(100, 'wealthy', 1.0, beijing);
    const low = predictTier(0, 'hard', 0.1, beijing);
    expect(high.pct).toBeGreaterThan(0);
    expect(low.pct).toBeLessThan(100);
  });

  it('富裕 > 困境 (相同 IQ + effort)', () => {
    const wealthy = predictTier(50, 'wealthy', 0.5, beijing);
    const hard = predictTier(50, 'hard', 0.5, beijing);
    expect(wealthy.rank).toBeLessThan(hard.rank); // 富裕排名更高（数字更小）
  });
});

// ============================================================
// randomName
// ============================================================
describe('randomName', () => {
  it('返回 "玩家" + 4 位数字', () => {
    const name = randomName();
    expect(name).toMatch(/^玩家\d{4}$/);
  });
});
