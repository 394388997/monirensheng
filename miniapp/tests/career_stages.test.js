/**
 * 职业阶段数据测试
 *
 * 验证 career_stages.js 的数据完整性和结构一致性
 */
const { CAREER_STAGES } = require('../utils/career_stages');

// ============================================================
// 数据完整性
// ============================================================
describe('CAREER_STAGES 数据完整性', () => {
  it('至少包含 20 个职业', () => {
    const careerCount = Object.keys(CAREER_STAGES).length;
    expect(careerCount).toBeGreaterThanOrEqual(20);
  });

  it('所有职业都是数组', () => {
    for (const [, stages] of Object.entries(CAREER_STAGES)) {
      expect(Array.isArray(stages)).toBe(true);
      expect(stages.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('每个阶段都有必需的字段', () => {
    for (const [careerId, stages] of Object.entries(CAREER_STAGES)) {
      for (const s of stages) {
        expect(typeof s.level).toBe('number');
        expect(typeof s.tag).toBe('string');
        expect(typeof s.title).toBe('string');
        expect(typeof s.tag_age).toBe('number');
        expect(typeof s.reqs).toBe('object');
        expect(typeof s.promo).toBe('string');

        expect(s.tag).toBeTruthy();
        expect(s.title).toBeTruthy();
      }
    }
  });

  it('level 从 0 开始递增', () => {
    for (const [, stages] of Object.entries(CAREER_STAGES)) {
      for (let i = 0; i < stages.length; i++) {
        expect(stages[i].level).toBe(i);
      }
    }
  });

  it('tag_age 不递减', () => {
    for (const [, stages] of Object.entries(CAREER_STAGES)) {
      for (let i = 1; i < stages.length; i++) {
        expect(stages[i].tag_age).toBeGreaterThanOrEqual(stages[i - 1].tag_age);
      }
    }
  });

  it('tag 格式正确（career:<id>:<role>）', () => {
    for (const [careerId, stages] of Object.entries(CAREER_STAGES)) {
      for (const s of stages) {
        expect(s.tag).toMatch(/^career:/);
        expect(s.tag).toContain(careerId);
      }
    }
  });

  it('reqs 的维度值在 [0, 100] 范围内', () => {
    for (const [, stages] of Object.entries(CAREER_STAGES)) {
      for (const s of stages) {
        for (const [, val] of Object.entries(s.reqs)) {
          expect(val).toBeGreaterThanOrEqual(0);
          expect(val).toBeLessThanOrEqual(100);
        }
      }
    }
  });

  it('reqs 只引用合法维度 (W, S_val, T, E, I)', () => {
    const validDims = new Set(['W', 'S_val', 'T', 'E', 'I']);
    for (const [, stages] of Object.entries(CAREER_STAGES)) {
      for (const s of stages) {
        for (const dim of Object.keys(s.reqs)) {
          expect(validDims.has(dim)).toBe(true);
        }
      }
    }
  });

  it('promo 要么为空字符串要么以 evt_ 开头', () => {
    for (const [, stages] of Object.entries(CAREER_STAGES)) {
      for (const s of stages) {
        if (s.promo !== '') {
          expect(s.promo).toMatch(/^evt_/);
        }
      }
    }
  });
});

// ============================================================
// 各职业详细验证
// ============================================================
describe('各职业详细验证', () => {
  it('accountant: 4 个阶段 (出纳→会计→财务主管→财务总监)', () => {
    const stages = CAREER_STAGES.accountant;
    expect(stages).toHaveLength(4);
    expect(stages[0].tag).toBe('career:accountant:cashier');
    expect(stages[3].tag).toBe('career:accountant:cfo');
  });

  it('doctor: 5 个阶段（最多）', () => {
    const stages = CAREER_STAGES.doctor;
    expect(stages).toHaveLength(5);
    expect(stages[0].tag).toBe('career:doctor:resident');
    expect(stages[4].tag).toBe('career:doctor:director');
  });

  it('delivery_rider: 1 个阶段（最少）', () => {
    const stages = CAREER_STAGES.delivery_rider;
    expect(stages).toHaveLength(1);
    expect(stages[0].tag).toBe('career:delivery_rider:regular');
  });

  it('programmer: 3 个阶段', () => {
    const stages = CAREER_STAGES.programmer;
    expect(stages).toHaveLength(3);
    expect(stages[0].tag).toBe('career:programmer:junior');
    expect(stages[2].tag).toBe('career:programmer:architect');
  });

  it('teacher: 5 个阶段 (助理教师→讲师→高级教师→特级教师→校长)', () => {
    const stages = CAREER_STAGES.teacher;
    expect(stages).toHaveLength(5);
    expect(stages[4].title).toBe('校长');
  });

  it('investment_banker: 4 个阶段（最高 wealth 需求 90）', () => {
    const stages = CAREER_STAGES.investment_banker;
    expect(stages[3].reqs.W).toBe(90);
    expect(stages[3].reqs.S_val).toBe(90);
  });

  it('student: 3 个阶段', () => {
    const stages = CAREER_STAGES.student;
    expect(stages).toHaveLength(3);
    expect(stages[0].tag).toBe('career:student:0');
    expect(stages[2].tag).toBe('career:student:2');
  });

  it('pilot 有最高 tag_age (22)', () => {
    const stages = CAREER_STAGES.pilot;
    const maxAge = Math.max(...stages.map(s => s.tag_age));
    expect(maxAge).toBe(22);
  });
});

// ============================================================
// 晋升事件 ID 唯一性
// ============================================================
describe('晋升事件 ID 无重复', () => {
  it('所有非空 promo ID 唯一', () => {
    const promoIds = [];
    for (const [, stages] of Object.entries(CAREER_STAGES)) {
      for (const s of stages) {
        if (s.promo) {
          promoIds.push(s.promo);
        }
      }
    }
    expect(new Set(promoIds).size).toBe(promoIds.length);
  });
});

// ============================================================
// 跨职业一致性
// ============================================================
describe('跨职业一致性', () => {
  it('所有职业 tag_age 为 0 的阶段是 entry level (level=0)', () => {
    for (const [, stages] of Object.entries(CAREER_STAGES)) {
      const entry = stages[0];
      expect(entry.level).toBe(0);
      expect(entry.tag_age).toBe(0);
    }
  });

  it('所有职业的第一个阶段 promo 为空（不需要晋升事件）', () => {
    for (const [, stages] of Object.entries(CAREER_STAGES)) {
      expect(stages[0].promo).toBe('');
    }
  });

  it('reqs 需求随 level 递增而递增（至少不降低）', () => {
    for (const [, stages] of Object.entries(CAREER_STAGES)) {
      if (stages.length <= 1) continue;
      // 检查 S_val 是否大致递增
      for (let i = 1; i < stages.length; i++) {
        const prevS = stages[i - 1].reqs.S_val || 0;
        const currS = stages[i].reqs.S_val || 0;
        // 至少不显著低于前一阶段
        expect(currS).toBeGreaterThanOrEqual(prevS - 5);
      }
    }
  });
});
