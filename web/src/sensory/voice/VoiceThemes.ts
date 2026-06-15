// 感官底座 — 职业声线变体参数表

export interface VoiceTheme {
  name: string;
  pitch: number;    // 0.5-1.5
  rate: number;     // 0.5-1.5
  volume?: number;  // 0-1
}

export const VOICE_THEMES: Record<string, VoiceTheme> = {
  wealthy:    { name: '富豪',   pitch: 0.8,  rate: 0.85 },
  hacker:     { name: '黑客',   pitch: 1.2,  rate: 1.3  },
  scholar:    { name: '学者',   pitch: 1.2,  rate: 1.3  },
  politician:{ name: '政客',   pitch: 0.95, rate: 1.0  },
  artist:     { name: '艺人',   pitch: 1.15, rate: 1.1  },
  worker:     { name: '工人',   pitch: 0.9,  rate: 0.95 },
  student:    { name: '学生',   pitch: 1.0,  rate: 1.0  },
  crisis:     { name: '危机',   pitch: 0.7,  rate: 0.7  },
  death:      { name: '终末',   pitch: 0.6,  rate: 0.6  },
  default:    { name: '默认',   pitch: 1.0,  rate: 1.0  },
  narrator:   { name: '旁白',   pitch: 0.95, rate: 0.95 },
};

// 根据职业tag和属性推断当前主题
export function resolveTheme(
  careerLevel: string,
  sVector: Record<string, number>,
): string {
  const career = (careerLevel || '').toLowerCase();
  if (career.includes('programmer') || career.includes('engineer') || career.includes('researcher'))
    return 'hacker';
  if (career.includes('entrepreneur') || career.includes('investor') || career.includes('ceo'))
    return 'wealthy';
  if (career.includes('official') || career.includes('lawyer') || career.includes('politician'))
    return 'politician';
  if (career.includes('actor') || career.includes('singer') || career.includes('artist'))
    return 'artist';
  if (career.includes('worker') || career.includes('farmer') || career.includes('waiter'))
    return 'worker';
  if (career.includes('student'))
    return 'student';

  // Fallback: use highest attribute
  const dims = { W: 'wealthy', IQ: 'scholar', S_val: 'politician', E: 'artist' };
  let maxDim = 'IQ', maxV = 0;
  for (const [k, v] of Object.entries(sVector)) {
    if (v > maxV && dims[k]) { maxV = v; maxDim = k; }
  }
  return dims[maxDim] || 'default';
}
