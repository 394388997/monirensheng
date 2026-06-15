import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render } from '@testing-library/react';

// vi.mock is hoisted — use vi.hoisted for factory deps
const { mockStoreObj } = vi.hoisted(() => ({
  mockStoreObj: {
    getState: () => ({
      gameId: 'test',
      gameState: {
        character_name: '测试', career_level: '', education: '',
        s_vector: { W: 50, S_val: 50, T: 50, E: 50, I: 50, IQ: 50 },
        age: 18, tags: [], step_number: 0,
      },
    }),
    subscribe: () => () => {},
  },
}));

vi.mock('../../stores/gameStore', () => {
  const fn = (selector?: (s: unknown) => unknown) => {
    const state = mockStoreObj.getState();
    return selector ? selector(state) : state;
  };
  fn.getState = mockStoreObj.getState;
  fn.subscribe = mockStoreObj.subscribe;
  return { useGameStore: fn };
});

import SensoryProvider, {
  isSensoryEnabled, setSensoryEnabled,
  isVoiceEnabled, setVoiceEnabled,
  isAnimEnabled, setAnimEnabled,
} from '../SensoryProvider';

beforeEach(() => {
  vi.stubGlobal('HTMLCanvasElement', class {
    getContext() { return null; }
    width = 0; height = 0;
    style = {};
  });
  localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('SensoryProvider', () => {
  it('渲染 children 不崩溃', () => {
    const { container } = render(
      <SensoryProvider enabled={true}>
        <div data-testid="child">内容</div>
      </SensoryProvider>,
    );
    expect(container.querySelector('[data-testid="child"]')).toBeDefined();
  });

  it('enabled=false 也能渲染', () => {
    const { container } = render(
      <SensoryProvider enabled={false}>
        <div data-testid="child">内容</div>
      </SensoryProvider>,
    );
    expect(container.querySelector('[data-testid="child"]')).toBeDefined();
  });
});

describe('开关函数', () => {
  it('默认关闭', () => {
    expect(isSensoryEnabled()).toBe(false);
    expect(isVoiceEnabled()).toBe(false);
    expect(isAnimEnabled()).toBe(false);
  });

  it('set false → false', () => {
    setSensoryEnabled(false);
    setVoiceEnabled(false);
    setAnimEnabled(false);
    expect(isSensoryEnabled()).toBe(false);
    expect(isVoiceEnabled()).toBe(false);
    expect(isAnimEnabled()).toBe(false);
  });
});
