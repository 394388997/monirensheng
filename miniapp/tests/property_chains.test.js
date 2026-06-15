/**
 * property_chains 单元测试
 *
 * 测试 FAMILY_CHAIN / HOUSING_CHAIN / VEHICLE_CHAIN 数据完整性
 * 和 findCurrentState / wealthLabel 工具函数。
 */

const {
  FAMILY_CHAIN,
  HOUSING_CHAIN,
  VEHICLE_CHAIN,
  ALL_CHAINS,
  findCurrentState,
  wealthLabel,
} = require('../utils/property_chains');

// ============================================================
// FAMILY_CHAIN
// ============================================================
describe('FAMILY_CHAIN', () => {
  it('有 7 个状态: single→dating→married→pregnant→has_infant→has_toddler→has_child_elementary', () => {
    const ids = FAMILY_CHAIN.states.map((s) => s.id);
    expect(ids).toEqual([
      'single', 'dating', 'married', 'pregnant',
      'has_infant', 'has_toddler', 'has_child_elementary',
    ]);
  });

  it('每个状态都有 events 数组', () => {
    FAMILY_CHAIN.states.forEach((s) => {
      expect(Array.isArray(s.events)).toBe(true);
      expect(s.events.length).toBeGreaterThan(0);
    });
  });

  it('所有事件的 eid 都以 evt_prop_family_ 开头', () => {
    FAMILY_CHAIN.states.forEach((s) => {
      s.events.forEach((e) => {
        expect(e.eid).toMatch(/^evt_prop_family_/);
      });
    });
  });

  it('isTransition 为 true 的事件有 nextLabel', () => {
    FAMILY_CHAIN.states.forEach((s) => {
      s.events.forEach((e) => {
        if (e.isTransition) {
          expect(e.nextLabel).toBeTruthy();
        }
      });
    });
  });

  it('next[] 数组中的状态都在 states 中', () => {
    const ids = new Set(FAMILY_CHAIN.states.map((s) => s.id));
    FAMILY_CHAIN.states.forEach((s) => {
      s.next.forEach((n) => {
        expect(ids.has(n)).toBe(true);
      });
    });
  });

  it('parentEvents 有 6 个父母事件', () => {
    expect(Array.isArray(FAMILY_CHAIN.parentEvents)).toBe(true);
    expect(FAMILY_CHAIN.parentEvents.length).toBe(6);
  });

  it('parentEvents 所有 eid 都以 evt_prop_family_ 开头', () => {
    FAMILY_CHAIN.parentEvents.forEach((e) => {
      expect(e.eid).toMatch(/^evt_prop_family_/);
    });
  });
});

// ============================================================
// HOUSING_CHAIN
// ============================================================
describe('HOUSING_CHAIN', () => {
  it('有 4 个状态: renting→has_apartment→has_house→has_villa', () => {
    const ids = HOUSING_CHAIN.states.map((s) => s.id);
    expect(ids).toEqual(['renting', 'has_apartment', 'has_house', 'has_villa']);
  });

  it('每个状态 tag 不为空（起始状态 renting 除外）', () => {
    HOUSING_CHAIN.states.forEach((s) => {
      if (s.id === 'renting') return; // 初始状态 tag 可为空? No, renting has tag:'renting'
      expect(s.tag).toBeTruthy();
    });
  });

  it('所有事件的 eid 都以 evt_prop_house_ 开头', () => {
    HOUSING_CHAIN.states.forEach((s) => {
      s.events.forEach((e) => {
        expect(e.eid).toMatch(/^evt_prop_house_/);
      });
    });
  });

  it('有双向状态转换（升/降级）', () => {
    const ids = HOUSING_CHAIN.states.map((s) => s.id);
    // has_apartment 可以回到 renting
    const apt = HOUSING_CHAIN.states.find((s) => s.id === 'has_apartment');
    expect(apt.next).toContain('has_house');
    expect(apt.next).toContain('renting');
    // has_house 可以回到 has_apartment
    const house = HOUSING_CHAIN.states.find((s) => s.id === 'has_house');
    expect(house.next).toContain('has_villa');
    expect(house.next).toContain('has_apartment');
  });
});

