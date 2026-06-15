import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  playClick, playSuccess, playError, playModalOpen, playModalClose, playWarning,
  playCareerPrefix, playDrum, playBell, playCheer, playTick,
} from '../voice/SoundPrefix';

describe('SoundPrefix', () => {
  beforeEach(() => {
    // Mock AudioContext
    vi.stubGlobal('AudioContext', vi.fn(() => ({
      createOscillator: vi.fn(() => ({
        type: 'sine',
        frequency: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() },
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      })),
      createGain: vi.fn(() => ({
        gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
        connect: vi.fn(),
      })),
      destination: {},
      currentTime: 0,
    })));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('playClick 不抛异常', () => {
    expect(() => playClick()).not.toThrow();
  });

  it('playSuccess 不抛异常', () => {
    expect(() => playSuccess()).not.toThrow();
  });

  it('playError 不抛异常', () => {
    expect(() => playError()).not.toThrow();
  });

  it('playModalOpen/Close 不抛异常', () => {
    expect(() => playModalOpen()).not.toThrow();
    expect(() => playModalClose()).not.toThrow();
  });

  it('playWarning 不抛异常', () => {
    expect(() => playWarning()).not.toThrow();
  });

  it('playCareerPrefix hacker → 不抛异常', () => {
    expect(() => playCareerPrefix('hacker')).not.toThrow();
  });

  it('playCareerPrefix wealthy → 不抛异常', () => {
    expect(() => playCareerPrefix('wealthy')).not.toThrow();
  });

  it('playCareerPrefix politician → 不抛异常', () => {
    expect(() => playCareerPrefix('politician')).not.toThrow();
  });

  it('playCareerPrefix 未知主题 → 静默处理', () => {
    expect(() => playCareerPrefix('unknown_theme')).not.toThrow();
  });

  it('playDrum 不抛异常', () => {
    expect(() => playDrum()).not.toThrow();
  });

  it('playBell 不抛异常', () => {
    expect(() => playBell()).not.toThrow();
  });

  it('playCheer 不抛异常', () => {
    expect(() => playCheer()).not.toThrow();
  });

  it('playTick high/low 不抛异常', () => {
    expect(() => playTick(true)).not.toThrow();
    expect(() => playTick(false)).not.toThrow();
  });
});
