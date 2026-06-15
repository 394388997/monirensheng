// (v4) 游戏常量 — 与 web constants.ts 同步

var INTENT = {
  CAREER: "💼 搏杀场", FAMILY: "🏠 避风港", SELF: "🌌 自留地",
  RANDOM: "🎲 随波流", PROMOTION: "📈 晋升积累",
};

var INTENT_LIST = [
  { key: "CAREER", value: INTENT.CAREER, icon: "💼", label: "搏杀场", desc: "重心事业与财富" },
  { key: "FAMILY", value: INTENT.FAMILY, icon: "🏠", label: "避风港", desc: "重心家庭与情感" },
  { key: "SELF", value: INTENT.SELF, icon: "🌌", label: "自留地", desc: "重心时间与自我" },
  { key: "RANDOM", value: INTENT.RANDOM, icon: "🎲", label: "随波流", desc: "社交与盲盒" },
  { key: "PROMOTION", value: INTENT.PROMOTION, icon: "📈", label: "晋升积累", desc: "职业晋级之路" },
];

var RISK_LABEL = { low: "🟢 低风险", medium: "🟡 中风险", high: "🔴 高风险" };

var PRESETS = {
  wealthy: { W: 65, S_val: 60, T: 55, E: 50, I: 55, IQ: 55 },
  middle: { W: 50, S_val: 50, T: 50, E: 55, I: 50, IQ: 50 },
  working: { W: 35, S_val: 40, T: 45, E: 55, I: 50, IQ: 45 },
  rural: { W: 25, S_val: 30, T: 50, E: 60, I: 50, IQ: 40 },
  hard: { W: 15, S_val: 20, T: 40, E: 55, I: 55, IQ: 45 },
};

var DIMENSIONS = [
  { key: "W", name: "财富", icon: "💰", color: "#ffd54f" },
  { key: "S_val", name: "社会", icon: "🌐", color: "#4fc3f7" },
  { key: "T", name: "时间", icon: "⏰", color: "#ba68c8" },
  { key: "E", name: "情感", icon: "💕", color: "#ef5350" },
  { key: "I", name: "认同", icon: "🧠", color: "#66bb6a" },
  { key: "IQ", name: "智商", icon: "📚", color: "#7e57c2", isStatic: true },
  { key: "career_points", name: "职业分", icon: "⭐", color: "#ffd54f" },
];

var DIM_KEYS = ["W", "S_val", "T", "E", "I"];
var ALL_DIM_KEYS = ["W", "S_val", "T", "E", "I", "IQ"];
var DIM_ICONS = { W: "💰", S_val: "🌐", T: "⏰", E: "💕", I: "🧠", IQ: "📚" };
var DIM_LABELS = { W: "财富", S_val: "社会", T: "时间", E: "情感", I: "认同", IQ: "智商" };

var STAGE_NAMES = {
  W: ["赤贫","拮据","温饱","小康","富足"],
  S_val: ["边缘","默默无闻","体面","受尊敬","举足轻重"],
  T: ["疲于奔命","身不由己","朝九晚五","张弛有度","时间自由"],
  E: ["孤家寡人","形单影只","普通交际","温馨和睦","情深义重"],
  I: ["迷失自我","茫然若失","平淡度日","自知之明","了然于心"],
  IQ: ["迟钝","平庸","聪慧","睿智","天才"],
};
function stageIdx(v) { return v <= 15 ? 0 : v <= 30 ? 1 : v <= 50 ? 2 : v <= 70 ? 3 : v <= 85 ? 4 : 5; }

var CRIT_TIERS = {
  none: { label: "", color: "#666", mult: 1 },
  minor: { label: "✦ 暴击!", color: "#ffd54f", mult: 2 },
  major: { label: "✦✦ 大暴击!!", color: "#ffa726", mult: 4 },
  perfect: { label: "✦✦✦ 完美暴击!!!", color: "#e94560", mult: 8 },
};

