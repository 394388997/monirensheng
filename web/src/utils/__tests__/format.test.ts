import { describe, it, expect } from 'vitest';
import { formatPercent, getRateColorHex, formatDelta, formatEffort, formatDeltaWithLabel } from '../format';

describe('formatPercent', () => {
  it('0.72 → "72%"', () => expect(formatPercent(0.72)).toBe('72%'));
  it('0 → "0%"', () => expect(formatPercent(0)).toBe('0%'));
  it('1.0 → "100%"', () => expect(formatPercent(1.0)).toBe('100%'));
});

describe('getRateColorHex', () => {
  it('>=0.7 → green', () => expect(getRateColorHex(0.8)).toBe('#66bb6a'));
  it('>=0.4 → orange', () => expect(getRateColorHex(0.5)).toBe('#ffa726'));
  it('<0.4 → red', () => expect(getRateColorHex(0.1)).toBe('#ef5350'));
});

describe('formatDelta', () => {
  it('+5.2', () => expect(formatDelta(5.2)).toBe('+5.2'));
  it('-3.1', () => expect(formatDelta(-3.1)).toBe('-3.1'));
  it('0', () => expect(formatDelta(0)).toBe('+0.0'));
});

describe('formatEffort', () => {
  it('0.2 → 敷衍应付', () => expect(formatEffort(0.2)).toBe('敷衍应付'));
  it('0.5 → 正常应对', () => expect(formatEffort(0.5)).toBe('正常应对'));
  it('0.8 → 全力以赴', () => expect(formatEffort(0.8)).toBe('全力以赴'));
  it('1.0 → 孤注一掷', () => expect(formatEffort(1.0)).toBe('孤注一掷'));
});

describe('formatDeltaWithLabel', () => {
  it('W +5.0 → 💰 财富 +5.0', () => {
    expect(formatDeltaWithLabel('W', 5.0)).toContain('💰');
    expect(formatDeltaWithLabel('W', 5.0)).toContain('财富');
    expect(formatDeltaWithLabel('W', 5.0)).toContain('+5.0');
  });
});
