/**
 * (v5) Property chains — 资产链定义
 *
 * 从 web/src/utils/property_chains.ts 移植。
 * 定义家庭、住房、车辆三条资产升级链，包含纯数据和工具函数。
 *
 * @module property_chains
 */

// === Wealth mapping for UI display ===
function wealthLabel(w) {
  if (w >= 90) return '1000万+';
  if (w >= 80) return '500-1000万';
  if (w >= 65) return '200-500万';
  if (w >= 50) return '80-200万';
  if (w >= 35) return '30-80万';
  if (w >= 20) return '10-30万';
  if (w >= 10) return '5-10万';
  return '<5万';
}

// ============================================================
// FAMILY_CHAIN — 家庭资产链 (7 状态)
// ============================================================

var FAMILY_CHAIN = {
  id: 'family', label: '家庭', icon: '👨‍👩‍👧',
  states: [
    {
      id: 'single', label: '单身', icon: '🧑', tag: '', next: ['dating'],
      events: [
        { eid: 'evt_prop_family_date', name: '相亲约会', desc: '红娘介绍了一个对象', risk: 'medium', timeYears: 0.1, iqDep: 0.1, isTransition: true, nextLabel: '恋爱中', reward: 'E+10 I+5' },
        { eid: 'evt_prop_family_friend_intro', name: '朋友介绍', desc: '老同学牵线认识新朋友', risk: 'low', timeYears: 0.08, iqDep: 0.05, isTransition: true, nextLabel: '恋爱中', reward: 'E+6 I+3' },
      ]
    },
    {
      id: 'dating', label: '恋爱中', icon: '💑', tag: 'in_relationship', next: ['married', 'single'],
      events: [
        { eid: 'evt_prop_family_propose', name: '求婚', desc: '策划一场浪漫的求婚仪式', risk: 'medium', timeYears: 0.15, iqDep: 0.05, isTransition: true, nextLabel: '已婚', cost: { W: 15, E: 40 }, reward: 'E+18 I+10' },
        { eid: 'evt_prop_family_date_night', name: '约会之夜', desc: '精心准备的浪漫约会', risk: 'low', timeYears: 0.05, iqDep: 0.03, isTransition: false, reward: 'E+8' },
        { eid: 'evt_prop_family_meet_parents', name: '见家长', desc: '忐忑而重要的一顿饭', risk: 'medium', timeYears: 0.08, iqDep: 0.05, isTransition: false, cost: { W: 3 }, reward: 'E+5 S_val+3 I+3' },
        { eid: 'evt_prop_family_lovers_quarrel', name: '吵架和好', desc: '冷战三天的感情修复', risk: 'low', timeYears: 0.05, iqDep: 0.03, isTransition: false, reward: 'E±' },
      ]
    },
    {
      id: 'married', label: '已婚', icon: '💒', tag: 'married', next: ['pregnant'],
      events: [
        { eid: 'evt_prop_family_try_baby', name: '备孕一胎', desc: '准备迎接第一个新生命', risk: 'medium', timeYears: 0.3, iqDep: 0.02, isTransition: true, nextLabel: '怀孕', cost: { W: 20, E: 45 }, reward: 'E+20 I+10' },
        { eid: 'evt_prop_family_anniversary', name: '结婚纪念日', desc: '精心策划周年庆祝', risk: 'low', timeYears: 0.06, iqDep: 0.03, isTransition: false, cost: { W: 5 }, reward: 'E+12' },
        { eid: 'evt_prop_family_buy_gift', name: '给伴侣买礼物', desc: '挑一件心仪已久的礼物', risk: 'low', timeYears: 0.04, iqDep: 0.02, isTransition: false, cost: { W: 3 }, reward: 'E+8' },
        { eid: 'evt_prop_family_couple_fight', name: '夫妻拌嘴', desc: '为鸡毛蒜皮的小事吵架了', risk: 'low', timeYears: 0.04, iqDep: 0.02, isTransition: false, reward: 'E-5' },
      ]
    },
    {
      id: 'pregnant', label: '怀孕中', icon: '🤰', tag: 'pregnant', next: ['has_infant'],
      events: [
        { eid: 'evt_prop_family_give_birth', name: '分娩', desc: '十月怀胎一朝分娩', risk: 'high', timeYears: 0.5, iqDep: 0.02, isTransition: true, nextLabel: '婴儿期', cost: { W: 10, E: 30 }, reward: 'E+25 I+12' },
        { eid: 'evt_prop_family_prenatal_check', name: '产检', desc: '定期产检确保母子平安', risk: 'low', timeYears: 0.04, iqDep: 0.02, isTransition: false, cost: { W: 2 }, reward: 'E+4' },
        { eid: 'evt_prop_family_baby_shopping', name: '囤婴儿用品', desc: '奶瓶尿布婴儿床大采购', risk: 'low', timeYears: 0.05, iqDep: 0.01, isTransition: false, cost: { W: 5 }, reward: 'E+5 I+3' },
      ]
    },
    {
      id: 'has_infant', label: '婴儿期', icon: '👶', tag: 'has_infant', next: ['has_toddler', 'pregnant'],
      events: [
        { eid: 'evt_prop_family_baby_grow', name: '宝宝长大', desc: '转眼间宝宝会爬了', risk: 'low', timeYears: 0.3, iqDep: 0.01, isTransition: true, nextLabel: '幼儿期', reward: 'E+10' },
        { eid: 'evt_prop_family_try_second', name: '备孕二胎', desc: '给大宝添个弟弟妹妹', risk: 'medium', timeYears: 0.3, iqDep: 0.02, isTransition: true, nextLabel: '怀孕', cost: { W: 25, E: 40 }, reward: '(二胎)' },
        { eid: 'evt_prop_family_full_moon', name: '摆满月酒', desc: '亲朋好友庆祝宝宝满月', risk: 'low', timeYears: 0.06, iqDep: 0.01, isTransition: false, cost: { W: 8 }, reward: 'E+8 S_val+5' },
        { eid: 'evt_prop_family_night_feed', name: '半夜起来喂奶', desc: '困到灵魂出窍但甘之如饴', risk: 'low', timeYears: 0.03, iqDep: 0.01, isTransition: false, reward: 'E+3 T-5' },
      ]
    },
    {
      id: 'has_toddler', label: '幼儿期', icon: '👦', tag: 'has_toddler', next: ['has_child_elementary'],
      events: [
        { eid: 'evt_prop_family_toddler_grow', name: '上幼儿园', desc: '宝宝第一天背着小书包', risk: 'low', timeYears: 0.2, iqDep: 0.01, isTransition: true, nextLabel: '小学', cost: { W: 5 }, reward: 'E+8' },
        { eid: 'evt_prop_family_kindergarten', name: '选幼儿园', desc: '公立还是私立这是个问题', risk: 'medium', timeYears: 0.12, iqDep: 0.05, isTransition: false, cost: { W: 8 }, reward: 'S_val+5' },
        { eid: 'evt_prop_family_play_date', name: '亲子乐园', desc: '周末带孩子去游乐园', risk: 'low', timeYears: 0.06, iqDep: 0.02, isTransition: false, cost: { W: 5 }, reward: 'E+8' },
      ]
    },
    {
      id: 'has_child_elementary', label: '小学', icon: '👧', tag: 'has_child_elementary', next: [],
      events: [
        { eid: 'evt_prop_family_parent_meeting', name: '家长会', desc: '坐在孩子的座位上听老师点评', risk: 'low', timeYears: 0.05, iqDep: 0.02, isTransition: false, reward: 'S_val+3' },
        { eid: 'evt_prop_family_homework', name: '辅导作业', desc: '鸡飞狗跳还是岁月静好全看题目难度', risk: 'medium', timeYears: 0.08, iqDep: 0.1, isTransition: false, reward: 'I+3' },
        { eid: 'evt_prop_family_family_trip', name: '全家出游', desc: '带孩子看世界长见识', risk: 'low', timeYears: 0.15, iqDep: 0.03, isTransition: false, cost: { W: 10 }, reward: 'E+10 I+5' },
      ]
    },
  ],
  parentEvents: [
    { eid: 'evt_prop_family_call_parents', name: '给爸妈打电话', desc: '拨通家里电话聊聊近况', risk: 'low', timeYears: 0.03, iqDep: 0.01, isTransition: false, reward: 'E+6 I+3' },
    { eid: 'evt_prop_family_visit_parents', name: '回家看望父母', desc: '趁周末回趟家吃妈妈做的饭', risk: 'low', timeYears: 0.1, iqDep: 0.02, isTransition: false, cost: { W: 3 }, reward: 'E+10' },
    { eid: 'evt_prop_family_parents_checkup', name: '陪父母体检', desc: '带爸妈做一次全面体检', risk: 'low', timeYears: 0.08, iqDep: 0.02, isTransition: false, cost: { W: 5 }, reward: 'E+8' },
    { eid: 'evt_prop_family_hospital_care', name: '父母住院陪护', desc: '请假去医院陪护住院的父母', risk: 'medium', timeYears: 0.2, iqDep: 0.02, isTransition: false, cost: { W: 8, T: -8 }, reward: 'E+10' },
    { eid: 'evt_prop_family_hire_caregiver', name: '给父母请护工', desc: '专业的事交给专业的人', risk: 'low', timeYears: 0.06, iqDep: 0.02, isTransition: false, cost: { W: 12 }, reward: 'E+5 T+5' },
    { eid: 'evt_prop_family_last_moments', name: '临终关怀', desc: '最后的时光，陪伴是最好的告别', risk: 'high', timeYears: 0.3, iqDep: 0.02, isTransition: false, reward: 'I+20 E+15' },
  ],
};

