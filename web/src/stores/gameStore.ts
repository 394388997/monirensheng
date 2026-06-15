// ============================================================
// 全局状态 — 替代 app.globalData，用 Zustand
// ============================================================

import { create } from 'zustand';

export interface ToastState {
  message: string;
  type: 'success' | 'error' | 'info' | 'none';
  visible: boolean;
}

export interface GameStore {
  // === 游戏数据 ===
  gameId: string | null;
  gameState: Record<string, unknown> | null;

  // === UI 状态 ===
  loading: boolean;
  loadingText: string;
  toast: ToastState;

  // === 游戏操作 ===
  setCurrentGame: (gameId: string, gameState: Record<string, unknown> | null) => void;
  updateGameState: (gameState: Record<string, unknown>) => void;
  clearCurrentGame: () => void;

  // === UI 操作 ===
  showLoading: (text?: string) => void;
  hideLoading: () => void;
  showToast: (message: string, type?: 'success' | 'error' | 'info' | 'none') => void;
  hideToast: () => void;
}

// 从 localStorage 恢复 gameId
const storedGameId = localStorage.getItem('currentGameId') || null;

export const useGameStore = create<GameStore>((set, get) => ({
  gameId: storedGameId,
  gameState: null,

  loading: false,
  loadingText: '加载中...',
  toast: { message: '', type: 'none', visible: false },

  setCurrentGame(gameId, gameState) {
    localStorage.setItem('currentGameId', gameId);
    set({ gameId, gameState });
  },

  updateGameState(gameState) {
    set({ gameState });
  },

  clearCurrentGame() {
    localStorage.removeItem('currentGameId');
    set({ gameId: null, gameState: null });
  },

  showLoading(text) {
    set({ loading: true, loadingText: text || '加载中...' });
  },

  hideLoading() {
    set({ loading: false });
  },

  showToast(message, type) {
    set({ toast: { message, type: type || 'none', visible: true } });
    // 2 秒后自动隐藏
    setTimeout(() => {
      const current = get().toast;
      if (current.message === message) {
        set({ toast: { message: '', type: 'none', visible: false } });
      }
    }, 2000);
  },

  hideToast() {
    set({ toast: { message: '', type: 'none', visible: false } });
  },
}));
