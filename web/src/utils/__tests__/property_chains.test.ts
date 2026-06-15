import { describe, it, expect } from 'vitest';
import {
  wealthLabel,
  findCurrentState,
  FAMILY_CHAIN,
  HOUSING_CHAIN,
  VEHICLE_CHAIN,
  ALL_CHAINS,
} from '../property_chains';
import type { PropertyChain, PropertyState } from '../property_chains';

// ============================================================
// wealthLabel
// ============================================================
describe('wealthLabel', () => {
  it('>=90 → 1000万+', () => expect(wealthLabel(90)).toBe('1000万+'));
  it('>=80 → 500-1000万', () => {
    expect(wealthLabel(80)).toBe('500-1000万');
    expect(wealthLabel(85)).toBe('500-1000万');
  });
  it('>=65 → 200-500万', () => {
    expect(wealthLabel(65)).toBe('200-500万');
    expect(wealthLabel(75)).toBe('200-500万');
  });
  it('>=50 → 80-200万', () => {
    expect(wealthLabel(50)).toBe('80-200万');
    expect(wealthLabel(60)).toBe('80-200万');
  });
  it('>=35 → 30-80万', () => {
    expect(wealthLabel(35)).toBe('30-80万');
    expect(wealthLabel(45)).toBe('30-80万');
  });
  it('>=20 → 10-30万', () => {
    expect(wealthLabel(20)).toBe('10-30万');
    expect(wealthLabel(28)).toBe('10-30万');
  });
  it('>=10 → 5-10万', () => {
    expect(wealthLabel(10)).toBe('5-10万');
    expect(wealthLabel(15)).toBe('5-10万');
  });
  it('<10 → <5万', () => {
    expect(wealthLabel(9)).toBe('<5万');
    expect(wealthLabel(0)).toBe('<5万');
    expect(wealthLabel(-5)).toBe('<5万');
  });
});