// ============================================================
// HOUSING_CHAIN — 住房资产链 (4 状态)
// ============================================================

var HOUSING_CHAIN = {
  id: 'housing', label: '房产', icon: '🏠',
  states: [
    {
      id: 'renting', label: '租房', icon: '🏠', tag: 'renting', next: ['has_apartment'],
      events: [
        { eid: 'evt_prop_house_buy_apartment', name: '买公寓', desc: '终于攒够首付买自己的小窝', risk: 'medium', timeYears: 0.15, iqDep: 0.1, isTransition: true, nextLabel: '公寓≈30-80万', cost: { W: 30 }, reward: 'W-20 S_val+5' },
      ]
    },
    {
      id: 'has_apartment', label: '公寓', icon: '🏢', tag: 'has_apartment', next: ['has_house', 'renting'],
      events: [
        { eid: 'evt_prop_house_buy_house', name: '换大房子', desc: '换一个带书房的宽敞房子', risk: 'medium', timeYears: 0.2, iqDep: 0.1, isTransition: true, nextLabel: '房子≈80-300万', cost: { W: 55 }, reward: 'W-35 S_val+12' },
        { eid: 'evt_prop_house_sell_back', name: '卖房回租', desc: '卖掉公寓回去租房缓解经济压力', risk: 'medium', timeYears: 0.12, iqDep: 0.05, isTransition: false, nextLabel: '租房', reward: 'W+15 S_val-5' },
        { eid: 'evt_prop_house_maintain', name: '房屋维修', desc: '水管漏了厕所堵了', risk: 'low', timeYears: 0.08, iqDep: 0.05, isTransition: false, cost: { W: 3 }, reward: 'W-3' },
      ]
    },
    {
      id: 'has_house', label: '房子', icon: '🏡', tag: 'has_house', next: ['has_villa', 'has_apartment'],
      events: [
        { eid: 'evt_prop_house_buy_villa', name: '买别墅', desc: '人生赢家的终极配置', risk: 'medium', timeYears: 0.25, iqDep: 0.1, isTransition: true, nextLabel: '别墅≈500万+', cost: { W: 85 }, reward: 'W-65 S_val+25' },
        { eid: 'evt_prop_house_downgrade', name: '降级换公寓', desc: '换回公寓减轻月供压力', risk: 'medium', timeYears: 0.12, iqDep: 0.05, isTransition: false, nextLabel: '公寓', reward: 'W+25 S_val-8' },
        { eid: 'evt_prop_house_maintain', name: '房屋维修', desc: '屋顶漏水物业不管', risk: 'low', timeYears: 0.08, iqDep: 0.05, isTransition: false, cost: { W: 3 }, reward: 'W-3' },
      ]
    },
    {
      id: 'has_villa', label: '别墅', icon: '🏰', tag: 'has_villa', next: ['has_house'],
      events: [
        { eid: 'evt_prop_house_sell_villa', name: '卖掉别墅', desc: '舍去浮华回归烟火', risk: 'medium', timeYears: 0.15, iqDep: 0.05, isTransition: false, nextLabel: '房子', reward: 'W+40 S_val-15' },
        { eid: 'evt_prop_house_maintain', name: '房屋维修', desc: '花园泳池地下车库总有一个要修', risk: 'low', timeYears: 0.1, iqDep: 0.05, isTransition: false, cost: { W: 8 }, reward: 'W-8' },
      ]
    },
  ],
};

