/**
 * (refactoring-v2) 填志愿页
 * 高考出分后选择学校+专业+职业意向
 */

const APP = getApp()

const SCHOOL_OPTIONS = [
  {tier:'985', label:'985/双一流', majors:['计算机科学','金融学','临床医学','法学','人工智能']},
  {tier:'211', label:'211工程',    majors:['软件工程','会计学','机械工程','新闻传播','生物工程']},
  {tier:'first_tier', label:'一本', majors:['市场营销','电气工程','护理学','教育学','汉语言文学']},
  {tier:'second_tier', label:'二本', majors:['电子商务','旅游管理','食品科学','行政管理']},
  {tier:'associate', label:'专科',    majors:['汽车维修','烹饪工艺','数控技术','护理']},
]

const CAREER_OPTIONS = [
  {value:'teacher', label:'教育培训'},
  {value:'doctor', label:'医疗卫生'},
  {value:'programmer', label:'互联网/技术'},
  {value:'freelancer', label:'自由职业'},
  {value:'business', label:'商业/管理'},
]

Page({
  data: {
    gaokaoTier: '',      // 考试结果（可从exam结果传入）
    gaokaoLabel: '',
    schoolOptions: [],
    selectedTier: '',
    selectedMajor: '',
    majorOptions: [],
    careerOptions: CAREER_OPTIONS,
    selectedCareers: [],
    canSubmit: false,
  },

  onLoad(options) {
    const tier = options.tier || 'first_tier'
    const label = options.label || '一本'
    this.setData({gaokaoTier: tier, gaokaoLabel: label})

    // 过滤可选的学校档次
    const tierOrder = ['985','211','first_tier','second_tier','associate']
    const maxIdx = tierOrder.indexOf(tier)
    const available = SCHOOL_OPTIONS.filter(s => {
      const idx = tierOrder.indexOf(s.tier)
      return idx >= 0 && idx <= maxIdx
    })
    this.setData({schoolOptions: available})
  },

  onTierSelect(e) {
    const tier = e.currentTarget.dataset.tier
    const school = SCHOOL_OPTIONS.find(s => s.tier === tier)
    this.setData({
      selectedTier: tier,
      majorOptions: school ? school.majors : [],
      selectedMajor: '',
      canSubmit: false,
    })
  },

  onMajorSelect(e) {
    const major = e.currentTarget.dataset.major
    this.setData({
      selectedMajor: major,
      canSubmit: !!this.data.selectedTier,
    })
  },

  onCareerToggle(e) {
    const val = e.currentTarget.dataset.value
    let careers = [...this.data.selectedCareers]
    const idx = careers.indexOf(val)
    if (idx >= 0) careers.splice(idx, 1)
    else careers.push(val)
    this.setData({selectedCareers: careers})
  },

  onSubmit() {
    const {selectedTier, selectedMajor, selectedCareers} = this.data
    if (!selectedTier || !selectedMajor) {
      wx.showToast({title:'请选择学校和专业', icon:'none'})
      return
    }

    wx.request({
      url: `${APP.globalData.apiBase}/game/gaokao/apply`,
      method: 'POST',
      data: {
        game_id: APP.globalData.gameId,
        school_tier: selectedTier,
        major: selectedMajor,
        career_aspirations: selectedCareers,
      },
      success(res) {
        APP.globalData.gameState = res.data.state
        wx.redirectTo({url: '/pages/game/game'})
      },
      fail() { wx.showToast({title:'网络错误', icon:'none'}) },
    })
  },
})
