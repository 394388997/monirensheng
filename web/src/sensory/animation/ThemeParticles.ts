// 感官底座 — 职业粒子主题映射

export interface ParticleTheme {
  name: string;
  primaryColor: string;
  secondaryColor: string;
  particleSrc?: string;   // PNG path (when available)
  particleChar?: string;  // Fallback: emoji/char
}

export const PARTICLE_THEMES: Record<string, ParticleTheme> = {
  default:     { name: '默认',  primaryColor: '#FFD700', secondaryColor: '#FF6B6B', particleChar: '✦' },
  hacker:      { name: '黑客',  primaryColor: '#00FF41', secondaryColor: '#0D0D0D', particleChar: '0' },
  wealthy:     { name: '富豪',  primaryColor: '#FFD700', secondaryColor: '#8B0000', particleChar: '💰' },
  politician:  { name: '政客',  primaryColor: '#CC0000', secondaryColor: '#FFD700', particleChar: '★' },
  artist:      { name: '艺人',  primaryColor: '#FF69B4', secondaryColor: '#FFD700', particleChar: '⭐' },
  scholar:     { name: '学者',  primaryColor: '#4169E1', secondaryColor: '#FFFFFF', particleChar: '📖' },
  worker:      { name: '工人',  primaryColor: '#8B4513', secondaryColor: '#D2691E', particleChar: '⚙' },
};

export function resolveParticleTheme(careerTheme: string): ParticleTheme {
  return PARTICLE_THEMES[careerTheme] || PARTICLE_THEMES.default;
}
