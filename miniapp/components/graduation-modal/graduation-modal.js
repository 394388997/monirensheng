/**
 * graduation-modal — 毕业抉择弹窗
 *
 * 从 web/src/components/GraduationModal/GraduationModal.tsx 移植。
 * 替换 game.wxml 中的内嵌毕业弹窗。
 *
 * Properties:
 *   visible        - 是否显示
 *   education      - 当前学历 (bachelor/associate/master/doctor)
 *   studentCategory - 学生门类
 *   careerLevel    - 当前职业标签
 *   careerLine     - 职业线年数
 *   tagYears       - 后端权威 tag_age_years
 *
 * Events:
 *   close          - 关闭弹窗（含已更新 gameState）
 */

var constants = require('../../utils/constants');
var api = require('../../utils/api');
var app = getApp();

var CATEGORIES = constants.CATEGORIES;
var EDUCATION_LABELS = constants.EDUCATION_LABELS;
var EDUCATION_YEARS = constants.EDUCATION_YEARS;
var EDUCATION_PATHS = constants.EDUCATION_PATHS;
var CAREER_STAGES = require('../../utils/career_stages').CAREER_STAGES;

// 职业id→中文名
var CAREER_NAMES = {
  accountant: '会计师', architect: '建筑师', chef: '厨师',
  construction_worker: '建筑工人', content_creator: '自媒体创作者',
  counselor: '心理咨询师', data_analyst: '数据分析师',
  delivery_rider: '配送员', diplomat: '外交官', doctor: '医生',
  farmer: '农民', freelancer: '自由职业者', investment_banker: '投资银行家',
  journalist: '记者', lawyer: '律师', pilot: '飞行员',
  police_officer: '警察', professor: '教授', programmer: '程序员',
  salesperson: '销售', teacher: '教师',
};

Component({
  properties: {
    visible: { type: Boolean, value: false },
    education: { type: String, value: 'bachelor' },
    studentCategory: { type: String, value: '' },
    careerLevel: { type: String, value: '' },
    careerLine: { type: Number, value: 0 },
    tagYears: { type: Number, value: 0 },
  },

  observers: {
    'visible': function (v) {
      if (v) {
        this._reset();
        this._recalc();
      }
    },
    'workCategory': function () {
      this._recalcWorkCareers();
    },
  },

  data: {
    choice: null,
    newCategory: '',
    selCareerId: '',
    workCategory: '',
    loading: false,
    chosenEdu: '',
    nextLevels: [],
    nextLevelsText: '',
    nextYears: 0,
    categoryList: [],
    totalYears: 4,
    workCareers: [],
  },

  methods: {
    _reset: function () {
      this.setData({
        choice: null,
        newCategory: this.properties.studentCategory,
        selCareerId: '',
        workCategory: this.properties.studentCategory,
        loading: false,
      });
    },

    _recalc: function () {
      var education = this.properties.education;
      var totalYears = EDUCATION_YEARS[education] || 4;
      var nextLevels = EDUCATION_PATHS[education] || [];
      var nextEdu = nextLevels.length > 0 ? nextLevels[0] : education;
      var nextLevelsText = nextLevels.map(function (l) {
        return (EDUCATION_LABELS[l] || l).replace('🎓 ', '');
      }).join(' / ');
      var nextYears = nextLevels.reduce(function (s, l) {
        return s + (EDUCATION_YEARS[l] || 0);
      }, 0);

      var categoryList = [];
      for (var k in CATEGORIES) {
        if (CATEGORIES.hasOwnProperty(k)) {
          categoryList.push({
            key: k, icon: CATEGORIES[k].icon, name: CATEGORIES[k].name,
            hasCareers: (CATEGORIES[k].careers || []).length > 0,
          });
        }
      }

      this.setData({
        totalYears: totalYears, nextLevels: nextLevels,
        nextLevelsText: nextLevelsText, nextYears: nextYears,
        chosenEdu: nextEdu, categoryList: categoryList,
      });

      this._recalcWorkCareers();
    },

    _recalcWorkCareers: function () {
      var wc = this.data.workCategory;
      var cat = CATEGORIES[wc];
      var result = [];
      if (cat && cat.careers) {
        for (var i = 0; i < cat.careers.length; i++) {
          var cid = cat.careers[i];
          var stages = CAREER_STAGES[cid];
          if (stages && stages.length > 0) {
            result.push({ id: cid, name: CAREER_NAMES[cid] || cid, entryTitle: stages[0].title || '' });
          }
        }
      }
      this.setData({ workCareers: result });
    },

    onChoice: function (e) { this.setData({ choice: e.currentTarget.dataset.choice }); },
    onSelNewCategory: function (e) { this.setData({ newCategory: e.currentTarget.dataset.key }); },

    onSelWorkCategory: function (e) {
      this.setData({ workCategory: e.currentTarget.dataset.key, selCareerId: '' });
    },

    onSelCareer: function (e) { this.setData({ selCareerId: e.currentTarget.dataset.id }); },

    onConfirm: function () {
      var that = this;
      var gameId = app.globalData.gameId;
      if (!gameId) return;

      var choice = this.data.choice;
      var education = this.properties.education;
      var nextLevels = this.data.nextLevels;
      var careerLevel = this.properties.careerLevel;
      var levelIdx = 0;
      if (careerLevel) {
        var parts = careerLevel.split(':');
        levelIdx = parseInt(parts[parts.length - 1]) || 0;
      }
      var nextStudentTag = 'career:student:' + (levelIdx + 1);
      var newEdu = choice === 'study' && nextLevels.length > 0 ? nextLevels[0] : education;

      this.setData({ loading: true });

      api.educationGraduate(gameId, choice, {
        newCategory: choice === 'study' ? this.data.newCategory : undefined,
        careerId: choice === 'work' ? this.data.selCareerId : undefined,
        educationLevel: newEdu,
        promoteToTag: choice === 'study' ? nextStudentTag : undefined,
      }).then(function (res) {
        app.updateGameState(res.state);
        wx.removeStorageSync('career_line_' + gameId);
        wx.removeStorageSync('life_line_' + gameId);
        that.setData({ loading: false });
        that.triggerEvent('close', { state: res.state });
      }).catch(function () {
        that.setData({ loading: false });
      });
    },

    onBack: function () { this.setData({ choice: null }); },
    onClose: function () { this.triggerEvent('close'); },
  },
});
