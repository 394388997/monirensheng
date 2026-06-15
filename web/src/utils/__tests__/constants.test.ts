import { describe, it, expect } from 'vitest';
import { predictTier, stageIdx, type Province } from '../constants';

const beijing: Province = { name: '北京', total: 65000, cutoffs: { '985':0.045, '211':0.14, '一本':0.32, '二本':0.76 }, difficulty: 18, difficultyLabel: '🌿 容易', difficultyColor: '#66bb6a' };
const henan: Province = { name: '河南', total: 1360000, cutoffs: { '985':0.011, '211':0.038, '一本':0.12, '二本':0.36 }, difficulty: 98, difficultyLabel: '🔥🔥🔥 地狱', difficultyColor: '#e53935' };

describe('predictTier (v6 — game-generous formula)', () => {
  // rate = min(0.95, 0.30 + 0.55*sqrt(effort) + bgBonus + (iq-50)*0.0025)

  it('天才+富裕+全力 → 985 (rate=0.95)', () => {
    const r = predictTier(100, 'wealthy', 1.0, beijing);
    expect(r.tier).toBe('985');
    expect(r.rate).toBeCloseTo(0.95, 1);
    expect(r.bgBonus).toBeCloseTo(0.12);
    expect(r.iqBonus).toBeCloseTo(0.125);
  });

  it('高智商+中产+全力 → 985', () => {
    const r = predictTier(80, 'middle', 1.0, henan);
    // rate = 0.30 + 0.55 + 0.06 + 0.075 = 0.985 → cap 0.95
    expect(r.tier).toBe('985');
    expect(r.rate).toBeCloseTo(0.95, 1);
  });

  it('普通+中产+半力 → 一本 (rate≈0.749)', () => {
    const r = predictTier(50, 'middle', 0.5, henan);
    // rate = 0.30 + 0.55*0.707 + 0.06 + 0 = 0.749 → 211 line is 0.75, falls to first_tier
    expect(r.tier).toBe('first_tier');
    expect(r.rate).toBeCloseTo(0.75, 1);
  });

  it('低智+困境+敷衍 → 二本 (rate≈0.42)', () => {
    const r = predictTier(30, 'hard', 0.2, henan);
    // rate = 0.30 + 0.55*0.447 + (-0.08) + (-0.05) = 0.416
    expect(r.tier).toBe('second_tier');
    expect(r.rate).toBeGreaterThan(0.40);
    expect(r.rate).toBeLessThan(0.60);
  });

  it('极低智+困境+最低努力 → 专科 (rate≈0.27)', () => {
    const r = predictTier(0, 'hard', 0.1, henan);
    // rate = 0.30 + 0.55*0.316 + (-0.08) + (-0.125) = 0.269
    expect(r.tier).toBe('vocational');
    expect(r.rate).toBeLessThan(0.40);
  });

  it('rank 随 IQ 单调递增（越高越好 → rank 越小）', () => {
    const r1 = predictTier(90, 'middle', 1.0, beijing);
    const r2 = predictTier(50, 'middle', 1.0, beijing);
    expect(r1.rank).toBeLessThan(r2.rank);
  });

  it('rate 随 effort 单调递增', () => {
    const low = predictTier(50, 'middle', 0.2, beijing);
    const high = predictTier(50, 'middle', 0.8, beijing);
    expect(low.rate).toBeLessThan(high.rate);
  });

  it('富裕 > 困境 在相同 IQ+effort 下', () => {
    const wealthy = predictTier(50, 'wealthy', 0.5, beijing);
    const hard = predictTier(50, 'hard', 0.5, beijing);
    expect(wealthy.rate).toBeGreaterThan(hard.rate);
  });

  it('pct 在 0-100 之间', () => {
    const tests: [number, string, number][] = [
      [100, 'wealthy', 1.0], [50, 'middle', 0.5], [0, 'hard', 0.1],
    ];
    for (const [iq, bg, eff] of tests) {
      const r = predictTier(iq, bg, eff, beijing);
      expect(r.pct).toBeGreaterThan(0);
      expect(r.pct).toBeLessThan(100);
      expect(r.rank).toBeGreaterThan(0);
      expect(r.rank).toBeLessThan(beijing.total);
    }
  });

  it('rate 永远 ≤ 0.95', () => {
    const r = predictTier(100, 'wealthy', 1.0, beijing);
    expect(r.rate).toBeLessThanOrEqual(0.95);
  });
});

describe('stageIdx', () => {
  it('0→0, 15→0, 16→1, 50→2, 85→4, 100→5', () => {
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
});
