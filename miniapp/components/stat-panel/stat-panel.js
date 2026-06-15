/**
 * stat-panel — 五维属性面板
 *
 * Props:
 *   name       - 角色名
 *   age        - 当前年龄
 *   sVector    - { W, S_val, T, E, I }
 *   tags       - 标签列表
 *   careerLevel - 职业等级（可选）
 *   housingState - 住房状态（可选）
 *   vehicleState - 车辆状态（可选）
 *   familyState  - 子女状态（可选）
 *   parentsState - 父母状态（可选）
 *   modifierSummary - 被动修饰汇总 { W: +8, T: -3, ... }
 *   compact    - 精简模式（只显示概要行）
 *   showExtra  - 是否展示职业/住房/家庭行
 */

const { DIMENSIONS } = require('../../utils/constants');

/**
 * 将 sVector 数值对象格式化为整数字符串 map
 * { W: 52.8, S_val: 41.2 } → { W: '53', S_val: '41', ... }
 */
function formatValueMap(sVector) {
  const map = {};
  if (!sVector) return map;
  Object.keys(sVector).forEach((k) => {
    map[k] = (sVector[k] || 0).toFixed(0);
  });
  return map;
}

/**
 * 将 DIMENSIONS 与数值 map 合并为展示用数组
 */
function buildDisplayDimensions(sVector) {
  return DIMENSIONS.map((dim) => ({
    ...dim,
    value: sVector ? (sVector[dim.key] || 0) : 0,
    valueText: sVector ? (sVector[dim.key] || 0).toFixed(0) : '0',
  }));
}

Component({
  properties: {
    name: { type: String, value: '无名氏' },
    age: { type: Number, value: 18.0 },
    sVector: {
      type: Object,
      value: { W: 50, S_val: 50, T: 50, E: 50, I: 50 },
      observer: '_onSVectorChange',
    },
    tags: { type: Array, value: [] },
    careerLevel: { type: String, value: '' },
    housingState: { type: String, value: '' },
    vehicleState: { type: String, value: '' },
    familyState: { type: String, value: '' },
    parentsState: { type: String, value: '' },
    modifierSummary: { type: Object, value: {} },
    compact: { type: Boolean, value: false },
    showExtra: { type: Boolean, value: true },
    // (v4) 学历 + 学生门类
    education: { type: String, value: '' },
    studentCategory: { type: String, value: '' },
  },

  data: {
    dimensions: DIMENSIONS,
    sVectorDisplay: formatValueMap({ W: 50, S_val: 50, T: 50, E: 50, I: 50 }),
    displayDimensions: buildDisplayDimensions({ W: 50, S_val: 50, T: 50, E: 50, I: 50 }),
  },

  lifetimes: {
    attached() {
      this._onSVectorChange(this.properties.sVector);
    },
  },

  methods: {
    /**
     * sVector 变化时重新计算 WXML 展示值
     */
    _onSVectorChange(newVal) {
      this.setData({
        sVectorDisplay: formatValueMap(newVal),
        displayDimensions: buildDisplayDimensions(newVal),
      });
    },

    /**
     * 获取属性条宽度百分比
     */
    getBarWidth(value) {
      return Math.max(0, Math.min(100, value));
    },

    /**
     * 获取修饰符号显示文本
     */
    getModifierText(dimKey) {
      const mod = this.properties.modifierSummary;
      if (!mod || !mod[dimKey] || mod[dimKey] === 0) return '';
      const v = mod[dimKey];
      const sign = v > 0 ? '+' : '';
      return `(${sign}${v})`;
    },

    /**
     * 获取住房显示文本
     */
    getHousingLabel(state) {
      const map = {
        renting: '🏠 租房',
        has_apartment: '🏢 有公寓',
        has_house: '🏡 有房',
        has_villa: '🏰 别墅',
      };
      return map[state] || '';
    },

    /**
     * 获取车辆显示文本
     */
    getVehicleLabel(state) {
      const map = {
        no_car: '🚶 无车',
        has_car: '🚗 有车',
        has_luxury_car: '🚘 豪车',
      };
      return map[state] || '';
    },

    /**
     * 获取家庭状态显示文本
     */
    getFamilyStateLabel(state) {
      const map = {
        has_infant: '👶 婴儿期',
        has_toddler: '👦 幼儿期',
        has_child_elementary: '👧 小学阶段',
        has_child_junior: '🧒 初中阶段',
        has_child_high: '👩 高中阶段',
        has_child_college: '👨 大学阶段',
        has_child_working: '🧑 子女已工作',
      };
      return map[state] || (state ? state : '');
    },

    /**
     * 获取父母状态显示文本
     */
    getParentsStateLabel(state) {
      const map = {
        parents_alive: '👴 父母健在',
        parents_aging: '👴 父母年迈',
        parents_ill: '🏥 父母生病',
        parents_critical: '🚨 父母病重',
      };
      return map[state] || '';
    },
  },
});
