/**
 * career-panel — 职业阶段面板
 *
 * 从 web/src/components/CareerPanel/CareerPanel.tsx 移植。
 * 展示职业阶段进度条、双轨制（学生）、晋升条件、学生动作按钮。
 *
 * Properties:
 *   careerLevel     - 当前职业tag (如 "career:programmer:junior")
 *   education       - 学历 (如 "bachelor")
 *   studentCategory - 学生门类
 *   careerPoints    - 职业分
 *   careerLine      - 职业线年数 (v4)
 *   lifeLine        - 生活线年数 (v4)
 *   compact         - 紧凑模式
 *
 * Events:
 *   studentaction   - 学生点击动作按钮 (detail: { action })
 */

var CAREER_STAGES = require('../../utils/career_stages').CAREER_STAGES;

// 学历→年数映射
var EDUCATION_YEARS = {
  high_school: 3, associate: 3, bachelor: 4, master: 2, doctor: 5,
};
// 学历→标签
var EDUCATION_LABELS = {
  high_school: '🎓 高中', associate: '🎓 专科',
  bachelor: '🎓 本科', master: '🎓 硕士', doctor: '🎓 博士',
};

// 职业id→中文名（career_stages.js 不含顶层name，这里补充）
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

/**
 * 从 tag 解析 career_id 和当前 level_index
 * @param {string} tag - 如 "career:programmer:junior" 或 "career:student:0"
 * @returns {{careerId:string, levelIdx:number}|null}
 */
function parseTag(tag) {
  if (!tag || tag.indexOf('career:') !== 0) return null;
  var parts = tag.replace('career:', '').split(':');
  if (parts.length >= 2) {
    var last = parts[parts.length - 1];
    var levelIdx = parseInt(last);
    if (!isNaN(levelIdx)) {
      return { careerId: parts.slice(0, -1).join(':') || parts[0], levelIdx: levelIdx };
    }
    // 从 career_stages 查找匹配
    var tagSuffix = parts.slice(1).join(':');
    for (var cid in CAREER_STAGES) {
      if (!CAREER_STAGES.hasOwnProperty(cid)) continue;
      var stages = CAREER_STAGES[cid];
      for (var i = 0; i < stages.length; i++) {
        var s = stages[i];
        if (s.tag === 'career:' + cid + ':' + tagSuffix || s.tag === tag) {
          return { careerId: cid, levelIdx: s.level };
        }
      }
    }
  }
  return null;
}

Component({
  properties: {
    careerLevel: { type: String, value: '' },
    education: { type: String, value: '' },
    studentCategory: { type: String, value: '' },
    careerPoints: { type: Number, value: 0 },
    careerLine: { type: Number, value: 0 },
    lifeLine: { type: Number, value: 0 },
    compact: { type: Boolean, value: false },
  },

  observers: {
    'careerLevel, education, studentCategory, careerPoints, careerLine, lifeLine': function () {
      this._recalc();
    },
  },

  lifetimes: {
    attached: function () {
      this._recalc();
    },
  },

  methods: {
    _recalc: function () {
      var careerLevel = this.properties.careerLevel;
      var education = this.properties.education;
      var studentCategory = this.properties.studentCategory;
      var careerPoints = this.properties.careerPoints;
      var careerLine = this.properties.careerLine;
      var lifeLine = this.properties.lifeLine;

      var parsed = careerLevel ? parseTag(careerLevel) : null;
      var careerId = parsed ? parsed.careerId : null;
      var currentLevel = parsed ? parsed.levelIdx : 0;
      var stages = careerId && CAREER_STAGES[careerId] ? CAREER_STAGES[careerId] : [];
      var currentStage = null;
      for (var i = 0; i < stages.length; i++) {
        if (stages[i].level === currentLevel) { currentStage = stages[i]; break; }
      }
      var isStudent = careerId === 'student';
      var totalYears = EDUCATION_YEARS[education] || 4;
      var careerName = CAREER_NAMES[careerId] || (careerId ? careerId : '');
      var isEmpty = !careerLevel || !parsed || stages.length === 0;

      // 构建带状态标记的阶段数组
      var displayStages = [];
      for (var j = 0; j < stages.length; j++) {
        displayStages.push({
          title: stages[j].title,
          tag: stages[j].tag,
          level: stages[j].level,
          isPast: j < currentLevel,
          isCurrent: j === currentLevel,
          isFuture: j > currentLevel,
          reqs: stages[j].reqs,
        });
      }

      // 下一阶段晋升条件
      var nextPromo = null;
      if (!isStudent && currentLevel < stages.length - 1) {
        var nextStage = stages[currentLevel + 1];
        var reqsText = '';
        if (nextStage.reqs) {
          var reqPairs = [];
          for (var rk in nextStage.reqs) {
            if (nextStage.reqs.hasOwnProperty(rk)) {
              reqPairs.push(rk + '≥' + nextStage.reqs[rk]);
            }
          }
          reqsText = reqPairs.join(', ');
        }
        nextPromo = { title: nextStage.title, reqs: reqsText };
      }

      this.setData({
        isEmpty: isEmpty,
        careerName: careerName,
        currentTitle: currentStage ? currentStage.title : (stages.length > 0 ? stages[0].title : ''),
        isStudent: isStudent,
        totalYears: totalYears,
        totalYearsText: totalYears.toFixed(0),
        careerLineText: (careerLine || 0).toFixed(1),
        lifeLineText: (lifeLine || 0).toFixed(1),
        careerLinePct: Math.min(100, ((careerLine || 0) / totalYears) * 100),
        lifeLinePct: Math.min(100, ((lifeLine || 0) / totalYears) * 100),
        careerPointsRounded: Math.round(careerPoints || 0),
        careerPointsPct: Math.min(100, careerPoints || 0),
        displayStages: displayStages,
        currentLevel: currentLevel,
        stageCount: stages.length,
        nextPromo: nextPromo,
        educationLabel: EDUCATION_LABELS[education] || education,
        studentCategoryText: studentCategory || '',
        isHighestLevel: currentLevel >= stages.length - 1,
        hasOnlyOneStage: stages.length === 1,
        // 学生动作按钮状态
        canEarlyGraduate: (careerLine || 0) >= totalYears * 0.8,
        canEarlyWork: (careerLine || 0) >= totalYears * 0.5,
        isBachelor: education === 'bachelor',
        isAssociate: education === 'associate',
      });
    },

    /**
     * 学生动作 → 触发 studentaction 事件
     */
    onStudentAction: function (e) {
      var action = e.currentTarget.dataset.action;
      this.triggerEvent('studentaction', { action: action });
    },
  },
});