// ============================================================
// FAMILY_CHAIN 数据完整性
// ============================================================
describe('FAMILY_CHAIN', () => {
  it('有正确的 id 和 label', () => {
    expect(FAMILY_CHAIN.id).toBe('family');
    expect(FAMILY_CHAIN.label).toBe('家庭');
  });

  it('所有 state 都有必需的字段', () => {
    for (const s of FAMILY_CHAIN.states) {
      expect(s.id).toBeTruthy();
      expect(s.label).toBeTruthy();
      expect(typeof s.icon).toBe('string');
      expect(Array.isArray(s.next)).toBe(true);
      expect(Array.isArray(s.events)).toBe(true);
    }
  });

  it('所有 state 的 next 引用都指向已有 state（或空数组）', () => {
    const ids = new Set(FAMILY_CHAIN.states.map(s => s.id));
    for (const s of FAMILY_CHAIN.states) {
      for (const nextId of s.next) {
        expect(ids.has(nextId)).toBe(true);
      }
    }
  });

  it('state 按生命周期顺序排列', () => {
    const order = FAMILY_CHAIN.states.map(s => s.id);
    expect(order).toEqual([
      'single', 'dating', 'married', 'pregnant',
      'has_infant', 'has_toddler', 'has_child_elementary',
    ]);
  });

  it('每个 state 至少有一个 event', () => {
    for (const s of FAMILY_CHAIN.states) {
      expect(s.events.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('所有 event 都有 eid, name, desc', () => {
    for (const s of FAMILY_CHAIN.states) {
      for (const e of s.events) {
        expect(e.eid).toBeTruthy();
        expect(e.name).toBeTruthy();
        expect(e.desc).toBeTruthy();
      }
    }
  });

  it('parentEvents 至少有 1 个', () => {
    expect(FAMILY_CHAIN.parentEvents!.length).toBeGreaterThanOrEqual(1);
  });

  it('parentEvents 的每个 event 都有必需的字段', () => {
    for (const e of FAMILY_CHAIN.parentEvents!) {
      expect(e.eid).toBeTruthy();
      expect(e.name).toBeTruthy();
      expect(e.risk).toBeTruthy();
    }
  });
});

// ============================================================
// HOUSING_CHAIN 数据完整性
// ============================================================
describe('HOUSING_CHAIN', () => {
  it('有正确的 id 和 label', () => {
    expect(HOUSING_CHAIN.id).toBe('housing');
    expect(HOUSING_CHAIN.label).toBe('房产');
  });

  it('所有 state 按升级顺序排列', () => {
    const order = HOUSING_CHAIN.states.map(s => s.id);
    expect(order).toEqual(['renting', 'has_apartment', 'has_house', 'has_villa']);
  });

  it('next 引用合法', () => {
    const ids = new Set(HOUSING_CHAIN.states.map(s => s.id));
    for (const s of HOUSING_CHAIN.states) {
      for (const nextId of s.next) {
        expect(ids.has(nextId)).toBe(true);
      }
    }
  });

  it('每个 state 都有 events', () => {
    for (const s of HOUSING_CHAIN.states) {
      expect(s.events.length).toBeGreaterThanOrEqual(1);
    }
  });
});

// ============================================================
// VEHICLE_CHAIN 数据完整性
// ============================================================
describe('VEHICLE_CHAIN', () => {
  it('有正确的 id 和 label', () => {
    expect(VEHICLE_CHAIN.id).toBe('vehicle');
    expect(VEHICLE_CHAIN.label).toBe('车辆');
  });

  it('所有 state 按升级顺序排列', () => {
    const order = VEHICLE_CHAIN.states.map(s => s.id);
    expect(order).toEqual(['no_car', 'has_car', 'has_luxury_car']);
  });

  it('next 引用合法', () => {
    const ids = new Set(VEHICLE_CHAIN.states.map(s => s.id));
    for (const s of VEHICLE_CHAIN.states) {
      for (const nextId of s.next) {
        expect(ids.has(nextId)).toBe(true);
      }
    }
  });
});

// ============================================================
// findCurrentState
// ============================================================
describe('findCurrentState', () => {
  it('返回匹配 tag 的 state', () => {
    const result = findCurrentState(FAMILY_CHAIN, ['married']);
    expect(result).not.toBeNull();
    expect(result!.id).toBe('married');
  });

  it('多个 tag 匹配时返回生命周期最高的 state（reverse 遍历）', () => {
    const result = findCurrentState(FAMILY_CHAIN, ['dating', 'married']);
    expect(result).not.toBeNull();
    expect(result!.id).toBe('married'); // married 排在 dating 后面
  });

  it('无匹配 tag 时返回初始 state（第一个）', () => {
    const result = findCurrentState(FAMILY_CHAIN, ['unknown_tag']);
    expect(result).not.toBeNull();
    expect(result!.id).toBe('single'); // 第一个 state
  });

  it('空 tags 数组返回初始 state', () => {
    const result = findCurrentState(FAMILY_CHAIN, []);
    expect(result).not.toBeNull();
    expect(result!.id).toBe('single');
  });

  it('HOUSING_CHAIN 匹配租房', () => {
    const result = findCurrentState(HOUSING_CHAIN, ['renting']);
    expect(result).not.toBeNull();
    expect(result!.id).toBe('renting');
  });

  it('HOUSING_CHAIN 匹配别墅', () => {
    const result = findCurrentState(HOUSING_CHAIN, ['has_villa']);
    expect(result).not.toBeNull();
    expect(result!.id).toBe('has_villa');
  });

  it('VEHICLE_CHAIN 匹配有车', () => {
    const result = findCurrentState(VEHICLE_CHAIN, ['has_car']);
    expect(result).not.toBeNull();
    expect(result!.id).toBe('has_car');
  });

  it('tag 为空字符串的 state 不会被匹配', () => {
    // single state has tag: '' which should not match any tag
    const result = findCurrentState(FAMILY_CHAIN, ['']);
    expect(result).not.toBeNull();
    expect(result!.id).toBe('single'); // fallback to first
  });
});

// ============================================================
// ALL_CHAINS
// ============================================================
describe('ALL_CHAINS', () => {
  it('包含 3 个 property chain', () => {
    expect(ALL_CHAINS).toHaveLength(3);
    expect(ALL_CHAINS[0].id).toBe('family');
    expect(ALL_CHAINS[1].id).toBe('housing');
    expect(ALL_CHAINS[2].id).toBe('vehicle');
  });

  it('每个 chain 都可 findCurrentState', () => {
    for (const chain of ALL_CHAINS) {
      const firstTag = chain.states.find(s => s.tag)?.tag || '';
      const result = findCurrentState(chain, [firstTag]);
      expect(result).not.toBeNull();
    }
  });
});
