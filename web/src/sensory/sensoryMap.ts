// 感官底座 — 关键词→动画/语音 映射配置表
// 语音策略：只说高光时刻，日常结算/旁白/数字变化闭嘴（太频繁）
// 动画策略：保留全部，视觉反馈不扰人

export interface SensoryRule {
  triggers: {
    textContains?: string[];     // 精确匹配关键词（≥4字避免误触发）
    componentMount?: string[];
    storePath?: string[];
  }[];
  priority: 0 | 1 | 2;
  voice?: {
    source: 'matched-text' | 'fixed' | 'none';
    fixedText?: string;
    theme?: string;
    prefix?: string;
  };
  animation?: {
    type: string;
    intensity?: number;
    duration: number;
    themed?: boolean;
    color?: string;
  }[];
  ambience?: { screenEffect?: string };
}

// ══════ 语音 P0: 只说这些 ══════
// 完美暴击、红线降临、人生终章、高考录取、毕业 — 5个高光时刻

const crit_perfect: SensoryRule = {
  triggers: [{ textContains: ['完美暴击！'] }],
  priority: 0,
  voice: { source: 'fixed', fixedText: '完美暴击！', theme: 'career', prefix: 'career' },
  animation: [
    { type: 'screen_shake', intensity: 4, duration: 600 },
    { type: 'flash_white', duration: 300 },
    { type: 'particle_burst', intensity: 5, duration: 2000, themed: true },
  ],
};

// 普通暴击：只有动画，不说话
const crit_normal: SensoryRule = {
  triggers: [{ textContains: ['暴击！'] }],
  priority: 0,
  animation: [
    { type: 'screen_shake', intensity: 2, duration: 400 },
    { type: 'particle_burst', intensity: 3, duration: 1200, themed: true },
  ],
};

const redline: SensoryRule = {
  triggers: [{ componentMount: ['GameRedlineView'] }],
  priority: 0,
  voice: { source: 'fixed', fixedText: '命运危机降临', theme: 'crisis', prefix: 'danger_drum' },
  animation: [
    { type: 'screen_red_pulse', intensity: 3, duration: 0 },
    { type: 'screen_desaturate', duration: 500 },
  ],
};

const gameover: SensoryRule = {
  triggers: [{ componentMount: ['GameOverView'] }],
  priority: 0,
  voice: { source: 'fixed', fixedText: '人生终章', theme: 'death', prefix: 'bell' },
  animation: [
    { type: 'edge_crack', intensity: 2, duration: 3000 },
  ],
};

const gaokao_success: SensoryRule = {
  triggers: [{ textContains: ['录取通知'] }],
  priority: 0,
  voice: { source: 'fixed', fixedText: '恭喜！金榜题名！', theme: 'career', prefix: 'cheer' },
  animation: [
    { type: 'confetti', intensity: 4, duration: 3000, themed: true },
    { type: 'golden_pillar', intensity: 2, duration: 1200 },
  ],
};

const graduation: SensoryRule = {
  triggers: [{ componentMount: ['GraduationModal'] }],
  priority: 0,
  voice: { source: 'fixed', fixedText: '恭喜毕业！', theme: 'career', prefix: 'cheer' },
  animation: [{ type: 'confetti', intensity: 3, duration: 2500, themed: true }],
};

// ══════ 动画专属（不说话） ══════

const settlement_success: SensoryRule = {
  triggers: [{ textContains: ['✅ 成功！'] }],
  priority: 1,
  animation: [{ type: 'golden_pillar', intensity: 1, duration: 600 }],
};

const settlement_fail: SensoryRule = {
  triggers: [{ textContains: ['❌ 失败'] }],
  priority: 1,
  animation: [{ type: 'screen_shake', intensity: 1, duration: 300 }],
};

const gaokao_fail: SensoryRule = {
  triggers: [{ textContains: ['高考失利'] }],
  priority: 0,
  animation: [
    { type: 'particle_rain', intensity: 2, duration: 2000, color: '#888' },
    { type: 'screen_desaturate', duration: 800 },
  ],
};

export const SENSORY_RULES: SensoryRule[] = [
  crit_perfect,
  crit_normal,
  redline,
  gameover,
  gaokao_success,
  gaokao_fail,
  settlement_success,
  settlement_fail,
  graduation,
];
