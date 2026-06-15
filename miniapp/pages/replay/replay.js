/**
 * replay — 回忆页
 *
 * 时间线形式展示事件记录，支持加载更多 + 展开快照
 * 对应 US-012
 */

const { getEventLog } = require('../../utils/api');
const app = getApp();

Page({
  data: {
    logs: [],
    total: 0,
    loading: true,
    loadingMore: false,
    hasMore: true,
    limit: 5,
    offset: 0,
    expandedIndex: -1,
    gameId: null,
    empty: false,
    successCount: 0,
    failCount: 0,
    successRate: '0',
  },

  onLoad() {
    this.setData({ gameId: app.globalData.gameId });
    this._fetchLogs();
  },

  onShow() {
    // 如果 gameId 变了，重新加载
    const currentGameId = app.globalData.gameId;
    if (currentGameId !== this.data.gameId) {
      this.setData({
        gameId: currentGameId,
        logs: [],
        offset: 0,
        hasMore: true,
      });
      this._fetchLogs();
    }
  },

  /**
   * 加载事件记录
   */
  async _fetchLogs(isLoadMore = false) {
    const { gameId, offset, limit } = this.data;
    if (!gameId) {
      this.setData({ loading: false, empty: true });
      return;
    }

    if (isLoadMore) {
      this.setData({ loadingMore: true });
    } else {
      this.setData({ loading: true });
    }

    try {
      const result = await getEventLog(gameId, limit, isLoadMore ? offset : 0);
      const newLogs = (result.logs || []).map(log => this._formatLogDisplay(log));
      const total = result.total || 0;

      var allLogs = isLoadMore ? this.data.logs.concat(newLogs) : newLogs;
      var successCount = 0, failCount = 0;
      for (var i = 0; i < allLogs.length; i++) {
        if (allLogs[i].success) successCount++; else failCount++;
      }
      var successRate = allLogs.length > 0 ? ((successCount / allLogs.length) * 100).toFixed(0) : '0';

      this.setData({
        logs: allLogs,
        total,
        loading: false,
        loadingMore: false,
        offset: isLoadMore ? this.data.offset + newLogs.length : newLogs.length,
        hasMore: (isLoadMore ? this.data.offset + newLogs.length : newLogs.length) < total,
        empty: newLogs.length === 0 && !isLoadMore,
        successCount: successCount,
        failCount: failCount,
        successRate: successRate,
      });
    } catch {
      this.setData({ loading: false, loadingMore: false, empty: true });
    }
  },

  /**
   * 加载更多
   */
  onLoadMore() {
    if (this.data.loadingMore || !this.data.hasMore) return;
    this._fetchLogs(true);
  },

  /**
   * 展开/收起事件快照
   */
  onToggleExpand(e) {
    const { index } = e.currentTarget.dataset;
    this.setData({
      expandedIndex: this.data.expandedIndex === index ? -1 : index,
    });
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.setData({ logs: [], offset: 0, hasMore: true });
    this._fetchLogs().finally(() => wx.stopPullDownRefresh());
  },

  /**
   * 判断是否有快照（最近 5 条有）
   */
  _hasSnapshot(index) {
    return index < 5;
  },

  /**
   * 格式化单条 log 的展示字段（WXML 不支持 (expr).toFixed() ）
   */
  _formatLogDisplay(log) {
    const snapshotText = this._formatSnapshot(log.s_before);
    return {
      ...log,
      ageText: log.age ? log.age.toFixed(1) : '--',
      effortText: ((log.effort || 0) * 100).toFixed(0) + '%',
      snapshotText,
    };
  },

  /**
   * 格式化标签列表
   */
  _formatTags(tags) {
    if (!tags || tags.length === 0) return '无标签';
    return tags.join(' · ');
  },

  /**
   * 格式化属性快照
   */
  _formatSnapshot(sBefore) {
    if (!sBefore) return '';
    const dims = { W: '💰', S_val: '🌐', T: '⏰', E: '💕', I: '🧠' };
    return Object.entries(dims)
      .map(([k, icon]) => `${icon}${(sBefore[k] || 0).toFixed(0)}`)
      .join(' ');
  },
});
