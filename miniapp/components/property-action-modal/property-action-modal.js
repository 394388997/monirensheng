/**
 * property-action-modal — 资产操作弹窗
 *
 * 从 web/src/components/PropertyActionModal/PropertyActionModal.tsx 移植。
 * 展示当前资产状态的所有可选事件，支持 foresee → execute → settlement 完整流。
 *
 * Properties:
 *   visible    - 是否显示
 *   chain      - PropertyChain 对象 (family/housing/vehicle)
 *   currentTag - 当前资产标签
 *   tags       - 角色标签数组
 *   gameState  - 当前游戏状态
 *
 * Events:
 *   close      - 关闭弹窗
 */

var propertyChains = require('../../utils/property_chains');
var stepExecute = require('../../utils/api').stepExecute;
var app = getApp();

/**
 * 从 PropEvent 构建 EventDefinition（供 foresee-modal 使用）
 */
function buildEventDef(e) {
  return {
    event_id: e.eid,
    event_name: e.name + (e.nextLabel ? ' → ' + e.nextLabel : ''),
    risk_level: e.risk,
    time_cost_years: e.timeYears,
    iq_dependency: e.iqDep,
    time_config: {
      default_years: e.timeYears,
      min_years: Math.max(0.03, e.timeYears * 0.3),
      max_years: Math.min(1.2, e.timeYears * 3),
    },
  };
}

Component({
  properties: {
    visible: { type: Boolean, value: false },
    chain: { type: Object, value: null },
    currentTag: { type: String, value: '' },
    tags: { type: Array, value: [] },
    gameState: { type: Object, value: {} },
  },

  observers: {
    'visible, chain': function (visible, chain) {
      if (visible && chain) {
        this._recalc();
      }
    },
  },

  data: {
    currentState: null,
    allEvents: [],
    showParentEvents: false,
    selectedEvent: null,
    showForesee: false,
    settlement: null,
    settlementOk: false,
    settlementDelta: '',
    loadingEid: '',
    foreseeEventDef: null,
  },

  methods: {
    /**
     * 重新计算当前状态和可用事件
     */
    _recalc: function () {
      var chain = this.properties.chain;
      var tags = this.properties.tags;
      if (!chain) return;

      var currentState = propertyChains.findCurrentState(chain, tags);
      var showParentEvents = chain.id === 'family' && tags.indexOf('has_parents') !== -1;

      var allEvents = [];
      if (currentState && currentState.events) {
        allEvents = allEvents.concat(currentState.events);
      }
      if (showParentEvents && chain.parentEvents) {
        allEvents = allEvents.concat(chain.parentEvents);
      }

      this.setData({
        currentState: currentState,
        allEvents: allEvents,
        showParentEvents: showParentEvents,
        settlement: null,
        settlementOk: false,
        settlementDelta: '',
        selectedEvent: null,
        showForesee: false,
        loadingEid: '',
      });

      // 预计算每个事件的可支付性
      this._calcAfford(allEvents);
    },

    _calcAfford: function (events) {
      var sv = (this.properties.gameState.s_vector || {});
      var affordMap = {};
      for (var i = 0; i < events.length; i++) {
        var cost = events[i].cost;
        if (!cost) {
          affordMap[events[i].eid] = true;
          continue;
        }
        var afford = true;
        for (var k in cost) {
          if (!cost.hasOwnProperty(k)) continue;
          if ((sv[k] || 0) < cost[k]) { afford = false; break; }
        }
        affordMap[events[i].eid] = afford;
      }
      this.setData({ affordMap: affordMap });
    },
     * 检查属性是否满足 cost
     */
    _canAfford: function (cost) {
      if (!cost) return true;
      var sv = (this.properties.gameState.s_vector || {});
      for (var k in cost) {
        if (!cost.hasOwnProperty(k)) continue;
        if ((sv[k] || 0) < cost[k]) return false;
      }
      return true;
    },

    /**
     * 点击选择事件 → 检查条件 → 打开 foresee
     */
    onSelectEvent: function (e) {
      var pe = e.currentTarget.dataset.event;
      if (!pe) return;

      if (!this._canAfford(pe.cost)) {
        // 条件不满足 — 提示
        var missing = [];
        var sv = (this.properties.gameState.s_vector || {});
        if (pe.cost) {
          for (var k in pe.cost) {
            if (!pe.cost.hasOwnProperty(k)) continue;
            if ((sv[k] || 0) < pe.cost[k]) {
              missing.push(k + '<' + pe.cost[k]);
            }
          }
        }
        wx.showToast({ title: '条件不满足：' + missing.join(', '), icon: 'none', duration: 2000 });
        return;
      }

      this.setData({
        selectedEvent: pe,
        showForesee: true,
        foreseeEventDef: buildEventDef(pe),
      });
    },

    /**
     * foresee-modal 确认 → 执行结算
     */
    onForeseeConfirm: function (e) {
      var detail = e.detail;
      var pe = this.data.selectedEvent;
      var gameId = app.globalData.gameId;
      var gameState = this.properties.gameState;
      if (!pe || !gameId) return;

      this.setData({ showForesee: false, loadingEid: pe.eid });

      var sNum = (gameState.step_number || 0);
      var eventId = detail.event_id || pe.eid;
      var effort = detail.effort != null ? detail.effort : 0.5;

      stepExecute(gameId, eventId, effort, sNum)
        .then(function (result) {
          app.updateGameState(result.state);
          var ok = result.settlement ? result.settlement.success : true;
          this.setData({
            settlement: result.settlement,
            settlementOk: ok,
            settlementDelta: result.settlement ? (result.settlement.delta_summary || '') : '',
            loadingEid: '',
          });
        }.bind(this))
        .catch(function () {
          this.setData({ loadingEid: '' });
        }.bind(this));
    },

    /**
     * foresee-modal 取消
     */
    onForeseeCancel: function () {
      this.setData({ showForesee: false, selectedEvent: null, foreseeEventDef: null });
    },

    /**
     * 关闭弹窗
     */
    onClose: function () {
      this.setData({
        selectedEvent: null,
        showForesee: false,
        settlement: null,
      });
      this.triggerEvent('close');
    },

    /**
     * 结算后点击"完成"
     */
    onSettlementDone: function () {
      this.setData({
        settlement: null,
        settlementOk: false,
        settlementDelta: '',
        selectedEvent: null,
      });
      this.triggerEvent('close');
    },
  },
});
