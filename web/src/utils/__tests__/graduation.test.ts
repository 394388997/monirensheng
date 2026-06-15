import { describe, it, expect } from 'vitest';
import { EDUCATION_YEARS } from '../constants';

/**
 * 双轨制毕业判定逻辑（纯函数测试，不依赖 React）
 */

function checkGraduation(
  careerLine: number,
  lifeLine: number,
  education: string,
  isStudent: boolean,
): { canGraduate: boolean; canEarlyGraduate: boolean; canEarlyWork: boolean } {
  if (!isStudent) return { canGraduate: false, canEarlyGraduate: false, canEarlyWork: false };
  const required = EDUCATION_YEARS[education] || 4;
  return {
    canGraduate: careerLine >= required,
    canEarlyGraduate: careerLine >= required * 0.8,
    canEarlyWork: careerLine >= required * 0.5,
  };
}

function addLineTime(
  intent: string,
  timeCost: number,
  eventId: string,
  currentCareer: number,
  currentLife: number,
  maxLife: number,
): { career: number; life: number } {
  const careerIntents = ['💼 搏杀场', '📈 晋升积累'];
  const lifeIntents = ['🌌 自留地', '🏠 避风港', '🎲 随波流'];
  const isFallback = eventId?.startsWith('evt_plain_day');
  const ratio = isFallback ? 0.5 : 1.0;

  let career = currentCareer;
  let life = currentLife;
  if (careerIntents.includes(intent)) {
    career += timeCost * ratio;
  } else if (lifeIntents.includes(intent)) {
    life = Math.min(maxLife, life + timeCost);
  }
  return { career, life };
}

describe('checkGraduation', () => {
  it('本科 4 年, careerLine=4.0 → 可毕业', () => {
    const r = checkGraduation(4.0, 0, 'bachelor', true);
    expect(r.canGraduate).toBe(true);
  });

  it('本科 4 年, careerLine=3.5 → 不可毕业, 可提前毕业, 可提前就业', () => {
    const r = checkGraduation(3.5, 0, 'bachelor', true);
    expect(r.canGraduate).toBe(false);
    expect(r.canEarlyGraduate).toBe(true);
    expect(r.canEarlyWork).toBe(true);
  });

  it('本科 4 年, careerLine=2.0 → 可提前就业', () => {
    const r = checkGraduation(2.0, 0, 'bachelor', true);
    expect(r.canGraduate).toBe(false);
    expect(r.canEarlyGraduate).toBe(false);
    expect(r.canEarlyWork).toBe(true);
  });

  it('专科 3 年, careerLine=3.0 → 可毕业', () => {
    const r = checkGraduation(3.0, 0, 'associate', true);
    expect(r.canGraduate).toBe(true);
  });

  it('硕士 2 年, careerLine=2.0 → 可毕业', () => {
    const r = checkGraduation(2.0, 0, 'master', true);
    expect(r.canGraduate).toBe(true);
  });

  it('非学生 → 全 false', () => {
    const r = checkGraduation(10, 0, 'bachelor', false);
    expect(r.canGraduate).toBe(false);
    expect(r.canEarlyGraduate).toBe(false);
    expect(r.canEarlyWork).toBe(false);
  });
});

describe('addLineTime', () => {
  it('搏杀场 → careerLine +timeCost', () => {
    const r = addLineTime('💼 搏杀场', 0.4, 'evt_career', 0, 0, 4);
    expect(r.career).toBe(0.4);
    expect(r.life).toBe(0);
  });

  it('晋升积累 → careerLine +timeCost', () => {
    const r = addLineTime('📈 晋升积累', 0.3, 'evt_promo', 0, 0, 4);
    expect(r.career).toBe(0.3);
  });

  it('自留地 → lifeLine +timeCost', () => {
    const r = addLineTime('🌌 自留地', 0.3, 'evt_leisure', 0, 0, 4);
    expect(r.career).toBe(0);
    expect(r.life).toBe(0.3);
  });

  it('fallback 打折 50%', () => {
    const r = addLineTime('💼 搏杀场', 0.4, 'evt_plain_day_fb1', 0, 0, 4);
    expect(r.career).toBe(0.2); // 50%
  });

  it('lifeLine 封顶', () => {
    const r = addLineTime('🌌 自留地', 3.0, 'evt_leisure', 0, 3.5, 4);
    expect(r.life).toBe(4.0); // capped at 4
  });
});
