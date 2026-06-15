import { describe, it, expect } from 'vitest';
import { SENSORY_RULES, type SensoryRule } from '../sensoryMap';

describe('SENSORY_RULES', () => {
  it('所有规则都有 triggers', () => {
    for (const rule of SENSORY_RULES) {
      expect(rule.triggers.length).toBeGreaterThan(0);
    }
  });

  it('每个规则至少有一个 textContains 或 componentMount', () => {
    for (const rule of SENSORY_RULES) {
      const hasText = rule.triggers.some((t) => t.textContains && t.textContains.length > 0);
      const hasMount = rule.triggers.some((t) => t.componentMount && t.componentMount.length > 0);
      expect(hasText || hasMount).toBe(true);
    }
  });

  it('P0 语音规则 ≤ 5 条（克制策略）', () => {
    const voiceRules = SENSORY_RULES.filter((r) => r.voice && r.voice.source !== 'none');
    expect(voiceRules.length).toBeLessThanOrEqual(5);
  });

  it('所有规则 priority 合法', () => {
    for (const rule of SENSORY_RULES) {
      expect([0, 1, 2]).toContain(rule.priority);
    }
  });

  it('voice 配置的规则都有 theme', () => {
    for (const rule of SENSORY_RULES) {
      if (rule.voice && rule.voice.source !== 'none') {
        expect(rule.voice.theme).toBeDefined();
      }
    }
  });

  it('animation 配置的规则 duration ≥ 0', () => {
    for (const rule of SENSORY_RULES) {
      if (rule.animation) {
        for (const a of rule.animation) {
          expect(a.duration).toBeGreaterThanOrEqual(0);
          expect(a.type).toBeTruthy();
        }
      }
    }
  });

  it('textContains 关键词长度 ≥ 3', () => {
    for (const rule of SENSORY_RULES) {
      for (const t of rule.triggers) {
        if (t.textContains) {
          for (const kw of t.textContains) {
            expect(kw.length).toBeGreaterThanOrEqual(3);
          }
        }
      }
    }
  });

  it('无重复 componentMount', () => {
    const mounts = new Set<string>();
    for (const rule of SENSORY_RULES) {
      for (const t of rule.triggers) {
        if (t.componentMount) {
          for (const m of t.componentMount) {
            expect(mounts.has(m)).toBe(false);
            mounts.add(m);
          }
        }
      }
    }
  });

  it('暴击规则：完美暴击优先于普通暴击', () => {
    const perfectIdx = SENSORY_RULES.findIndex((r) =>
      r.triggers.some((t) => t.textContains?.includes('完美暴击！')),
    );
    const normalIdx = SENSORY_RULES.findIndex((r) =>
      r.triggers.some((t) => t.textContains?.includes('暴击！')),
    );
    expect(perfectIdx).toBeLessThan(normalIdx);
  });
});
