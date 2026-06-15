/**
 * identity-pool — iOS 风格身份模块翻转卡片
 *
 * 从 web/src/components/IdentityPool/IdentityPool.tsx 移植。
 * 3 模块: 职业、家庭、住房。长按翻转查看详情，点击打开资产操作弹窗。
 *
 * Properties:
 *   careerLevel, education, studentCategory, housingState, vehicleState,
 *   parentsState, tags, careerLine, lifeLine, gameState
 *
 * Events:
 *   studentaction  — 学生动作 (与 career-panel 相同事件)
 */

var propertyChains = require('../../utils/property_chains');
var careerStages = require('../../utils/career_stages').CAREER_STAGES;
var constants = require('../../utils/constants');

var EDUCATION_YEARS = constants.EDUCATION_YEARS;
var EDUCATION_LABELS = constants.EDUCATION_LABELS;

var CAREER_NAMES = {
  accountant: '会计师', architect: '建筑师', chef: '厨师',
  construction_worker: '建筑工人', content_creator: '自媒体创作者',
  counselor: '心理咨询师', data_analyst: '数据分析师',
  delivery_rider: '配送员', diplomat: '外交官', doctor: '医生',
  farmer: '农民', freelancer: '自由职业者', investment_banker: '投资银行家',
  journalist: '记者', lawyer: '律师', pilot: '飞行员',
  police_officer: '警察', professor: '教授', programmer: '程序员',
  salesperson: '销售', teacher: '教师', student: '学生',
};

var HOUSING_LABELS = {
  renting: '租房', has_apartment: '公寓', has_house: '有房', has_villa: '别墅',
};
var VEHICLE_LABELS = {
  no_car: '无车', has_car: '有车', has_luxury_car: '豪车',
};

function careerName(tag) {
  if (!tag || tag.indexOf('career:') !== 0) return '待业';
  var id = tag.replace('career:', '').split(':')[0];
  return CAREER_NAMES[id] || id;
}

function findFamilyLabel(tags) {
  if (!tags) return '单身';
  var states = propertyChains.FAMILY_CHAIN.states;
  for (var i = states.length - 1; i >= 0; i--) {
    if (states[i].tag && tags.indexOf(states[i].tag) !== -1) return states[i].label;
  }
  return '单身';
}

Component({
  properties: {
    careerLevel: { type: String, value: '' },
    education: { type: String, value: '' },
    studentCategory: { type: String, value: '' },
    housingState: { type: String, value: '' },
    vehicleState: { type: String, value: '' },
    parentsState: { type: String, value: '' },
    tags: { type: Array, value: [] },
    careerLine: { type: Number, value: 0 },
    lifeLine: { type: Number, value: 0 },
    gameState: { type: Object, value: {} },
  },

  observers: {
    'careerLevel, education, housingState, vehicleState, tags': function () {
      this._recalc();
    },
  },

  data: {
    modules: [],
    flippedIds: [],
    propModalVisible: false,
    propModalChain: null,
    propModalTag: '',
    longPressTimers: {},
  },

  lifetimes: {
    attached: function () { this._recalc(); },
  },

  methods: {
    _recalc: function () {
      var props = this.properties;
      var isStudent = props.careerLevel && props.careerLevel.indexOf('career:student') === 0;
      var cn = careerName(props.careerLevel);
      var totalYears = EDUCATION_YEARS[props.education] || 4;
      var tags = props.tags || [];

      var modules = [
        {
          id: 'career',
          icon: '💼',
          label: cn,
          sub: isStudent
            ? (EDUCATION_LABELS[props.education] || '大学') + ' · ' + (props.careerLine || 0).toFixed(1) + '/' + totalYears + '年'
            : '',
          dot: isStudent ? 'red' : 'green',
          backText: isStudent
            ? '所需年限: ' + totalYears + '年\n毕业方向: 就业/深造'
            : '职业收入 +20/步',
        },
        {
          id: 'family',
          icon: '👨‍👩‍👧',
          label: findFamilyLabel(tags),
          sub: tags.indexOf('has_parents') !== -1 ? '父母健在' : '',
          dot: (tags.indexOf('married') !== -1 || tags.indexOf('has_infant') !== -1 || tags.indexOf('has_toddler') !== -1 || tags.indexOf('has_child_elementary') !== -1) ? 'red' : 'none',
          backText: '消耗: -10时间/步\n收益: +5情绪/步',
        },
        {
          id: 'housing',
          icon: '🏠',
          label: HOUSING_LABELS[props.housingState] || '租房',
          sub: VEHICLE_LABELS[props.vehicleState] || '',
          dot: props.housingState === 'renting' ? 'red' : 'green',
          backText: props.housingState === 'has_villa'
            ? '资产增值 +5/步' : props.housingState === 'renting'
            ? '消耗: -5财富/步\n可购房升级' : '资产稳定',
        },
      ];

      this.setData({ modules: modules });
    },

    /**
     * 长按开始 — 600ms 后翻转
     */
    onTouchStart: function (e) {
      var id = e.currentTarget.dataset.id;
      var that = this;
      var timer = setTimeout(function () {
        var flipped = that.data.flippedIds.concat([id]);
        that.setData({ flippedIds: flipped });
      }, 600);
      this.data.longPressTimers[id] = timer;
    },

    /**
     * 触摸结束 — 取消长按
     */
    onTouchEnd: function (e) {
      var id = e.currentTarget.dataset.id;
      var timer = this.data.longPressTimers[id];
      if (timer) {
        clearTimeout(timer);
        this.data.longPressTimers[id] = null;
      }
      // 如果已翻转，点击取消翻转
      var flippedIds = this.data.flippedIds;
      var idx = flippedIds.indexOf(id);
      if (idx !== -1) {
        var newFlipped = flippedIds.filter(function (x) { return x !== id; });
        this.setData({ flippedIds: newFlipped });
      }
    },

    /**
     * 点击模块 → 打开资产操作弹窗（非翻转状态）
     */
    onModuleClick: function (e) {
      var id = e.currentTarget.dataset.id;
      // 如果已翻转，不处理（touchEnd 会取消翻转）
      if (this.data.flippedIds.indexOf(id) !== -1) return;

      if (id === 'housing') {
        this.setData({
          propModalVisible: true,
          propModalChain: propertyChains.HOUSING_CHAIN,
          propModalTag: this.properties.housingState || 'renting',
        });
      } else if (id === 'family') {
        this.setData({
          propModalVisible: true,
          propModalChain: propertyChains.FAMILY_CHAIN,
          propModalTag: this.properties.parentsState || 'parents_alive',
        });
      }
      // career card: no action for now
    },

    onPropModalClose: function () {
      this.setData({ propModalVisible: false, propModalChain: null, propModalTag: '' });
    },
  },
});
