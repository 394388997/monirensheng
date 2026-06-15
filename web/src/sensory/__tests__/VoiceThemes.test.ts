import { describe, it, expect } from 'vitest';
import { resolveTheme, VOICE_THEMES } from '../voice/VoiceThemes';

describe('VOICE_THEMES', () => {
  it('pitch 在 0.5-1.5 范围内', () => {
    for (const [, t] of Object.entries(VOICE_THEMES)) {
      expect(t.pitch).toBeGreaterThanOrEqual(0.5);
      expect(t.pitch).toBeLessThanOrEqual(1.5);
    }
  });

  it('rate 在 0.5-1.5 范围内', () => {
    for (const [, t] of Object.entries(VOICE_THEMES)) {
      expect(t.rate).toBeGreaterThanOrEqual(0.5);
      expect(t.rate).toBeLessThanOrEqual(1.5);
    }
  });

  it('crisis < default', () => {
    expect(VOICE_THEMES.crisis.pitch).toBeLessThan(VOICE_THEMES.default.pitch);
    expect(VOICE_THEMES.crisis.rate).toBeLessThan(VOICE_THEMES.default.rate);
  });

  it('death < crisis', () => {
    expect(VOICE_THEMES.death.pitch).toBeLessThan(VOICE_THEMES.crisis.pitch);
  });
});

describe('resolveTheme', () => {
  it('最高 W → wealthy', () => {
    const sv = { W: 80, S_val: 50, T: 50, E: 50, I: 50, IQ: 50 };
    expect(resolveTheme('', sv)).toBe('wealthy');
  });

  it('hacker 职业关键词 → hacker', () => {
    const sv = { W: 50, S_val: 50, T: 50, E: 50, I: 50, IQ: 50 };
    expect(resolveTheme('career:programmer:junior', sv)).toBe('hacker');
    expect(resolveTheme('career:engineer:0', sv)).toBe('hacker');
    expect(resolveTheme('career:researcher:0', sv)).toBe('hacker');
  });

  it('wealthy 职业关键词 → wealthy', () => {
    const sv = { W: 50, S_val: 50, T: 50, E: 50, I: 50, IQ: 50 };
    expect(resolveTheme('career:entrepreneur:0', sv)).toBe('wealthy');
    expect(resolveTheme('career:investor:0', sv)).toBe('wealthy');
    expect(resolveTheme('career:ceo:0', sv)).toBe('wealthy');
  });

  it('politician 职业关键词 → politician', () => {
    const sv = { W: 50, S_val: 50, T: 50, E: 50, I: 50, IQ: 50 };
    expect(resolveTheme('career:official:0', sv)).toBe('politician');
    expect(resolveTheme('career:lawyer:0', sv)).toBe('politician');
  });

  it('student → student', () => {
    const sv = { W: 50, S_val: 50, T: 50, E: 50, I: 50, IQ: 50 };
    expect(resolveTheme('career:student:0', sv)).toBe('student');
  });

  it('artist → artist', () => {
    const sv = { W: 50, S_val: 50, T: 50, E: 50, I: 50, IQ: 50 };
    expect(resolveTheme('career:actor:0', sv)).toBe('artist');
    expect(resolveTheme('career:singer:0', sv)).toBe('artist');
  });

  it('worker → worker', () => {
    const sv = { W: 50, S_val: 50, T: 50, E: 50, I: 50, IQ: 50 };
    expect(resolveTheme('career:worker:0', sv)).toBe('worker');
    expect(resolveTheme('career:farmer:0', sv)).toBe('worker');
    expect(resolveTheme('career:waiter:0', sv)).toBe('worker');
  });

  it('无可识别关键词时回到属性推理', () => {
    // careerLevel 有内容但无任何关键词匹配
    const sv = { W: 80, S_val: 50, T: 50, E: 50, I: 50, IQ: 50 };
    // unknown_career 不匹配任何关键词 → 回到属性推理 → W最高 → wealthy
    const result = resolveTheme('career:unknown_role:0', sv);
    // Should fall through to attribute-based resolution
    expect(result).toBe('wealthy');
  });
});
