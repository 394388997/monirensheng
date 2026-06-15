/**
 * game — 游戏主页（最复杂的页面）
 *
 * 5 个子状态（对应产品原型 5a-5e）：
 *   intent     — 意图选择态（5a）
 *   select     — 事件选择态（5b）
 *   foresee    — 推演弹窗态（5c，叠加在 select 上）
 *   settlement — 结算态（5d）
 *   redline    — 红线态（5e）
 *
 * 对应 US-005 ~ US-011
 */

const {
  submitIntent, stepForesee, stepExecute, getGameState,
} = require('../../utils/api');
const { INTENT_LIST, INTENT, GAME_PHASE } = require('../../utils/constants');
const { formatDeltaWithLabel, formatEffort } = require('../../utils/format');
const app = getApp();

var REASON_MAP = {
  natural: '自然终老',
  'W depleted': '财富耗尽，穷困潦倒',
  'I depleted': '众叛亲离，孤独终老',
};

function humanizeReason(raw) {
  if (REASON_MAP[raw]) return REASON_MAP[raw];
  for (var key in REASON_MAP) {
    if (REASON_MAP.hasOwnProperty(key) && raw.indexOf(key) !== -1) return REASON_MAP[key];
  }
  return raw || '命运无常';
}

Page({
  data: {
    // === 游戏状态 ===
    gameState: null,
    loading: true,
    error: null,

    // (v5) 毕业季预警 — 按学历区分
    graduationImminent: false,
    yearsRemaining: null,
    educationLabel: null,
    yearsRequired: null,

    // === 子状态 ===
    subState: 'intent',  // 'intent' | 'select' | 'foresee' | 'settlement' | 'redline'
    subStatePrev: null,   // 上一个子状态（用于返回）

    // === 意图选择 (5a) ===
    intents: [],
    selectedIntent: '',
    familyTimerWarning: false,
    redlineWarning: false,

    // (v4) 双轨制
    careerLine: 0,
    lifeLine: 0,

    // (v5) 已见事件去重
    seenEvents: [],

    // === 事件选择 (5b) ===
    candidates: [],
    familyForceEvent: null,
    timingWarning: false,

    // === 推演弹窗 (5c) ===
    showForeseeModal: false,
    selectedEvent: null,

    // === 结算态 (5d) ===
    settlementResult: null,
    settlementAnimStep: 0,  // 0→result 1→stats 2→record 3→ready
    microEvent: null,
    showMicroEvent: false,
    // (v4) 毕业弹窗
    showGraduation: false,
    gradChoice: '',
    gradNewCategory: '',
    gradCareerId: '',
    settlementNarrations: [],
    recordAgeText: '--',
    recordEffortText: '0%',
    educationBonus: null,  // (v6)

    // === 被动修饰 ===
    modifierSummary: {},

    // === 红线态 (5e) ===
    redlineEvent: null,
    showRedlineForesee: false,

    // === 晋升积累检查 ===
    promotionCheck: null,
    showPromotionCheck: false,

    // === 阶段报告 ===
    stageReport: null,
    showStageReport: false,

    // === 游戏结束 ===
    gameOver: false,
    gameOverReason: '',

    // (v5) 资产操作弹窗
    propModalVisible: false,
    propModalChain: null,
    propModalTag: '',

    // (v2) 结算增强
    critTier: null,
    critMultiplier: 0,
    parentIntervened: false,

    // (v2) 自动倒计时
    autoCountdown: 0,
    autoPaused: false,

    // (v2) 红线动画步
    redlineAnimStep: 0,

    // (v2) 意图网格
    hasCareer: false,

    // (v2) 人性化 game over 原因
    gameOverReasonText: '',
  },

  _settlementTimer: null,
  _microEventTimer: null,

  onLoad() {
    this._initIntents();
    this._loadGameState();
    this._initLines();
    this._loadSeen();
  },

  /**
   * (v4) 从本地存储恢复双轨制
   */
  _initLines() {
    var gameId = app.globalData.gameId;
    if (!gameId) return;
    var cl = parseFloat(wx.getStorageSync('career_line_' + gameId) || '0');
    var ll = parseFloat(wx.getStorageSync('life_line_' + gameId) || '0');
    this.setData({ careerLine: cl, lifeLine: ll });
  },

  /**
   * (v5) 从本地存储恢复已见事件
   */
  _loadSeen() {
    var gameId = app.globalData.gameId;
    if (!gameId) return;
    try {
      var seen = JSON.parse(wx.getStorageSync('seen_' + gameId) || '[]');
      this.setData({ seenEvents: seen });
    } catch (e) { this.setData({ seenEvents: [] }); }
  },

  onUnload() {
    if (this._settlementTimer) clearTimeout(this._settlementTimer);
    if (this._microEventTimer) clearTimeout(this._microEventTimer);
  },

  // ============================================================
  // 初始化
  // ============================================================

  _initIntents() {
    // 前4个意图总是可用，第5个（晋升积累）条件显示
    this.setData({ intents: INTENT_LIST });
  },

  async _loadGameState() {
    const gameId = app.globalData.gameId;
    if (!gameId) {
      this.setData({ loading: false, error: '请先开始游戏' });
      return;
    }

    this.setData({ loading: true, error: null });

    try {
      const result = await getGameState(gameId);
      if (result && result.state) {
        const gs = result.state;
        app.updateGameState(gs);
        var tags = gs.tags || [];
        var hasCareer = tags.some(function (t) { return t.indexOf('career:') === 0 && t.indexOf('career:student') !== 0; });

        this.setData({
          gameState: gs,
          loading: false,
          gameOver: gs.phase === GAME_PHASE.GAME_OVER,
          gameOverReason: gs.game_over_reason || '',
          gameOverReasonText: gs.game_over_reason ? humanizeReason(gs.game_over_reason) : '',
          familyTimerWarning: gs.family_timer >= 4,
          hasCareer: hasCareer,
        });

        // 如果游戏已结束，跳转结局页
        if (gs.phase === GAME_PHASE.GAME_OVER) {
          this.setData({ subState: 'intent', gameOver: true });
        }
      } else {
        this.setData({ loading: false, error: '加载游戏状态失败' });
      }
    } catch {
      this.setData({ loading: false, error: '无法连接服务器' });
    }
  },

  // ============================================================
  // 5a — 意图选择
  // ============================================================

  /**
   * 选择意图 → 调用 intent API
   */
  async onSelectIntent(e) {
    const { intent } = e.currentTarget.dataset;
    const gameId = app.globalData.gameId;
    if (!gameId) return;

    // (v5) 毕业线达标 + 职业向意图 → 直接弹毕业窗
    if (this._isStudentAtGraduation() && (intent === INTENT.CAREER || intent === INTENT.PROMOTION)) {
      this.setData({ showGraduation: true });
      return;
    }

    // 晋升积累特殊处理
    if (intent === INTENT.PROMOTION) {
      const gs = this.data.gameState;
      const hasCareer = gs && gs.tags && gs.tags.some(t => t.startsWith('career:'));
      if (!hasCareer) {
        wx.showToast({ title: '尚无职业', icon: 'none' });
        return;
      }
    }

    this.setData({ selectedIntent: intent, loading: true });

    try {
      const result = await submitIntent(gameId, intent);

      if (result.phase === 'redline') {
        // 进入红线态
        this.setData({
          subState: 'redline',
          subStatePrev: 'intent',
          redlineEvent: result.redline_event,
          loading: false,
        });
        this._playRedlineAnimation();
      } else {
        // 进入事件选择态 — (v5) 过滤已见事件
        var rawCandidates = result.candidates || [];
        var seen = this.data.seenEvents;
        var candidates = rawCandidates.filter(function (c) {
          return seen.indexOf(c.event_id) === -1;
        });
        this.setData({
          subState: 'select',
          subStatePrev: 'intent',
          candidates,
          familyTimerWarning: result.family_timer_warning || false,
          graduationImminent: result.graduation_imminent || false,
          yearsRemaining: result.years_remaining || null,
          educationLabel: result.education_label || null,
          yearsRequired: result.years_required || null,
          loading: false,
        });
      }
    } catch {
      this.setData({ loading: false, selectedIntent: '' });
    }
  },

  /**
   * 返回意图选择
   */
  onBackToIntent() {
    this.setData({
      subState: 'intent',
      selectedIntent: '',
      candidates: [],
      loading: false,
    });
  },

  // ============================================================
  // 5b — 事件选择 → 5c 推演弹窗
  // ============================================================

  /**
   * 点击事件卡片 → 打开推演弹窗
   */
  onSelectEvent(e) {
    const { event } = e.detail;
    if (!event) return;

    this.setData({
      selectedEvent: event,
      showForeseeModal: true,
    });
  },

  // ============================================================
  // 5c — 推演弹窗（foresee/foreseeFn 由 foresee-modal 内部处理）
  // ============================================================

  /**
   * 推演弹窗 — 取消
   */
  onForeseeCancel() {
    this.setData({ showForeseeModal: false, selectedEvent: null });
  },

  /**
   * 推演弹窗 — 确认执行
   */
  async onForeseeConfirm(e) {
    const { event, effort } = e.detail;
    const gameId = app.globalData.gameId;
    const gameState = this.data.gameState;
    if (!gameId || !event) return;

    this.setData({ showForeseeModal: false, loading: true });

    try {
      const result = await stepExecute(
        gameId,
        event.event_id,
        effort,
        gameState ? gameState.step_number : 0,
      );

      app.updateGameState(result.state);

      // (v5) 标记已见 + (v4) 双轨制累加
      this._markSeen(event.event_id);
      var timeCost = event.time_cost_years || 0.4;
      this._addLineTime(this.data.selectedIntent, timeCost, event.event_id);

      // 播放阶段报告（如果有）
      if (result.stage_report) {
        this.setData({
          stageReport: result.stage_report,
          showStageReport: true,
        });
      }

      // 进入结算态（预计算 WXML 展示值，避免 (expr).toFixed() 编译错误）
      const newAge = result.state ? result.state.age : 0;
      const settlementEffort = result.settlement ? result.settlement.effort : 0;
      const critTier = result.crit_tier || (result.settlement ? result.settlement.crit_tier : null) || 'none';
      const critMultiplier = result.crit_multiplier || (result.settlement ? result.settlement.crit_multiplier : 1) || 1;
      this.setData({
        subState: 'settlement',
        gameState: result.state,
        settlementResult: result.settlement,
        microEvent: result.micro_event,
        settlementNarrations: result.narrations || [],
        gameOver: result.game_over || false,
        gameOverReason: result.game_over_reason || '',
        gameOverReasonText: result.game_over_reason ? humanizeReason(result.game_over_reason) : '',
        loading: false,
        settlementAnimStep: 0,
        recordAgeText: newAge ? (newAge - 0.4).toFixed(1) : '--',
        recordEffortText: (settlementEffort * 100).toFixed(0) + '%',
        educationBonus: result.education_bonus || null,
        critTier: critTier,
        critMultiplier: critMultiplier,
        parentIntervened: result.parent_intervened || false,
      });

      // (v5) 毕业季：执行后刚好到年限→缩短动画→立刻毕业
      if (result.graduation_reached) {
        this._playGraduationSettlement(result);
      } else {
        this._playSettlementAnimation(result);
      }
    } catch (err) {
      this.setData({ loading: false, selectedEvent: null });
    }
  },

  /**
   * (v5) 毕业季快速结算：缩短动画→立刻弹毕业窗
   */
  _playGraduationSettlement(result) {
    // Step 0: 立刻显示结果
    this.setData({ settlementAnimStep: 0 });
    // Step 1: 属性跳动（400ms）
    setTimeout(() => this.setData({ settlementAnimStep: 1 }), 400);
    // Step 2: 记录卡片 + 毕业弹窗（800ms）
    setTimeout(() => {
      this.setData({ settlementAnimStep: 2 });
      // 立刻弹出毕业选择窗
      this.setData({ showGraduation: true });
    }, 800);
    // Step 3: 显示继续按钮（1200ms，以毕业弹窗为主）
    setTimeout(() => this.setData({ settlementAnimStep: 3 }), 1200);
  },

  /**
   * 结算动画序列
   */
  _playSettlementAnimation(result) {
    // Step 0: 立即显示结果文字
    this.setData({ settlementAnimStep: 0 });

    // Step 1: 属性跳动（500ms 后）
    setTimeout(() => this.setData({ settlementAnimStep: 1 }), 500);

    // Step 2: 记录卡片（1000ms 后）
    setTimeout(() => this.setData({ settlementAnimStep: 2 }), 1000);

    // 微事件展示（如果有，1200ms 后）
    if (result.micro_event) {
      setTimeout(() => {
        this.setData({ showMicroEvent: true });
        // 3 秒后自动收起
        this._microEventTimer = setTimeout(() => {
          this.setData({ showMicroEvent: false });
        }, 3000);
      }, 1200);
    }

    // Step 3: 全部展示完成（2000ms 后）
    setTimeout(() => this.setData({ settlementAnimStep: 3 }), 2000);

    // (v2) 倒计时 — 3秒后自动回到意图态（除非是 game_over）
    if (!result.game_over) {
      this.setData({ autoCountdown: 3, autoPaused: false });
      this._autoPausedRef = false;
      this._countdownTimer = setInterval(() => {
        if (this._autoPausedRef) return;
        var prev = this.data.autoCountdown;
        if (prev <= 1) {
          clearInterval(this._countdownTimer);
          this._backToIntentAfterSettlement();
          this.setData({ autoCountdown: 0 });
          return;
        }
        this.setData({ autoCountdown: prev - 1 });
      }, 1000);
    }
  },

  /**
   * 手动点击"继续下一步"
   */
  onContinueAfterSettlement() {
    if (this._settlementTimer) clearTimeout(this._settlementTimer);

    if (this.data.gameOver) {
      wx.redirectTo({ url: '/pages/ending/ending' });
      return;
    }

    this._backToIntentAfterSettlement();
  },

  _backToIntentAfterSettlement() {
    this.setData({
      subState: 'intent',
      subStatePrev: null,
      selectedIntent: '',
      candidates: [],
      selectedEvent: null,
      settlementResult: null,
      microEvent: null,
      showMicroEvent: false,
      settlementNarrations: [],
      settlementAnimStep: 0,
      familyTimerWarning: (this.data.gameState || {}).family_timer >= 4,
    });
    // (v4) 学生毕业检测
    this._checkGraduation();
  },

  // (v5) 学生是否已达毕业年限
  _isStudentAtGraduation() {
    var gs = this.data.gameState || {};
    var career = gs.career_level || '';
    if (!career || career.indexOf('career:student') !== 0) return false;
    var edu = gs.education || 'bachelor';
    var required = { associate:3, bachelor:4, master:2, doctor:5 }[edu] || 4;
    var tagYears = (gs.tag_age_years || {})[career] || 0;
    return tagYears >= required;
  },

  // (v4) 学生年限检测
  _checkGraduation() {
    var gs = this.data.gameState || {};
    var career = gs.career_level || '';
    if (!career || career.indexOf('career:student') !== 0) return;
    // 确保学生标签仍存在（未被毕业事件删掉）
    var tags = gs.tags || [];
    if (tags.indexOf(career) === -1 && !tags.some(function(t) { return t.indexOf('career:student') === 0; })) {
      return;
    }
    var edu = gs.education || 'bachelor';
    var required = { associate:3, bachelor:4, master:2, doctor:5 }[edu] || 4;
    var tagYears = (gs.tag_age_years || {})[career] || 0;
    if (tagYears >= required) this.setData({ showGraduation: true });
  },

  // ============================================================
  // 5e — 红线态
  // ============================================================

  /**
   * 红线态 — 选择 A/B 应对策略
   */
  onSelectRedlineOption() {
    // 红线事件也走推演 → 执行流程
    // 将 redlineEvent 作为 selectedEvent
    this.setData({
      selectedEvent: this.data.redlineEvent,
      showForeseeModal: true,
    });
  },

  /**
   * 红线态 — 确认执行后的回调
   */
  _onRedlineExecuted(result) {
    app.updateGameState(result.state);

    // 如果危机解除
    const s = result.state && result.state.s_vector;
    const { W, I, T, E } = s || {};
    const crisisResolved = (W >= 10) && (I >= 15) && (T >= 15);

    if (crisisResolved && !result.game_over) {
      this.setData({
        subState: 'intent',
        redlineEvent: null,
        gameState: result.state,
        loading: false,
      });
    } else if (result.game_over) {
      this.setData({
        gameOver: true,
        gameOverReason: result.game_over_reason,
        gameState: result.state,
        loading: false,
      });
    } else {
      // 继续红线态
      this.setData({
        subState: 'redline',
        gameState: result.state,
        loading: false,
      });
    }
  },

  // ============================================================
  // 导航
  // ============================================================

  onGoToReplay() {
    wx.navigateTo({ url: '/pages/replay/replay' });
  },

  onGoToEnding() {
    wx.redirectTo({ url: '/pages/ending/ending' });
  },

  // (v4) 毕业弹窗处理 — graduation-modal close 事件会传入更新后的 state
  onCloseGraduation(e) {
    var state = (e && e.detail && e.detail.state) || null;
    if (state) {
      app.updateGameState(state);
      this.setData({ gameState: state, showGraduation: false, subState: 'intent' });
    } else {
      this.setData({ showGraduation: false });
    }
    // 清除双轨数据
    var gameId = app.globalData.gameId;
    if (gameId) {
      wx.removeStorageSync('career_line_' + gameId);
      wx.removeStorageSync('life_line_' + gameId);
    }
    this.setData({ careerLine: 0, lifeLine: 0 });
  },

  /**
   * (v4) CareerPanel 学生动作 → 打开 GraduationModal
   */
  onStudentAction: function (e) {
    var action = e.detail.action;
    this.setData({ showGraduation: true });
  },

  /**
   * (v5) 关闭资产操作弹窗
   */
  onPropModalClose: function () {
    this.setData({ propModalVisible: false, propModalChain: null, propModalTag: '' });
  },

  onGradChoice(e) {
  onGradChoice(e) {
    var c = e.currentTarget.dataset.choice;
    var gs = this.data.gameState || {};
    var cat = gs.student_category || '';
    var cats = cat ? [cat] : [];
    var catCareers = { '理工科技': ['programmer','data_analyst','architect','pilot'], '医药卫生': ['doctor','counselor'], '教育人文': ['teacher','professor','journalist'], '政法公管': ['lawyer','police_officer','diplomat'], '经济商科': ['accountant','investment_banker','salesperson','content_creator'], '实用技能': ['chef','farmer','construction_worker','delivery_rider','freelancer'] };
    this.setData({ gradChoice: c, gradNewCategory: cat, gradCareers: catCareers[cat] || [], gradCareerId: '' });
  },
  onGradSelCat(e) { this.setData({ gradNewCategory: e.currentTarget.dataset.key }); },
  onGradSelCareer(e) { this.setData({ gradCareerId: e.currentTarget.dataset.id }); },
  onGradConfirm() {
    var gs = this.data.gameState || {};
    var levelIdx = parseInt((gs.career_level || 'career:student:0').split(':').pop() || '0', 10);
    wx.request({
      url: (getApp().globalData.baseURL || 'http://localhost:8000') + '/game/education/graduate',
      method: 'POST',
      data: {
        game_id: gs.game_id,
        choice: this.data.gradChoice,
        new_category: this.data.gradChoice === 'study' ? this.data.gradNewCategory : '',
        career_id: this.data.gradChoice === 'work' ? this.data.gradCareerId : '',
        education_level: gs.education || 'bachelor',
        promote_to_tag: this.data.gradChoice === 'study' ? 'career:student:' + (levelIdx + 1) : '',
      },
      success: (res) => {
        getApp().updateGameState(res.data.state);
        this.setData({ showGraduation: false, gradChoice: '', gradNewCategory: '', gradCareerId: '', gameState: res.data.state });
        if (this.data.gradChoice === 'work') this.setData({ subState: 'intent' });
      },
    });
  },

  /**
   * (v2) 红线入场动画
   */
  _playRedlineAnimation() {
    this.setData({ redlineAnimStep: 0 });
    var that = this;
    setTimeout(function () { that.setData({ redlineAnimStep: 1 }); }, 100);
    setTimeout(function () { that.setData({ redlineAnimStep: 2 }); }, 400);
    setTimeout(function () { that.setData({ redlineAnimStep: 3 }); }, 800);
  },

  /**
   * (v2) 暂停/恢复自动倒计时
   */
  onToggleAutoPause() {
    this._autoPausedRef = !this._autoPausedRef;
    this.setData({ autoPaused: this._autoPausedRef });
  },

  /**
   * (v2) 跳过倒计时
   */
  onSkipSettlement() {
    if (this._countdownTimer) clearInterval(this._countdownTimer);
    this._backToIntentAfterSettlement();
  },

  /**
   * (v2) 返回首页
   */
  onGoHome() {
    wx.switchTab({ url: '/pages/index/index' });
  },

  onSettings() {
    wx.showActionSheet({
      itemList: ['存档', '返回首页'],
      success(res) {
        if (res.tapIndex === 0) {
          wx.showToast({ title: '已自动存档', icon: 'success', duration: 1500 });
        } else if (res.tapIndex === 1) {
          wx.switchTab({ url: '/pages/index/index' });
        }
      },
    });
  },

  onDismissStageReport() {
    this.setData({ showStageReport: false });
  },

  // ============================================================
  // 工具
  // ============================================================

  /**
   * (v4) 双轨制累加 — fallback 事件时间打折
   */
  _addLineTime(intent, timeCost, eventId) {
    var careerIntents = ['💼 搏杀场', '📈 晋升积累'];
    var lifeIntents = ['🏠 避风港', '🌌 自留地', '🎲 随波流'];
    var isFallback = eventId && eventId.indexOf('evt_plain_day') === 0;
    var ratio = isFallback ? 0.5 : 1.0;
    var gameId = app.globalData.gameId;
    if (!gameId) return;

    if (careerIntents.indexOf(intent) !== -1) {
      var cl = this.data.careerLine + timeCost * ratio;
      this.setData({ careerLine: cl });
      wx.setStorageSync('career_line_' + gameId, String(cl));
    } else if (lifeIntents.indexOf(intent) !== -1) {
      var gs = this.data.gameState || {};
      var edu = gs.education || 'bachelor';
      var maxYears = { associate: 3, bachelor: 4, master: 2, doctor: 5 }[edu] || 4;
      var ll = Math.min(maxYears, this.data.lifeLine + timeCost);
      this.setData({ lifeLine: ll });
      wx.setStorageSync('life_line_' + gameId, String(ll));
    }
  },

  /**
   * (v5) 标记事件已见
   */
  _markSeen(eid) {
    var gameId = app.globalData.gameId;
    if (!gameId) return;
    var seen = this.data.seenEvents.concat([eid]);
    this.setData({ seenEvents: seen });
    try { wx.setStorageSync('seen_' + gameId, JSON.stringify(seen)); } catch (e) {}
  },

  getModifierSummary(state) {
    // 从 gameState 中提取被动修饰汇总
    return {};
  },
});
