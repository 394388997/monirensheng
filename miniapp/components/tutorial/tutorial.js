/**
 * tutorial — 新手引导遮罩
 *
 * 从 web/src/components/Tutorial/Tutorial.tsx 移植。
 * 多步引导（Init/Game/Gaokao/Ending 各 2-4 步）。
 *
 * Properties:
 *   page     - 当前页面路由名 ('init','game','gaokao','ending')
 */

var TUTORIAL_KEY = 'tutorial_completed_v1';

var STEPS = {
  init: [
    { title: '🎮 创建你的角色', desc: '调整 6 个初始属性：财富(W)决定起点，智商(IQ)决定学习效率和高考成绩，时间(T)影响自由度。', tip: '试试拖动滑块，右侧雷达图会实时变化' },
    { title: '🎯 选择开局背景', desc: '富裕开局自带房产车辆但父母期望高；赤贫开局物质匮乏但锻造坚韧品格。', tip: '新手推荐"中产"开局，难度均衡' },
  ],
  game: [
    { title: '🧭 选择人生重心', desc: '主线「搏杀场」「晋升积累」追求事业巅峰；副线「避风港」经营家庭、「自留地」发展自我、「随波流」随遇而安。', tip: '长期不选避风港会触发家庭危机' },
    { title: '📋 选择具体事件', desc: '每个意图方向会生成几个可选事件。卡片上显示预估成功率和属性变化。', tip: '注意事件的IQ依赖和风险等级' },
    { title: '⚡ 预测与调参', desc: '选中事件后会打开预测弹窗，你可以调整投入度和时间长度，实时查看成功率。', tip: '投入度越高成功率越高，但消耗也越大' },
    { title: '📊 查看实时状态', desc: '顶部状态面板显示 5 维属性和资产。点击身份卡片可进行房产、车辆、家庭等操作。', tip: '点击状态栏可查看详细视图' },
  ],
  gaokao: [
    { title: '📝 高考估分', desc: '选择你的省份，调整努力程度。系统会根据你的IQ和家庭背景实时预测录取结果。', tip: '试试拖动努力滑块，预测结果会实时刷新' },
    { title: '📚 选择专业大类', desc: '在确认页面选择专业方向。不同专业对应不同的职业路径。', tip: '系统会根据你的属性推荐最合适的专业' },
    { title: '🎓 提交与结果', desc: '确认后系统进行最终结算。考上后直接进入大学生活。', tip: '如果失利也不要灰心，可以重新创建角色再试' },
  ],
  ending: [
    { title: '🌅 人生回顾', desc: '这里展示了AI为你撰写的人生总结，以及亲朋好友眼中的你。', tip: '锁定屏幕上的通知逐条点击查看，或直接跳过看完整结局' },
  ],
};

Component({
  properties: {
    page: { type: String, value: '' },
  },

  data: {
    step: 0,
    steps: [],
    current: null,
    isLast: false,
    show: false,
  },

  observers: {
    'page': function (p) {
      if (!p) return;
      // 检查是否已完成
      var done = wx.getStorageSync(TUTORIAL_KEY) === '1';
      if (done) { this.setData({ show: false }); return; }
      var steps = STEPS[p];
      if (!steps || steps.length === 0) { this.setData({ show: false }); return; }
      this.setData({
        show: true,
        steps: steps,
        step: 0,
        current: steps[0],
        isLast: steps.length <= 1,
      });
    },
  },

  methods: {
    onNext: function () {
      var step = this.data.step;
      var steps = this.data.steps;
      var isLast = step >= steps.length - 1;
      if (isLast) {
        wx.setStorageSync(TUTORIAL_KEY, '1');
        this.setData({ show: false });
      } else {
        var next = step + 1;
        this.setData({
          step: next,
          current: steps[next],
          isLast: next >= steps.length - 1,
        });
      }
    },

    onSkip: function () {
      wx.setStorageSync(TUTORIAL_KEY, '1');
      this.setData({ show: false });
    },
  },
});
