// (v4) 游戏常量 — 同步 miniapp constants.js

export const INTENT = {
  CAREER: '💼 搏杀场', FAMILY: '🏠 避风港', SELF: '🌌 自留地',
  RANDOM: '🎲 随波流', PROMOTION: '📈 晋升积累',
} as const;
export type IntentKey = keyof typeof INTENT;

export interface IntentItem { key: IntentKey; value: string; icon: string; label: string; desc: string }
export const INTENT_LIST: IntentItem[] = [
  { key: 'CAREER', value: INTENT.CAREER, icon: '💼', label: '搏杀场', desc: '重心事业与财富' },
  { key: 'FAMILY', value: INTENT.FAMILY, icon: '🏠', label: '避风港', desc: '重心家庭与情感' },
  { key: 'SELF', value: INTENT.SELF, icon: '🌌', label: '自留地', desc: '重心时间与自我' },
  { key: 'RANDOM', value: INTENT.RANDOM, icon: '🎲', label: '随波流', desc: '社交与盲盒' },
  { key: 'PROMOTION', value: INTENT.PROMOTION, icon: '📈', label: '晋升积累', desc: '职业晋级之路' },
];

export const RISK_LABEL: Record<string, string> = { low: '🟢 低风险', medium: '🟡 中风险', high: '🔴 高风险' };

// (v2) FAMILY_BACKGROUNDS with presets for sliders
export const PRESETS: Record<string, Record<string, number>> = {
  wealthy: { W: 65, S_val: 60, T: 55, E: 50, I: 55, IQ: 55 },
  middle: { W: 50, S_val: 50, T: 50, E: 55, I: 50, IQ: 50 },
  working: { W: 35, S_val: 40, T: 45, E: 55, I: 50, IQ: 45 },
  rural: { W: 25, S_val: 30, T: 50, E: 60, I: 50, IQ: 40 },
  hard: { W: 15, S_val: 20, T: 40, E: 55, I: 55, IQ: 45 },
};

// (v3/v4) 7 dimensions with IQ
export interface Dimension { key: string; name: string; icon: string; color: string; isStatic?: boolean }
export const DIMENSIONS: Dimension[] = [
  { key: 'W', name: '财富', icon: '💰', color: '#ffd54f' },
  { key: 'S_val', name: '社会', icon: '🌐', color: '#4fc3f7' },
  { key: 'T', name: '时间', icon: '⏰', color: '#ba68c8' },
  { key: 'E', name: '情感', icon: '💕', color: '#ef5350' },
  { key: 'I', name: '认同', icon: '🧠', color: '#66bb6a' },
  { key: 'IQ', name: '智商', icon: '📚', color: '#7e57c2', isStatic: true },
  { key: 'career_points', name: '职业分', icon: '⭐', color: '#ffd54f' },
];
export const DIM_KEYS = ['W', 'S_val', 'T', 'E', 'I'] as const;
export const ALL_DIM_KEYS = ['W', 'S_val', 'T', 'E', 'I', 'IQ'];
export const DIM_ICONS: Record<string, string> = { W: '💰', S_val: '🌐', T: '⏰', E: '💕', I: '🧠', IQ: '📚' };
export const DIM_LABELS: Record<string, string> = { W: '财富', S_val: '社会', T: '时间', E: '情感', I: '认同', IQ: '智商' };

// (v4) 5-stage descriptions
export const STAGE_NAMES: Record<string, string[]> = {
  W: ['拮据：勉强温饱', '温饱：够吃够用', '小康：有小积蓄', '宽裕：存款六位数', '富裕：有房有车', '自由：钱不是问题'],
  S_val: ['边缘：没人注意', '普通：邻里认识', '体面：有点分量', '受尊敬：有知名度', '有影响力：人脉广', '举足轻重：行业领军'],
  T: ['被榨干：周末奢望', '忙碌：朝九晚九', '正常：双休年假', '从容：时间灵活', '宽裕：工作<30h', '自由：完全自主'],
  E: ['疏离：一个人扛', '平淡：不算亲密', '和睦：氛围温暖', '亲密：坚实后盾', '深厚：力量源泉', '温暖环绕：被爱包围'],
  I: ['迷茫：每天空虚', '不确定：随波逐流', '尚可：不后悔', '笃定：方向明确', '充实：充满意义', '圆满：成为想成为的人'],
  IQ: ['迟钝(≤85)', '平庸(85-100)', '聪慧(100-115)', '睿智(115-130)', '天才(130+)'],
};
export function stageIdx(v: number) { return v <= 15 ? 0 : v <= 30 ? 1 : v <= 50 ? 2 : v <= 70 ? 3 : v <= 85 ? 4 : 5; }