var GAME_PHASE = { INIT: "init", GAOKAO: "gaokao", UNIVERSITY: "university", MAIN_LOOP: "main_loop", GAME_OVER: "game_over" };
var REDLINE = { W_CRITICAL: 10, T_CRITICAL: 15, E_CRITICAL: 15, I_CRITICAL: 15, GAMEOVER_W: 5, GAMEOVER_I: 5 };
var SCHOOL_TIERS = {
  "985": { label: "985 名校", color: "#ffd54f" },
  "211": { label: "211 重点", color: "#66bb6a" },
  first_tier: { label: "一本院校", color: "#4fc3f7" },
  second_tier: { label: "二本院校", color: "#ffa726" },
  vocational: { label: "专科院校", color: "#ef9a9a" },
};

var CATEGORIES = {
  '理工科技': { icon: '🔬', name: '理工科技', desc: '计算机·数据·建筑·航空', careers: ['programmer','data_analyst','architect','pilot'] },
  '医药卫生': { icon: '🏥', name: '医药卫生', desc: '临床·护理·心理', careers: ['doctor','counselor'] },
  '教育人文': { icon: '📖', name: '教育人文', desc: '教师·教授·传媒', careers: ['teacher','professor','journalist'] },
  '政法公管': { icon: '⚖️', name: '政法公管', desc: '法学·警务·外交', careers: ['lawyer','police_officer','diplomat'] },
  '经济商科': { icon: '💰', name: '经济商科', desc: '会计·金融·市场·传媒', careers: ['accountant','investment_banker','salesperson','content_creator'] },
  '实用技能': { icon: '🛠️', name: '实用技能', desc: '餐饮·农业·建造·物流·自由职业', careers: ['chef','farmer','construction_worker','delivery_rider','freelancer'] },
};

var EDUCATION_LABELS = {
  high_school: '🎓 高中', associate: '🎓 专科',
  bachelor: '🎓 本科', master: '🎓 硕士', doctor: '🎓 博士',
};

// (v4) 学历 → 就读年限
var EDUCATION_YEARS = {
  associate: 3, bachelor: 4, master: 2, doctor: 5,
};

// (v4) 学历晋升路径: 当前学历 → [可达学历]
var EDUCATION_PATHS = {
  high_school: ['associate', 'bachelor'],
  associate: ['bachelor'],
  bachelor: ['master'],
  master: ['doctor'],
  doctor: [],
};

// (v7) 与 web constants.ts 同步 — 15 省份含难度元数据
var PROVINCES = [
  { name: "天津", total: 68000, cutoffs: { "985":0.055, "211":0.14, "一本":0.29, "二本":0.71 }, difficulty: 8,  difficultyLabel: "容易", difficultyColor: "#66bb6a" },
  { name: "北京", total: 65000, cutoffs: { "985":0.043, "211":0.13, "一本":0.30, "二本":0.73 }, difficulty: 18, difficultyLabel: "容易", difficultyColor: "#66bb6a" },
  { name: "上海", total: 54000, cutoffs: { "985":0.040, "211":0.12, "一本":0.28, "二本":0.70 }, difficulty: 23, difficultyLabel: "容易", difficultyColor: "#66bb6a" },
  { name: "福建", total: 240000, cutoffs: { "985":0.022, "211":0.065, "一本":0.19, "二本":0.52 }, difficulty: 58, difficultyLabel: "较难", difficultyColor: "#ffa726" },
  { name: "陕西", total: 350000, cutoffs: { "985":0.022, "211":0.055, "一本":0.17, "二本":0.46 }, difficulty: 62, difficultyLabel: "较难", difficultyColor: "#ffa726" },
  { name: "湖北", total: 520000, cutoffs: { "985":0.020, "211":0.065, "一本":0.19, "二本":0.49 }, difficulty: 66, difficultyLabel: "较难", difficultyColor: "#ffa726" },
  { name: "浙江", total: 400000, cutoffs: { "985":0.019, "211":0.065, "一本":0.22, "二本":0.56 }, difficulty: 73, difficultyLabel: "极难", difficultyColor: "#ff7043" },
  { name: "江苏", total: 480000, cutoffs: { "985":0.018, "211":0.055, "一本":0.22, "二本":0.52 }, difficulty: 76, difficultyLabel: "极难", difficultyColor: "#ff7043" },
  { name: "湖南", total: 720000, cutoffs: { "985":0.014, "211":0.045, "一本":0.16, "二本":0.44 }, difficulty: 86, difficultyLabel: "极难", difficultyColor: "#ff7043" },
  { name: "山东", total: 1000000, cutoffs: { "985":0.015, "211":0.045, "一本":0.17, "二本":0.41 }, difficulty: 88, difficultyLabel: "极难", difficultyColor: "#ff7043" },
  { name: "河北", total: 880000, cutoffs: { "985":0.014, "211":0.042, "一本":0.14, "二本":0.41 }, difficulty: 92, difficultyLabel: "地狱", difficultyColor: "#e53935" },
  { name: "四川", total: 830000, cutoffs: { "985":0.013, "211":0.040, "一本":0.14, "二本":0.43 }, difficulty: 93, difficultyLabel: "地狱", difficultyColor: "#e53935" },
  { name: "广东", total: 760000, cutoffs: { "985":0.013, "211":0.038, "一本":0.13, "二本":0.46 }, difficulty: 94, difficultyLabel: "地狱", difficultyColor: "#e53935" },
  { name: "安徽", total: 670000, cutoffs: { "985":0.011, "211":0.038, "一本":0.14, "二本":0.42 }, difficulty: 95, difficultyLabel: "地狱", difficultyColor: "#e53935" },
  { name: "河南", total: 1360000, cutoffs: { "985":0.011, "211":0.038, "一本":0.12, "二本":0.36 }, difficulty: 98, difficultyLabel: "地狱", difficultyColor: "#e53935" },
];

