import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { startStoreWatcher, stopStoreWatcher } from '../perception/StoreWatcher';

describe('StoreWatcher', () => {
  afterEach(() => {
    stopStoreWatcher();
  });

  it('start/stop 不抛异常', () => {
    // Create a minimal store-like object with subscribe
    const store = {
      getState: () => ({ gameState: { career_level: 'career:student:0' } }),
      subscribe: vi.fn(() => vi.fn()),
    };
    expect(() => startStoreWatcher(store as any, vi.fn())).not.toThrow();
    expect(() => stopStoreWatcher()).not.toThrow();
  });

  it('subscribe 被调用', () => {
    const unsub = vi.fn();
    const store = {
      getState: () => ({ gameState: { career_level: 'career:student:0' } }),
      subscribe: vi.fn(() => unsub),
    };
    startStoreWatcher(store as any, vi.fn());
    expect(store.subscribe).toHaveBeenCalled();
  });

  it('careerLevel 变化时回调触发', () => {
    let listener: ((s: unknown) => void) | null = null;
    let state = { gameState: { career_level: 'career:student:0' } };

    const store = {
      getState: () => state,
      subscribe: vi.fn((fn: (s: unknown) => void) => {
        listener = fn;
        return vi.fn();
      }),
    };

    const cb = vi.fn();
    startStoreWatcher(store as any, cb);

    // Simulate state change
    state = { gameState: { career_level: 'career:programmer:junior' } };
    listener!(state);

    expect(cb).toHaveBeenCalledWith('career:programmer:junior', 'career:student:0');
  });

  it('careerLevel 不变 → 回调不触发', () => {
    let listener: ((s: unknown) => void) | null = null;
    const state = { gameState: { career_level: 'career:student:0' } };

    const store = {
      getState: () => state,
      subscribe: vi.fn((fn: (s: unknown) => void) => {
        listener = fn;
        return vi.fn();
      }),
    };

    const cb = vi.fn();
    startStoreWatcher(store as any, cb);

    // Same state — no change
    listener!(state);
    expect(cb).not.toHaveBeenCalled();
  });
});