// ============================================================
// VEHICLE_CHAIN — 车辆资产链 (3 状态)
// ============================================================

var VEHICLE_CHAIN = {
  id: 'vehicle', label: '车辆', icon: '🚗',
  states: [
    {
      id: 'no_car', label: '无车', icon: '🚶', tag: 'no_car', next: ['has_car'],
      events: [
        { eid: 'evt_prop_car_buy_economy', name: '买经济型轿车', desc: '代步工具终于不用挤公交了', risk: 'low', timeYears: 0.2, iqDep: 0.05, isTransition: true, nextLabel: '有车≈10-30万', cost: { W: 18 }, reward: 'W-12 S_val+3' },
      ]
    },
    {
      id: 'has_car', label: '有车', icon: '🚗', tag: 'has_car', next: ['has_luxury_car', 'no_car'],
      events: [
        { eid: 'evt_prop_car_buy_luxury', name: '换豪华轿车', desc: '开出去有面子的Dream Car', risk: 'medium', timeYears: 0.15, iqDep: 0.05, isTransition: true, nextLabel: '豪车≈50万+', cost: { W: 55 }, reward: 'W-30 S_val+8' },
        { eid: 'evt_prop_car_sell', name: '卖车', desc: '卖车回血打车出行', risk: 'low', timeYears: 0.08, iqDep: 0.02, isTransition: false, nextLabel: '无车', reward: 'W+8 S_val-3' },
        { eid: 'evt_prop_car_maintain', name: '车辆保养', desc: '换机油换滤芯安全出行', risk: 'low', timeYears: 0.06, iqDep: 0.02, isTransition: false, cost: { W: 2 }, reward: 'W-2' },
        { eid: 'evt_prop_car_road_trip', name: '自驾出游', desc: '周末开车去周边逛逛', risk: 'low', timeYears: 0.1, iqDep: 0.02, isTransition: false, cost: { W: 3 }, reward: 'E+5 T+3' },
      ]
    },
    {
      id: 'has_luxury_car', label: '豪车', icon: '🚘', tag: 'has_luxury_car', next: ['has_car'],
      events: [
        { eid: 'evt_prop_car_downgrade', name: '降级换经济车', desc: '挥别豪车回归实用主义', risk: 'low', timeYears: 0.08, iqDep: 0.02, isTransition: false, nextLabel: '有车', reward: 'W+20 S_val-5' },
        { eid: 'evt_prop_car_premium_maintain', name: '豪车保养', desc: '4S店VIP保养服务', risk: 'low', timeYears: 0.08, iqDep: 0.02, isTransition: false, cost: { W: 6 }, reward: 'W-6' },
      ]
    },
  ],
};

// ============================================================
// 工具函数
// ============================================================

var ALL_CHAINS = [FAMILY_CHAIN, HOUSING_CHAIN, VEHICLE_CHAIN];

/**
 * 根据角色 tags 查找当前状态
 * @param {object} chain
 * @param {string[]} tags
 * @returns {object|null}
 */
function findCurrentState(chain, tags) {
  // 从后往前遍历，匹配最后一个命中的状态
  for (var i = chain.states.length - 1; i >= 0; i--) {
    var s = chain.states[i];
    if (s.tag && tags.indexOf(s.tag) !== -1) return s;
  }
  // 兜底：返回第一个状态（初始状态）
  return chain.states[0];
}

// ============================================================
// 导出
// ============================================================

module.exports = {
  FAMILY_CHAIN: FAMILY_CHAIN,
  HOUSING_CHAIN: HOUSING_CHAIN,
  VEHICLE_CHAIN: VEHICLE_CHAIN,
  ALL_CHAINS: ALL_CHAINS,
  findCurrentState: findCurrentState,
  wealthLabel: wealthLabel,
};
