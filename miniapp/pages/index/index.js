/**
 * index — 首页
 *
 * 功能：新游戏 / 继续游戏 / 存档列表 / 关于
 * 对应 US-001
 */

const { listSaves } = require('../../utils/api');
const { formatAge } = require('../../utils/format');
const { formatBackgroundName } = require('../../utils/format');

const app = getApp();

Page({
  data: {
    saves: [],
    recentSave: null,
    loading: true,
    showAbout: false,
    showSavesList: false,
    showWelcome: false,
  },

  onShow() {
    this._loadSaves();
    // (v3) 显示欢迎横幅（返回玩家）
    this.setData({
      showWelcome: !wx.getStorageSync('welcome_dismissed_v1'),
    });
  },

  onDismissWelcome() {
    this.setData({ showWelcome: false });
    wx.setStorageSync('welcome_dismissed_v1', '1');
  },

  /**
   * 加载存档列表
   */
  async _loadSaves() {
    this.setData({ loading: true });
    try {
      const result = await listSaves(10);
      const saves = ((result && result.saves) || []).map(s => ({
        ...s,
        ageDisplay: s.age ? s.age.toFixed(1) : '18.0',
      }));
      const recentSave = saves.length > 0 ? saves[0] : null;

      this.setData({
        saves,
        recentSave,
        loading: false,
      });
    } catch {
      this.setData({ loading: false });
    }
  },

  /**
   * 开始新游戏 — 跳转开局设定页
   */
  onNewGame() {
    wx.navigateTo({ url: '/pages/init/init' });
  },

  /**
   * 继续游戏 — 加载最近存档并跳转游戏页
   */
  async onContinue() {
    const { recentSave } = this.data;
    if (!recentSave) {
      wx.showToast({ title: '没有可用的存档', icon: 'none' });
      return;
    }
    // 直接用 save 的 game_id 进入游戏
    // 设置全局 gameId
    app.setCurrentGame(recentSave.game_id, null);
    wx.navigateTo({ url: '/pages/game/game' });
  },

  /**
   * 从存档列表选择一个存档
   */
  onSelectSave(e) {
    const { index } = e.currentTarget.dataset;
    const save = this.data.saves[index];
    if (!save) return;

    app.setCurrentGame(save.game_id, null);
    this.setData({ showSavesList: false });
    wx.navigateTo({ url: '/pages/game/game' });
  },

  /**
   * 显示/隐藏存档列表
   */
  onToggleSavesList() {
    this.setData({ showSavesList: !this.data.showSavesList });
  },

  /**
   * 显示/隐藏关于弹窗
   */
  onToggleAbout() {
    this.setData({ showAbout: !this.data.showAbout });
  },

  /**
   * 格式化存档显示
   */
  _formatSaveInfo(save) {
    return {
      ...save,
      ageDisplay: formatAge(save.age || 18),
      bgDisplay: formatBackgroundName(save.background || 'middle'),
      updatedDisplay: save.updated_at
        ? save.updated_at.slice(0, 16).replace('T', ' ')
        : '',
    };
  },
});