// (v3) Crit tiers
export const CRIT_TIERS: Record<string, { label: string; color: string; mult: number }> = {
  none: { label: '', color: '#666', mult: 1 },
  minor: { label: '✦ 暴击!', color: '#ffd54f', mult: 2 },
  major: { label: '✦✦ 大暴击!!', color: '#ffa726', mult: 4 },
  perfect: { label: '✦✦✦ 完美暴击!!!', color: '#e94560', mult: 8 },
};

export const GAME_PHASE = { INIT: 'init', GAOKAO: 'gaokao', UNIVERSITY: 'university', MAIN_LOOP: 'main_loop', GAME_OVER: 'game_over' } as const;
export const REDLINE = { W_CRITICAL: 10, T_CRITICAL: 15, E_CRITICAL: 15, I_CRITICAL: 15, GAMEOVER_W: 5, GAMEOVER_I: 5 } as const;
export const SCHOOL_TIERS: Record<string, { label: string; color: string }> = {
  '985': { label: '985 名校', color: '#ffd54f' }, '211': { label: '211 重点', color: '#66bb6a' },
  first_tier: { label: '一本院校', color: '#4fc3f7' }, second_tier: { label: '二本院校', color: '#ffa726' }, vocational: { label: '专科院校', color: '#ef9a9a' },
};

// (v4) 六大门类 → 职业映射
export const CATEGORIES: Record<string, { name: string; icon: string; desc: string; careers: string[] }> = {
  '理工科技': { name: '理工科技', icon: '🔬', desc: '计算机·数据·建筑·航空', careers: ['programmer','data_analyst','architect','pilot'] },
  '医药卫生': { name: '医药卫生', icon: '🏥', desc: '临床·护理·心理', careers: ['doctor','counselor'] },
  '教育人文': { name: '教育人文', icon: '📖', desc: '教师·教授·传媒', careers: ['teacher','professor','journalist'] },
  '政法公管': { name: '政法公管', icon: '⚖️', desc: '法学·警务·外交', careers: ['lawyer','police_officer','diplomat'] },
  '经济商科': { name: '经济商科', icon: '💰', desc: '会计·金融·市场·传媒', careers: ['accountant','investment_banker','salesperson','content_creator'] },
  '实用技能': { name: '实用技能', icon: '🛠️', desc: '餐饮·农业·建造·物流·自由职业', careers: ['chef','farmer','construction_worker','delivery_rider','freelancer'] },
};

// (v4) 学历标签
export const EDUCATION: Record<string, string> = {
  high_school: '🎓 高中', associate: '🎓 专科', bachelor: '🎓 本科', master: '🎓 硕士', doctor: '🎓 博士',
};

// (v4) 学历 → 就读年限
export const EDUCATION_YEARS: Record<string, number> = {
  associate: 3, bachelor: 4, master: 2, doctor: 5,
};

// (v4) 学历晋升路径: 当前学历 → [可达学历]
export const EDUCATION_PATHS: Record<string, string[]> = {
  high_school: ['associate', 'bachelor'],
  associate: ['bachelor'],
  bachelor: ['master'],
  master: ['doctor'],
  doctor: [],
};

// (v4) Random name
export function randomName() { return '玩家' + (Math.floor(Math.random() * 9000) + 1000); }

