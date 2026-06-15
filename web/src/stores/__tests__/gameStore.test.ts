import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useGameStore } from '../gameStore';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => { store[key] = value; },
    removeItem: (key: string) => { delete store[key]; },
    clear: () => { store = {}; },
    get length() { return Object.keys(store).length; },
    key: (i: number) => Object.keys(store)[i] || null,
  };
})();
Object.defineProperty(window, 'localStorage', { value: localStorageMock });

describe('useGameStore', () => {
  beforeEach(() => {
    // Reset store to initial state
    useGameStore.setState({
      gameId: null,
      gameState: null,
      loading: false,
      loadingText: '加载中...',
      toast: { message: '', type: 'none', visible: false },
    });
    localStorageMock.clear();
  });

  // === 游戏数据操作 ===
  describe('setCurrentGame', () => {
    it('设置 gameId 和 gameState 并写入 localStorage', () => {
      const state = { W: 50, S_val: 45 };
      useGameStore.getState().setCurrentGame('game-001', state);

      const s = useGameStore.getState();
      expect(s.gameId).toBe('game-001');
      expect(s.gameState).toEqual(state);
      expect(localStorageMock.getItem('currentGameId')).toBe('game-001');
    });

    it('gameState 可以为 null（加载中场景）', () => {
      useGameStore.getState().setCurrentGame('game-002', null);

      const s = useGameStore.getState();
      expect(s.gameId).toBe('game-002');
      expect(s.gameState).toBeNull();
    });
  });

  describe('updateGameState', () => {
    it('更新 gameState 不改变 gameId', () => {
      useGameStore.getState().setCurrentGame('game-001', { W: 50 });
      useGameStore.getState().updateGameState({ W: 60, E: 55 });

      const s = useGameStore.getState();
      expect(s.gameId).toBe('game-001');
      expect(s.gameState).toEqual({ W: 60, E: 55 });
    });
  });

  describe('clearCurrentGame', () => {
    it('清除 gameId / gameState / localStorage', () => {
      useGameStore.getState().setCurrentGame('game-001', { W: 50 });
      useGameStore.getState().clearCurrentGame();

      const s = useGameStore.getState();
      expect(s.gameId).toBeNull();
      expect(s.gameState).toBeNull();
      expect(localStorageMock.getItem('currentGameId')).toBeNull();
    });
  });

  // === UI 操作 ===
  describe('showLoading / hideLoading', () => {
    it('showLoading 默认文本为"加载中..."', () => {
      useGameStore.getState().showLoading();
      const s = useGameStore.getState();
      expect(s.loading).toBe(true);
      expect(s.loadingText).toBe('加载中...');
    });

    it('showLoading 可自定义文本', () => {
      useGameStore.getState().showLoading('正在保存...');
      const s = useGameStore.getState();
      expect(s.loading).toBe(true);
      expect(s.loadingText).toBe('正在保存...');
    });

    it('hideLoading 设置 loading=false', () => {
      useGameStore.getState().showLoading();
      useGameStore.getState().hideLoading();
      expect(useGameStore.getState().loading).toBe(false);
    });
  });

  describe('showToast / hideToast', () => {
    it('showToast 设置 message + type + visible', () => {
      useGameStore.getState().showToast('保存成功', 'success');

      const s = useGameStore.getState();
      expect(s.toast.message).toBe('保存成功');
      expect(s.toast.type).toBe('success');
      expect(s.toast.visible).toBe(true);
    });

    it('showToast 默认 type=none', () => {
      useGameStore.getState().showToast('提示消息');
      const s = useGameStore.getState();
      expect(s.toast.type).toBe('none');
    });

    it('showToast 的 type 参数全部 4 种均可', () => {
      const types = ['success', 'error', 'info', 'none'] as const;
      for (const type of types) {
        useGameStore.getState().showToast(type, type);
        expect(useGameStore.getState().toast.type).toBe(type);
      }
    });

    it('hideToast 清空 toast', () => {
      useGameStore.getState().showToast('错误', 'error');
      useGameStore.getState().hideToast();

      const s = useGameStore.getState();
      expect(s.toast.message).toBe('');
      expect(s.toast.type).toBe('none');
      expect(s.toast.visible).toBe(false);
    });
  });

  describe('初始状态', () => {
    it('初始 gameId 为 null', () => {
      expect(useGameStore.getState().gameId).toBeNull();
    });

    it('初始 loading 为 false', () => {
      expect(useGameStore.getState().loading).toBe(false);
    });

    it('初始 toast 不可见', () => {
      expect(useGameStore.getState().toast.visible).toBe(false);
    });
  });

  describe('subscribe', () => {
    it('状态变化触发订阅回调', () => {
      const listener = vi.fn();
      const unsub = useGameStore.subscribe(listener);

      useGameStore.getState().showLoading('测试');
      expect(listener).toHaveBeenCalled();

      unsub();
    });
  });
});
