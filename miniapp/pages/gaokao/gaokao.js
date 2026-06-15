/**
 * (v8) 高考 — 二次幂律公式 + 用户选择幸运倍率 + 手动覆盖学校
 *
 * 公式: rate = min(0.95, 0.15 + 0.50×((IQ-50)/80)² + 0.30×effort² + bgBonus)
 */
const { educationEnroll, gaokaoExecute, setManualSchool } = require('../../utils/api');
const { SCHOOL_TIERS, CATEGORIES, PROVINCES, predictTier } = require('../../utils/constants');
const app = getApp();

Page({
  data: {
    gameState: null,
    PROVINCES: PROVINCES,
    step: 'predict', // predict | apply | result
    provinceIdx: 0,
    effort: 0.8,
    luckMultiplier: 4.0,  // (v8) 用户选择幸运倍率 1x-8x
    schoolTier: '',
    selCategory: '',
    loading: false,
    resultOk: false,
    resultMsg: '',
    prediction: null,
    // (v7) 手动覆盖
    schoolName: '',
    manualSchoolTier: '',
    settledLuck: null, // 结算后显示的幸运倍率
  },

  onLoad() {
    const state = app.globalData.gameState;
    if (!state) { wx.showToast({ title:'请先创建游戏',icon:'none' }); setTimeout(()=>wx.navigateBack(),1000); return; }
    this.setData({ gameState: state });
    this._calc();
  },

  _calc() {
    const gs = this.data.gameState || {};
    const sv = gs.s_vector || {};
    const iq = sv.IQ || 50;
    const bg = gs.background || 'middle';
    const p = PROVINCES[this.data.provinceIdx] || PROVINCES[0];
    const pred = predictTier(iq, bg, this.data.effort, p, this.data.luckMultiplier);
    this.setData({ prediction: pred });
  },

  onProvinceChange(e) {
    this.setData({ provinceIdx: parseInt(e.detail.value) }, ()=>this._calc());
  },
  onEffortChange(e) {
    this.setData({ effort: parseFloat(e.detail.value) }, ()=>this._calc());
  },
  // (v8) 幸运倍率滑块
  onLuckChange(e) {
    this.setData({ luckMultiplier: parseFloat(e.detail.value) }, ()=>this._calc());
  },
  onSchoolInput(e) { this.setData({ schoolName: e.detail.value }); },
  onManualTierSelect(e) {
    const t = e.currentTarget.dataset.tier;
    this.setData({ manualSchoolTier: this.data.manualSchoolTier === t ? '' : t });
  },
  onSelTier(e) {
    const t = e.currentTarget.dataset.tier;
    this.setData({ schoolTier: this.data.schoolTier === t ? '' : t });
  },

  onSelCategory(e) {
    const k = e.currentTarget.dataset.key;
    this.setData({ selCategory: this.data.selCategory === k ? '' : k });
  },

  // (v8) 调用后端权威结算，传入用户选择的幸运倍率
  onSubmit() {
    const { gameState, schoolTier, selCategory, schoolName, manualSchoolTier, luckMultiplier } = this.data;
    if (!selCategory || !schoolTier) return;
    this.setData({ loading: true });
    const gs = gameState || {};

    gaokaoExecute(gs.game_id, this.data.effort, luckMultiplier)
      .then(execResult => {
        if (execResult.game_over) {
          this.setData({
            resultOk: false,
            resultMsg: '💀 高考失利\n\n' + (execResult.game_over_reason || '未能通过高考'),
            loading: false, step: 'result'
          });
          return;
        }
        const { school_tier, school_label, major, luck_multiplier } = execResult;

        return educationEnroll(gs.game_id, selCategory, school_tier)
          .then(enrollResult => {
            app.updateGameState(enrollResult.state);
            const displaySchool = schoolName.trim() || school_label;
            const catName = CATEGORIES[selCategory] ? CATEGORIES[selCategory].name : selCategory;
            const luckText = luck_multiplier ? ('\n🍀 幸运倍率: ' + luck_multiplier.toFixed(1) + 'x') : '';

            // (v7) 如果有手动学校，保存
            if (schoolName.trim()) {
              setManualSchool(gs.game_id, schoolName.trim(), manualSchoolTier).catch(() => {});
            }

            this.setData({
              resultOk: true,
              resultMsg: '🎉 录取通知！\n\n' + displaySchool + ' · ' + catName + ' · ' + (major || '') + luckText,
              settledLuck: luck_multiplier || null,
              loading: false, step: 'result'
            });
          });
      })
      .catch(() => {
        this.setData({
          resultOk: false,
          resultMsg: '😔 滑档\n\n服务器连接异常，请重试。',
          loading: false, step: 'result'
        });
      });
  },

  onNext(e) { this.setData({ step: e.currentTarget.dataset.step }); },

  enterGame() {
    wx.redirectTo({ url: '/pages/game/game' });
  },
});