// (v7) 各省高考录取率（参考2025年实际录取数据）
export interface Province { name: string; total: number; cutoffs: Record<string,number>; difficulty: number; difficultyLabel: string; difficultyColor: string }
export const PROVINCES: Province[] = [
  // 容易省份 — 985率>4%
  { name: '天津', total: 68000, cutoffs: { '985':0.055, '211':0.14, '一本':0.29, '二本':0.71 }, difficulty: 8,  difficultyLabel: '🌿 容易',     difficultyColor: '#66bb6a' },
  { name: '北京', total: 65000, cutoffs: { '985':0.043, '211':0.13, '一本':0.30, '二本':0.73 }, difficulty: 18, difficultyLabel: '🌿 容易',     difficultyColor: '#66bb6a' },
  { name: '上海', total: 54000, cutoffs: { '985':0.040, '211':0.12, '一本':0.28, '二本':0.70 }, difficulty: 23, difficultyLabel: '🌿 容易',     difficultyColor: '#66bb6a' },
  // 较难省份 — 985率 2-3%
  { name: '福建', total: 240000, cutoffs: { '985':0.022, '211':0.065, '一本':0.19, '二本':0.52 }, difficulty: 58, difficultyLabel: '🔥 较难',     difficultyColor: '#ffa726' },
  { name: '陕西', total: 350000, cutoffs: { '985':0.022, '211':0.055, '一本':0.17, '二本':0.46 }, difficulty: 62, difficultyLabel: '🔥 较难',     difficultyColor: '#ffa726' },
  { name: '湖北', total: 520000, cutoffs: { '985':0.020, '211':0.065, '一本':0.19, '二本':0.49 }, difficulty: 66, difficultyLabel: '🔥 较难',     difficultyColor: '#ffa726' },
  // 极难省份 — 985率 1.5-2%
  { name: '浙江', total: 400000, cutoffs: { '985':0.019, '211':0.065, '一本':0.22, '二本':0.56 }, difficulty: 73, difficultyLabel: '🔥🔥 极难',   difficultyColor: '#ff7043' },
  { name: '江苏', total: 480000, cutoffs: { '985':0.018, '211':0.055, '一本':0.22, '二本':0.52 }, difficulty: 76, difficultyLabel: '🔥🔥 极难',   difficultyColor: '#ff7043' },
  { name: '湖南', total: 720000, cutoffs: { '985':0.014, '211':0.045, '一本':0.16, '二本':0.44 }, difficulty: 86, difficultyLabel: '🔥🔥 极难',   difficultyColor: '#ff7043' },
  { name: '山东', total: 1000000, cutoffs: { '985':0.015, '211':0.045, '一本':0.17, '二本':0.41 }, difficulty: 88, difficultyLabel: '🔥🔥 极难',   difficultyColor: '#ff7043' },
  // 地狱模式 — 985率<1.5%
  { name: '河北', total: 880000, cutoffs: { '985':0.014, '211':0.042, '一本':0.14, '二本':0.41 }, difficulty: 92, difficultyLabel: '🔥🔥🔥 地狱', difficultyColor: '#e53935' },
  { name: '四川', total: 830000, cutoffs: { '985':0.013, '211':0.040, '一本':0.14, '二本':0.43 }, difficulty: 93, difficultyLabel: '🔥🔥🔥 地狱', difficultyColor: '#e53935' },
  { name: '广东', total: 760000, cutoffs: { '985':0.013, '211':0.038, '一本':0.13, '二本':0.46 }, difficulty: 94, difficultyLabel: '🔥🔥🔥 地狱', difficultyColor: '#e53935' },
  { name: '安徽', total: 670000, cutoffs: { '985':0.011, '211':0.038, '一本':0.14, '二本':0.42 }, difficulty: 95, difficultyLabel: '🔥🔥🔥 地狱', difficultyColor: '#e53935' },
  { name: '河南', total: 1360000, cutoffs: { '985':0.011, '211':0.038, '一本':0.12, '二本':0.36 }, difficulty: 98, difficultyLabel: '🔥🔥🔥 地狱', difficultyColor: '#e53935' },
];

// (v8) 高考预测: 二次幂律公式 + 用户选择幸运倍率
// iq_bonus   = 0.50 * max(0, (IQ-50)/80)²
// effort_bonus = 0.30 * effort²
// rate = min(0.95, 0.15 + iq_bonus + effort_bonus + bgBonus)
export function predictTier(iq: number, bgKey: string, effort: number, province: Province, luckMultiplier: number = 4.0): { tier: string; rank: number; pct: number; color: string; rate: number; iqBonus: number; bgBonus: number; effortBonus: number; luckMultiplier: number; bonusMultiplier: number } {
  const BG: Record<string,number> = { wealthy:0.12, middle:0.06, working:0.02, rural:-0.04, hard:-0.08 };
  const bgBonus = BG[bgKey] || 0;
  const iqNorm = Math.max(0, (iq - 50) / 80);
  const iqBonus = 0.50 * iqNorm * iqNorm;
  const effortBonus = 0.30 * effort * effort;
  const rate = Math.min(0.95, 0.15 + iqBonus + effortBonus + bgBonus);

  // 用 rate 映射 tier
  let tier: string; let color: string;
  if (rate >= 0.85)      { tier = '985'; color = '#ffd54f'; }
  else if (rate >= 0.75) { tier = '211'; color = '#66bb6a'; }
  else if (rate >= 0.60) { tier = 'first_tier'; color = '#4fc3f7'; }
  else if (rate >= 0.40) { tier = 'second_tier'; color = '#ffa726'; }
  else                   { tier = 'vocational'; color = '#ef9a9a'; }

  // 排名/百分位仅展示用
  const pct = Math.max(0.5, (1 - rate) * 100);
  const rank = Math.round(province.total * pct / 100);

  const luck = Math.max(1.0, Math.min(8.0, luckMultiplier));
  const bonusMult = luck / 4.0;  // 1x→0.25, 4x→1.0, 8x→2.0

  return { tier, rank, pct, color, rate, iqBonus, bgBonus, effortBonus, luckMultiplier: luck, bonusMultiplier: bonusMult };
}
