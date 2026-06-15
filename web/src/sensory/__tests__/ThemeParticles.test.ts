import { describe, it, expect } from 'vitest';
import { resolveParticleTheme, PARTICLE_THEMES } from '../animation/ThemeParticles';

describe('PARTICLE_THEMES', () => {
  it('所有主题有 primaryColor 和 secondaryColor', () => {
    for (const [, t] of Object.entries(PARTICLE_THEMES)) {
      expect(t.primaryColor).toBeTruthy();
      expect(t.secondaryColor).toBeTruthy();
      expect(t.particleChar).toBeTruthy();
    }
  });

  it('颜色是合法 hex', () => {
    for (const [, t] of Object.entries(PARTICLE_THEMES)) {
      expect(t.primaryColor).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(t.secondaryColor).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });
});

describe('resolveParticleTheme', () => {
  it('已知主题 → 返回对应配置', () => {
    expect(resolveParticleTheme('hacker').primaryColor).toBe('#00FF41');
    expect(resolveParticleTheme('wealthy').primaryColor).toBe('#FFD700');
  });

  it('未知主题 → 返回 default', () => {
    const t = resolveParticleTheme('nonexistent');
    expect(t).toBe(PARTICLE_THEMES.default);
  });
});
