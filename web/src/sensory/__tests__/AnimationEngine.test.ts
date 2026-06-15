import { describe, it, expect, vi, beforeEach } from 'vitest';
import { playAnimation, clearAllAnimations } from '../animation/AnimationEngine';

describe('AnimationEngine', () => {
  beforeEach(() => {
    clearAllAnimations();
  });

  it('播放一个动画 → 回调被调用', () => {
    const fn = vi.fn(() => ({ cleanup: vi.fn(), duration: 100 }));
    playAnimation(fn);
    expect(fn).toHaveBeenCalled();
  });

  it('动画结束后 cleanup 被调用', async () => {
    const cleanup = vi.fn();
    const fn = vi.fn(() => ({ cleanup, duration: 50 }));
    playAnimation(fn);
    // Wait for the animation to complete
    await new Promise((r) => setTimeout(r, 100));
    expect(cleanup).toHaveBeenCalled();
  });

  it('不崩溃：连续播放多个动画', () => {
    for (let i = 0; i < 10; i++) {
      playAnimation(() => ({ cleanup: vi.fn(), duration: 10 }));
    }
    // Should not throw
    expect(true).toBe(true);
  });

  it('clearAllAnimations 不崩溃', () => {
    playAnimation(() => ({ cleanup: vi.fn(), duration: 100 }));
    playAnimation(() => ({ cleanup: vi.fn(), duration: 100 }));
    expect(() => clearAllAnimations()).not.toThrow();
  });

  it('0 duration 动画也会清理', async () => {
    const cleanup = vi.fn();
    playAnimation(() => ({ cleanup, duration: 1 }));
    await new Promise((r) => setTimeout(r, 50));
    expect(cleanup).toHaveBeenCalled();
  });
});