// ============================================================
// VEHICLE_CHAIN
// ============================================================
describe('VEHICLE_CHAIN', () => {
  it('有 3 个状态: no_car→has_car→has_luxury_car', () => {
    const ids = VEHICLE_CHAIN.states.map((s) => s.id);
    expect(ids).toEqual(['no_car', 'has_car', 'has_luxury_car']);
  });

  it('所有事件的 eid 都以 evt_prop_car_ 开头', () => {
    VEHICLE_CHAIN.states.forEach((s) => {
      s.events.forEach((e) => {
        expect(e.eid).toMatch(/^evt_prop_car_/);
      });
    });
  });

  it('has_car 状态有双向转换', () => {
    const hasCar = VEHICLE_CHAIN.states.find((s) => s.id === 'has_car');
    expect(hasCar.next).toContain('has_luxury_car');
    expect(hasCar.next).toContain('no_car');
  });
});

// ============================================================
// ALL_CHAINS
// ============================================================
describe('ALL_CHAINS', () => {
  it('包含 3 条链', () => {
    expect(ALL_CHAINS.length).toBe(3);
    expect(ALL_CHAINS[0].id).toBe('family');
    expect(ALL_CHAINS[1].id).toBe('housing');
    expect(ALL_CHAINS[2].id).toBe('vehicle');
  });
});

// ============================================================
// findCurrentState
// ============================================================
describe('findCurrentState', () => {
  it('无匹配 tag 时返回链的第一个状态（兜底）', () => {
    const result = findCurrentState(FAMILY_CHAIN, []);
    expect(result).not.toBeNull();
    expect(result.id).toBe('single');
  });

  it('根据 tag 返回匹配的状态', () => {
    const result = findCurrentState(FAMILY_CHAIN, ['married']);
    expect(result).not.toBeNull();
    expect(result.id).toBe('married');
  });

  it('返回最后一个匹配的状态（priority）', () => {
    // 角色同时有 dating 和 married tag — 应返回 married
    const result = findCurrentState(FAMILY_CHAIN, ['dating', 'in_relationship', 'married']);
    expect(result.id).toBe('married');
  });

  it('housing chain - renting tag 返回 renting 状态', () => {
    const result = findCurrentState(HOUSING_CHAIN, ['renting']);
    expect(result.id).toBe('renting');
  });

  it('housing chain - has_villa tag 返回别墅状态', () => {
    const result = findCurrentState(HOUSING_CHAIN, ['has_villa']);
    expect(result.id).toBe('has_villa');
  });

  it('vehicle chain - no_car tag 返回无车状态', () => {
    const result = findCurrentState(VEHICLE_CHAIN, ['no_car']);
    expect(result.id).toBe('no_car');
  });
});

// ============================================================
// wealthLabel
// ============================================================
describe('wealthLabel', () => {
  it('w>=90 → 1000万+', () => { expect(wealthLabel(90)).toBe('1000万+'); });
  it('w>=80 → 500-1000万', () => { expect(wealthLabel(80)).toBe('500-1000万'); });
  it('w>=65 → 200-500万', () => { expect(wealthLabel(65)).toBe('200-500万'); });
  it('w>=50 → 80-200万', () => { expect(wealthLabel(50)).toBe('80-200万'); });
  it('w>=35 → 30-80万', () => { expect(wealthLabel(35)).toBe('30-80万'); });
  it('w>=20 → 10-30万', () => { expect(wealthLabel(20)).toBe('10-30万'); });
  it('w>=10 → 5-10万', () => { expect(wealthLabel(10)).toBe('5-10万'); });
  it('w<10 → <5万', () => { expect(wealthLabel(5)).toBe('<5万'); });
  it('w=0 → <5万', () => { expect(wealthLabel(0)).toBe('<5万'); });
  it('w=100 → 1000万+', () => { expect(wealthLabel(100)).toBe('1000万+'); });
});
