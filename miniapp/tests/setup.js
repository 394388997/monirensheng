/**
 * 测试环境初始化 — 模拟微信小程序全局 API
 *
 * 每个测试文件开头引入：
 *   require('./setup');
 */

// ============================================================
// 全局 Mock: wx API
// ============================================================

global.wx = {
  // Storage
  storage: {},

  setStorageSync(key, value) {
    this.storage[key] = value;
  },

  getStorageSync(key) {
    return this.storage[key] || null;
  },

  removeStorageSync(key) {
    delete this.storage[key];
  },

  clearStorageSync() {
    this.storage = {};
  },

  // Toast
  showToast(options = {}) {
    global._lastToast = options;
  },

  showLoading(options = {}) {
    global._lastLoading = options;
  },

  hideLoading() {
    global._loadingShown = false;
  },

  // Modal
  showModal(options = {}) {
    global._lastModal = options;
    if (options.success) options.success({ confirm: true });
  },

  showActionSheet(options = {}) {
    global._lastActionSheet = options;
  },

  // Navigation
  navigateTo(options = {}) {
    global._lastNavigation = { type: 'navigateTo', ...options };
  },

  redirectTo(options = {}) {
    global._lastNavigation = { type: 'redirectTo', ...options };
  },

  switchTab(options = {}) {
    global._lastNavigation = { type: 'switchTab', ...options };
  },

  navigateBack(options = {}) {
    global._lastNavigation = { type: 'navigateBack', ...options };
  },

  // Network
  request(options = {}) {
    global._lastRequest = options;

    // 默认返回空成功响应
    if (options.success) {
      options.success({
        statusCode: 200,
        data: options._mockResponse || {},
      });
    }
    if (options.complete) {
      options.complete();
    }
  },

  // Share
  showShareMenu() {},
  hideShareMenu() {},
  updateShareMenu() {},

  // Pull down refresh
  startPullDownRefresh() {},
  stopPullDownRefresh() {},

  // System
  getSystemInfoSync() {
    return {
      model: 'iPhone 14',
      pixelRatio: 3,
      windowWidth: 375,
      windowHeight: 667,
      system: 'iOS 16.0',
      version: '8.0.0',
      SDKVersion: '3.3.4',
    };
  },
};

// ============================================================
// 全局 Mock: getApp()
// ============================================================

global._mockApp = {
  globalData: {
    gameId: null,
    gameState: null,
    baseURL: 'http://localhost:8000',
    saves: [],
  },

  setCurrentGame(gameId, gameState) {
    this.globalData.gameId = gameId;
    this.globalData.gameState = gameState;
  },

  clearCurrentGame() {
    this.globalData.gameId = null;
    this.globalData.gameState = null;
  },

  updateGameState(gameState) {
    this.globalData.gameState = gameState;
  },
};

global.getApp = () => global._mockApp;

// ============================================================
// 辅助函数
// ============================================================

global._resetMocks = () => {
  global._lastToast = null;
  global._lastLoading = null;
  global._lastModal = null;
  global._lastActionSheet = null;
  global._lastNavigation = null;
  global._lastRequest = null;
  global._loadingShown = true;
  wx.clearStorageSync();
  global._mockApp.clearCurrentGame();
};

global._mockWxRequestResponse = (data, statusCode = 200) => {
  wx.request = (options) => {
    global._lastRequest = options;
    if (options.success) {
      options.success({ statusCode, data });
    }
    if (options.complete) {
      options.complete();
    }
  };
};

// 初始化
global._resetMocks();

// 确保每次 test 前重置
beforeEach(() => {
  global._resetMocks();
});