// (v8) 二次幂律公式 + 用户选择幸运倍率 — 与后端 + Web 统一
function predictTier(iq, bgKey, effort, province, luckMultiplier) {
  luckMultiplier = luckMultiplier || 4.0;
  var BG = { wealthy:0.12, middle:0.06, working:0.02, rural:-0.04, hard:-0.08 };
  var bgBonus = BG[bgKey] || 0;
  var iqNorm = Math.max(0, (iq - 50) / 80);
  var iqBonus = 0.50 * iqNorm * iqNorm;
  var effortBonus = 0.30 * effort * effort;
  var rate = Math.min(0.95, 0.15 + iqBonus + effortBonus + bgBonus);

  var tier, color;
  if (rate >= 0.85)      { tier = "985"; color = "#ffd54f"; }
  else if (rate >= 0.75) { tier = "211"; color = "#66bb6a"; }
  else if (rate >= 0.60) { tier = "first_tier"; color = "#4fc3f7"; }
  else if (rate >= 0.40) { tier = "second_tier"; color = "#ffa726"; }
  else                   { tier = "vocational"; color = "#ef9a9a"; }

  var pct = Math.max(0.5, (1 - rate) * 100);
  var rank = Math.round(province.total * pct / 100);
  var luck = Math.max(1.0, Math.min(8.0, luckMultiplier));
  var bonusMult = luck / 4.0;

  return { tier: tier, rank: rank, pct: pct, color: color, rate: rate,
    iqBonus: iqBonus, bgBonus: bgBonus, effortBonus: effortBonus,
    luckMultiplier: luck, bonusMultiplier: bonusMult };
}

function randomName() { return "玩家" + (Math.floor(Math.random() * 9000) + 1000); }

module.exports = {
  INTENT: INTENT, INTENT_LIST: INTENT_LIST, RISK_LABEL: RISK_LABEL,
  PRESETS: PRESETS,
  DIMENSIONS: DIMENSIONS, DIM_KEYS: DIM_KEYS, ALL_DIM_KEYS: ALL_DIM_KEYS,
  DIM_ICONS: DIM_ICONS, DIM_LABELS: DIM_LABELS,
  STAGE_NAMES: STAGE_NAMES, stageIdx: stageIdx,
  CRIT_TIERS: CRIT_TIERS, GAME_PHASE: GAME_PHASE, REDLINE: REDLINE, SCHOOL_TIERS: SCHOOL_TIERS,
  CATEGORIES: CATEGORIES, EDUCATION_LABELS: EDUCATION_LABELS,
  EDUCATION_YEARS: EDUCATION_YEARS, EDUCATION_PATHS: EDUCATION_PATHS,
  PROVINCES: PROVINCES, predictTier: predictTier, randomName: randomName,
};
