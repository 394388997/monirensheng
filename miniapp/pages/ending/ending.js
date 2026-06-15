/**
 * ending — 结局页
 *
 * 展示人生总结 + 最终属性 + 旁白汇总 + 分享 + 重来/返回
 * 对应 US-014, US-015, US-016
 */

const { getEnding } = require('../../utils/api');
const app = getApp();

Page({
  data: {
    loading: true,
    endingData: null,
    characterName: '',
    finalAge: 0,
    finalAgeText: '--',
    lifeSummary: '',
    narrations: [],
    finalState: null,
    finalTags: [],
    eventCount: 0,
    seed: 0,
    gameOverReason: '',
  },

  onLoad() {
    this._loadEnding();
  },

  async _loadEnding() {
    const gameId = app.globalData.gameId;
    if (!gameId) {
      this.setData({ loading: false });
      wx.showToast({ title: '没有游戏记录', icon: 'none' });
      return;
    }

    this.setData({ loading: true });

    try {
      const result = await getEnding(gameId);
      const finalAge = result.final_age || 0;
      this.setData({
        endingData: result,
        characterName: result.character_name || '无名氏',
        finalAge,
        finalAgeText: finalAge ? finalAge.toFixed(1) : '--',
        lifeSummary: result.life_summary || '人生如戏，各有各的精彩。',
        narrations: result.narrations || [],
        finalState: result.final_state || { W: 50, S_val: 50, T: 50, E: 50, I: 50 },
        finalTags: result.final_tags || [],
        eventCount: result.event_count || 0,
        seed: result.seed || 0,
        loading: false,
      });
    } catch {
      this.setData({ loading: false });
      wx.showToast({ title: '加载结局失败', icon: 'none' });
    }
  },

  /**
   * 重走人生 → 回开局设定页
   */
  onRestart() {
    app.clearCurrentGame();
    wx.redirectTo({ url: '/pages/init/init' });
  },

  /**
   * 返回首页
   */
  onGoHome() {
    app.clearCurrentGame();
    wx.switchTab({ url: '/pages/index/index' });
  },

  /**
   * 查看回忆
   */
  onViewReplay() {
    wx.navigateTo({ url: '/pages/replay/replay' });
  },

  /**
   * 分享
   */
  onShare() {
    // 触发小程序分享
    wx.showToast({ title: '点击右上角分享', icon: 'none', duration: 2000 });
  },

  onShareAppMessage() {
    const { characterName, finalAge, seed } = this.data;
    return {
      title: `${characterName}的人生 · ${finalAge.toFixed(0)}岁`,
      path: `/pages/index/index`,
      imageUrl: '', // 分享卡片图片（需先生成）
    };
  },
});
