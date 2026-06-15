/**
 * splash — 启动页
 *
 * 2 秒自动跳转首页，可点击跳过
 * 对应 US-001
 */

Page({
  data: {
    countdown: 2,
    progress: 0,
  },

  _timer: null,
  _startTime: 0,

  onLoad() {
    this._startTime = Date.now();
    this._startCountdown();
  },

  onUnload() {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
  },

  /**
   * 开始倒计时（每秒更新进度条）
   */
  _startCountdown() {
    this._timer = setInterval(() => {
      const elapsed = (Date.now() - this._startTime) / 1000;
      const remaining = Math.max(0, 2 - elapsed);
      const progress = Math.min(100, (elapsed / 2) * 100);

      this.setData({
        countdown: Math.ceil(remaining),
        progress,
      });

      if (elapsed >= 2) {
        this._navigateToIndex();
      }
    }, 100);
  },

  /**
   * 点击屏幕跳过
   */
  onTapScreen() {
    this._navigateToIndex();
  },

  /**
   * 跳转首页
   */
  _navigateToIndex() {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
    wx.switchTab({ url: '/pages/index/index' });
  },
});
