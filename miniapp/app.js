/**
 * 模拟人生 · 命运引擎 — 小程序入口
 *
 * 全局数据管理：gameId, gameState 贯穿所有页面
 * 用户无需登录（开发阶段），直接使用 openid mock
 */

App({
  globalData: {
    // 当前游戏标识
    gameId: null,
    // 完整游戏状态（GameState 序列化）
    gameState: null,
    // 后端 API 基础路径
    baseURL: 'http://localhost:8000',
    // 存档列表缓存
    saves: [],
  },

  onLaunch() {
    // 开发阶段：不需要真实 wx.login
    console.log('[App] 模拟人生小程序启动');

    // 读取本地持久化的 gameId
    const storedGameId = wx.getStorageSync('currentGameId');
    if (storedGameId) {
      this.globalData.gameId = storedGameId;
      console.log('[App] 恢复存档:', storedGameId);
    }
  },

  /**
   * 设置当前游戏
   */
  setCurrentGame(gameId, gameState) {
    this.globalData.gameId = gameId;
    this.globalData.gameState = gameState;
    wx.setStorageSync('currentGameId', gameId);
  },

  /**
   * 清除当前游戏
   */
  clearCurrentGame() {
    this.globalData.gameId = null;
    this.globalData.gameState = null;
    wx.removeStorageSync('currentGameId');
  },

  /**
   * 更新游戏状态（每步结算后调用）
   */
  updateGameState(gameState) {
    this.globalData.gameState = gameState;
  },
});
