/**
 * Web 前端集成测试
 *
 * 覆盖：store → format → constants → property_chains 全链路
 * 不依赖后端 API，纯前端逻辑集成
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { useGameStore } from '../stores/gameStore';
import { formatPercent, formatDelta, formatDeltaList, formatEffort, formatAge, formatSchoolTier, formatBackgroundName, formatDeltaWithLabel, getRateColorHex, getRiskColor } from '../utils/format';
import { predictTier, stageIdx, INTENT_LIST, PRESETS, STAGE_NAMES, CRIT_TIERS, EDUCATION_YEARS, EDUCATION_PATHS, DIMENSIONS, DIM_KEYS, REDLINE } from '../utils/constants';
import { wealthLabel, findCurrentState, FAMILY_CHAIN, HOUSING_CHAIN, VEHICLE_CHAIN, ALL_CHAINS } from '../utils/property_chains';
import { CAREER_STAGES } from '../utils/career_stages';

// ============================================================
// 场景 1: 游戏初始化 → 存储状态 (store + localStorage)
// ============================================================
describe('集成: 游戏初始化流程', () => {
  beforeEach(() => {
    localStorage.clear();
    useGameStore.setState({
      gameId: null,
      gameState: null,
      loading: false,
      loadingText: '加载中...',
      toast: { message: '', type: 'none', visible: false },
    });
  });

  it('创建游戏 → 设置状态 → 加载中 → 完成', () => {
    // Step 1: 显示加载
    useGameStore.getState().showLoading('创建角色中...');
    expect(useGameStore.getState().loading).toBe(true);
    expect(useGameStore.getState().loadingText).toBe('创建角色中...');

    // Step 2: 设置游戏数据
    const gameState = {
      character_name: '小明',
      age: 18,
      s_vector: { W: 50, S_val: 45, T: 60, E: 55, I: 40, IQ: 50 },
      tags: ['has_parents', 'high_school'],
      phase: 'gaokao',
    };
    useGameStore.getState().setCurrentGame('game-001', gameState);
    expect(useGameStore.getState().gameId).toBe('game-001');
    expect(localStorage.getItem('currentGameId')).toBe('game-001');

    // Step 3: 完成加载
    useGameStore.getState().hideLoading();
    expect(useGameStore.getState().loading).toBe(false);

    // Step 4: 显示成功提示
    useGameStore.getState().showToast('角色创建成功', 'success');
    expect(useGameStore.getState().toast.type).toBe('success');
  });

  it('加载存档 → 更新状态', () => {
    useGameStore.getState().setCurrentGame('saved-game', { W: 80 });
    useGameStore.getState().updateGameState({ W: 80, S_val: 65, T: 55 });

    const s = useGameStore.getState();
    expect(s.gameState).toEqual({ W: 80, S_val: 65, T: 55 });
  });

  it('游戏结束 → 清空状态', () => {
    useGameStore.getState().setCurrentGame('g1', { W: 50 });
    useGameStore.getState().showToast('游戏结束', 'info');

    useGameStore.getState().clearCurrentGame();
    expect(useGameStore.getState().gameId).toBeNull();
    expect(useGameStore.getState().gameState).toBeNull();
    expect(localStorage.getItem('currentGameId')).toBeNull();
  });
});

// ============================================================
// 场景 2: 高考预测流程 (constants → format)
// ============================================================
describe('集成: 高考预测与展示', () => {
  const beijing = { name: '北京', total: 65000, cutoffs: { '985': 0.045, '211': 0.14, '一本': 0.32, '二本': 0.76 }, difficulty: 18, difficultyLabel: '🌿 容易', difficultyColor: '#66bb6a' };

  it('天才+富裕+全额投入 → 985 → 格式化展示', () => {
    const prediction = predictTier(100, 'wealthy', 1.0, beijing);
    expect(prediction.tier).toBe('985');

    const schoolLabel = formatSchoolTier(prediction.tier);
    expect(schoolLabel).toBe('985 名校');

    const ratePct = formatPercent(prediction.rate);
    expect(ratePct).toBeTruthy();
    expect(ratePct.endsWith('%')).toBe(true);

    const bgName = formatBackgroundName('wealthy');
    expect(bgName).toBe('富裕家庭');
  });

  it('贫困+低智+敷衍 → 专科 → 展示', () => {
    const prediction = predictTier(20, 'hard', 0.2, beijing);
    expect(prediction.tier).toBe('vocational');

    const schoolLabel = formatSchoolTier(prediction.tier);
    expect(schoolLabel).toBe('专科院校');

    const bgName = formatBackgroundName('hardship');
    expect(bgName).toBe('困境家庭');
  });
});

// ============================================================
// 场景 3: 事件结算结果展示 (format)
// ============================================================
describe('集成: 事件结算展示', () => {
  it('结算 delta → formatDeltaList → 拼接展示', () => {
    const delta = { W: 10, S_val: 5, T: -8, E: 0, I: 3 };
    const result = formatDeltaList(delta);

    // 应该包含财富+10.0, 社会+5.0, 时间-8.0, 认同+3.0（E=0 过滤掉）
    expect(result).toContain('财富');
    expect(result).toContain('社会');
    expect(result).toContain('时间');
    expect(result).toContain('认同');
    expect(result).not.toContain('情感'); // E=0 被过滤
  });

  it('空 delta → "无变化"', () => {
    expect(formatDeltaList(null)).toBe('无变化');
    expect(formatDeltaList(undefined)).toBe('无变化');
  });

  it('成功率 → 颜色映射', () => {
    const green = getRateColorHex(0.85);
    const orange = getRateColorHex(0.5);
    const red = getRateColorHex(0.2);

    expect(green).toBe('#66bb6a');
    expect(orange).toBe('#ffa726');
    expect(red).toBe('#ef5350');
  });

  it('年龄格式化', () => {
    expect(formatAge(25.456)).toBe('25.5');
    expect(formatAge(18)).toBe('18.0');
    expect(formatAge(null)).toBe('--');
  });

  it('投入度标签', () => {
    expect(formatEffort(0.1)).toBe('敷衍应付');
    expect(formatEffort(0.5)).toBe('正常应对');
    expect(formatEffort(0.8)).toBe('全力以赴');
    expect(formatEffort(1.0)).toBe('孤注一掷');
  });

  it('delta 符号正确', () => {
    expect(formatDelta(5.0)).toBe('+5.0');
    expect(formatDelta(-3.5)).toBe('-3.5');
  });
});

// ============================================================
// 场景 4: 财产链遍历 (property_chains)
// ============================================================
describe('集成: 财产链遍历', () => {
  it('初始状态 → 购买公寓（租房→公寓过渡）→ 状态更新', () => {
    // 租房者
    const currentState = findCurrentState(HOUSING_CHAIN, []);
    expect(currentState!.id).toBe('renting');

    // 购买公寓后，tag 变为 has_apartment
    const afterPurchase = findCurrentState(HOUSING_CHAIN, ['has_apartment']);
    expect(afterPurchase!.id).toBe('has_apartment');

    // 从公寓的 next 可以升级到房子或降级回租房
    const apartmentState = HOUSING_CHAIN.states.find(s => s.id === 'has_apartment')!;
    expect(apartmentState.next).toContain('has_house');
    expect(apartmentState.next).toContain('renting');
  });

  it('家庭链：单身 → 恋爱 → 已婚 完整路径', () => {
    const single = findCurrentState(FAMILY_CHAIN, []);
    expect(single!.id).toBe('single');
    expect(single!.next).toContain('dating');

    const dating = FAMILY_CHAIN.states.find(s => s.id === 'dating')!;
    expect(dating.next).toContain('married');

    const married = FAMILY_CHAIN.states.find(s => s.id === 'married')!;
    expect(married.next).toContain('pregnant');

    // married tag 定位
    const found = findCurrentState(FAMILY_CHAIN, ['married']);
    expect(found!.id).toBe('married');
  });

  it('车辆链：无车 → 有车 → 豪车 → 降级', () => {
    const noCar = findCurrentState(VEHICLE_CHAIN, []);
    expect(noCar!.id).toBe('no_car');
    expect(noCar!.next).toContain('has_car');

    const hasCar = VEHICLE_CHAIN.states.find(s => s.id === 'has_car')!;
    expect(hasCar.next).toContain('has_luxury_car');
    expect(hasCar.next).toContain('no_car'); // 可以卖车

    const luxury = VEHICLE_CHAIN.states.find(s => s.id === 'has_luxury_car')!;
    expect(luxury.next).toContain('has_car'); // 可降级
  });

  it('全部链的状态 ID 都唯一 (跨链)', () => {
    const allIds = ALL_CHAINS.flatMap(c => c.states.map(s => `${c.id}:${s.id}`));
    const uniqueIds = new Set(allIds);
    expect(uniqueIds.size).toBe(allIds.length);
  });

  it('wealthLabel 映射', () => {
    expect(wealthLabel(95)).toBe('1000万+');
    expect(wealthLabel(70)).toBe('200-500万');
    expect(wealthLabel(40)).toBe('30-80万');
    expect(wealthLabel(3)).toBe('<5万');
  });
});

// ============================================================
// 场景 5: 学历系统 (constants)
// ============================================================
describe('集成: 学历系统', () => {
  it('EDUCATION_YEARS 定义完整', () => {
    expect(EDUCATION_YEARS.associate).toBe(3);
    expect(EDUCATION_YEARS.bachelor).toBe(4);
    expect(EDUCATION_YEARS.master).toBe(2);
    expect(EDUCATION_YEARS.doctor).toBe(5);
  });

  it('EDUCATION_PATHS 升级路径合法', () => {
    // 高中 → 专科或本科
    expect(EDUCATION_PATHS.high_school).toContain('associate');
    expect(EDUCATION_PATHS.high_school).toContain('bachelor');
    // 专科 → 本科
    expect(EDUCATION_PATHS.associate).toContain('bachelor');
    // 本科 → 硕士
    expect(EDUCATION_PATHS.bachelor).toContain('master');
    // 硕士 → 博士
    expect(EDUCATION_PATHS.master).toContain('doctor');
    // 博士 → 无
    expect(EDUCATION_PATHS.doctor).toHaveLength(0);
  });

  it('所有 EDUCATION_PATHS 的目标都在 EDUCATION_YEARS 中', () => {
    for (const [, targets] of Object.entries(EDUCATION_PATHS)) {
      for (const t of targets) {
        expect(EDUCATION_YEARS[t]).toBeGreaterThan(0);
      }
    }
  });
});

// ============================================================
// 场景 6: 职业数据完整性
// ============================================================
describe('集成: 职业数据', () => {
  it('所有职业都有阶段定义', () => {
    // 所有在 constants CATEGORIES 中引用的 careers 都应该在 CAREER_STAGES 中有定义
    const categories = [
      'programmer', 'data_analyst', 'architect', 'pilot',
      'doctor', 'counselor',
      'teacher', 'professor', 'journalist',
      'lawyer', 'police_officer', 'diplomat',
      'accountant', 'investment_banker', 'salesperson', 'content_creator',
      'chef', 'farmer', 'construction_worker', 'delivery_rider', 'freelancer',
    ];
    for (const careerId of categories) {
      expect(CAREER_STAGES[careerId]).toBeTruthy();
    }
  });

  it('每个职业的阶段 level 从 0 开始递增', () => {
    for (const [, data] of Object.entries(CAREER_STAGES)) {
      const levels = data.stages.map(s => s.level);
      expect(levels[0]).toBe(0);
      for (let i = 1; i < levels.length; i++) {
        expect(levels[i]).toBe(levels[i - 1] + 1);
      }
    }
  });

  it('每个职业阶段都有 tag', () => {
    for (const [, data] of Object.entries(CAREER_STAGES)) {
      for (const s of data.stages) {
        expect(s.tag).toBeTruthy();
        expect(s.tag).toMatch(/^career:/);
      }
    }
  });

  it('每个职业阶段 tag_age 递增（或至少不递减）', () => {
    for (const [, data] of Object.entries(CAREER_STAGES)) {
      for (let i = 1; i < data.stages.length; i++) {
        expect(data.stages[i].tag_age).toBeGreaterThanOrEqual(data.stages[i - 1].tag_age);
      }
    }
  });
});

// ============================================================
// 场景 7: 维度与常量一致性
// ============================================================
describe('集成: 常量一致性', () => {
  it('DIM_KEYS 对应 DIMENSIONS 的前 5 个', () => {
    expect(DIM_KEYS).toHaveLength(5);
    expect(DIM_KEYS).toEqual(['W', 'S_val', 'T', 'E', 'I']);
  });

  it('PRESETS 的每个预设都包含 6 个维度', () => {
    for (const [name, preset] of Object.entries(PRESETS)) {
      for (const key of ['W', 'S_val', 'T', 'E', 'I', 'IQ']) {
        expect(preset[key]).toBeDefined();
      }
    }
  });

  it('REDLINE 阈值合理', () => {
    expect(REDLINE.W_CRITICAL).toBeLessThan(15);
    expect(REDLINE.GAMEOVER_W).toBeLessThan(REDLINE.W_CRITICAL);
    expect(REDLINE.GAMEOVER_I).toBeLessThan(REDLINE.I_CRITICAL);
  });

  it('CRIT_TIERS 按倍数递增', () => {
    const mults = Object.values(CRIT_TIERS).map(t => t.mult);
    expect(mults).toEqual([1, 2, 4, 8]);
  });

  it('INTENT_LIST 有 5 个选项', () => {
    expect(INTENT_LIST).toHaveLength(5);
    const keys = INTENT_LIST.map(i => i.key);
    expect(new Set(keys).size).toBe(5); // 无重复 key
  });

  it('stageIdx 边界测试', () => {
    expect(stageIdx(0)).toBe(0);
    expect(stageIdx(15)).toBe(0);
    expect(stageIdx(16)).toBe(1);
    expect(stageIdx(30)).toBe(1);
    expect(stageIdx(31)).toBe(2);
    expect(stageIdx(50)).toBe(2);
    expect(stageIdx(51)).toBe(3);
    expect(stageIdx(70)).toBe(3);
    expect(stageIdx(71)).toBe(4);
    expect(stageIdx(85)).toBe(4);
    expect(stageIdx(86)).toBe(5);
    expect(stageIdx(100)).toBe(5);
  });

  it('STAGE_NAMES 前 5 个维度有 6 个阶段描述，IQ 有 5 个', () => {
    for (const key of ['W', 'S_val', 'T', 'E', 'I']) {
      expect(STAGE_NAMES[key]).toHaveLength(6);
    }
    expect(STAGE_NAMES.IQ).toHaveLength(5);
  });
});

// ============================================================
// 场景 8: 前端跨模块数据流（模拟游戏主循环一次迭代）
// ============================================================
describe('集成: 游戏主循环数据流', () => {
  it('调度 → 预测 → 结算 → 状态更新 全链路（纯数据模拟）', () => {
    // 初始状态
    const initialSV = { W: 50, S_val: 45, T: 60, E: 55, I: 40, IQ: 50 };
    const tags = ['has_apartment', 'renting', 'has_parents'];

    // Step 1: 计算当前家庭/住房/车辆状态
    const familyState = findCurrentState(FAMILY_CHAIN, tags);
    const housingState = findCurrentState(HOUSING_CHAIN, tags);
    expect(familyState!.id).toBe('single'); // 'has_parents' 不是 family chain tag
    expect(housingState!.id).toBe('has_apartment');

    // Step 2: 模拟预测率
    const rate = predictTier(50, 'middle', 0.5, { name: '测试', total: 100000, cutoffs: { '985': 0.03, '211': 0.08, '一本': 0.2, '二本': 0.5 }, difficulty: 50, difficultyLabel: '⚖️ 适中', difficultyColor: '#ffa726' });

    // Step 3: 结算 delta（模拟）
    const delta = { W: 12, S_val: 5, T: -8 };
    const formatted = formatDeltaList(delta);
    expect(formatted).toBeTruthy();
    expect(formatted).not.toBe('无变化');

    // Step 4: 应用后状态
    const newSV = {
      W: initialSV.W + delta.W,
      S_val: initialSV.S_val + delta.S_val,
      T: initialSV.T + delta.T,
      E: initialSV.E,
      I: initialSV.I,
      IQ: initialSV.IQ,
    };

    // Step 5: 判断阶段
    const wStage = stageIdx(newSV.W); // 62 → stage 3
    expect(wStage).toBe(3);

    // 财富标签
    const wLabel = wealthLabel(newSV.W); // 62 → 80-200万
    expect(wLabel).toBe('80-200万');
  });
});
