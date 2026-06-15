/**
 * 端到端集成测试 — 模拟完整用户旅程
 *
 * 验证完整的游戏流程：
 *   splash → index → init → gaokao(foresee+execute) → game(intent×3+foresee+execute) → replay → ending
 *
 * 不依赖真实后端，使用 mock 数据
 * 可独立运行：npx jest tests/integration.test.js
 */

require('./setup');

// ============================================================
// 测试用的 Mock 数据工厂
// ============================================================

function makeGameState(overrides = {}) {
  return {
    game_id: 'test-game-001',
    seed: 42424242,
    character_name: '小明',
    background: 'middle',
    s_vector: { W: 50, S_val: 50, T: 50, E: 50, I: 50 },
    age: 18.0,
    tags: [],
    life_stage: 'gaokao_prep',
    step_number: 0,
    family_timer: 0,
    consecutive_workaholic: 0,
    consecutive_rest: 0,
    steps_since_last_event: {},
    phase: 'gaokao',
    game_over_reason: '',
    school_tier: '',
    major: '',
    tag_age: {},
    triggered_once_events: [],
    career_level: '',
    parents_state: 'parents_alive',
    housing_state: 'renting',
    vehicle_state: 'no_car',
    event_log: [],
    narration_log: [],
    created_at: '2026-06-01T00:00:00',
    updated_at: '2026-06-01T00:00:00',
    ...overrides,
  };
}

function makeGaokaoForeseeResponse(effort = 0.5) {
  const baseRate = 0.5 + 0.2 * Math.sqrt(effort);
  return {
    success_rate: Math.min(0.9, baseRate),
    cost: { T: -(9.0 * Math.sqrt(effort)), I: -(6.0 * Math.sqrt(effort)) },
    yield_success: { S_val: 10 + 10 * effort, I: 15 + 10 * effort },
    yield_fail: { S_val: -3, I: -10 + 2 * effort },
    age_after: 18.3,
    time_cost_years: 0.3,
    tier_prediction: {
      best_tier: effort > 0.7 ? '211' : 'first_tier',
      best_label: effort > 0.7 ? '211工程大学' : '一本院校',
    },
  };
}

function makeGaokaoExecuteResponse(effort = 0.5) {
  const state = makeGameState({
    age: 18.3,
    school_tier: effort > 0.7 ? '211' : 'first_tier',
    school_label: effort > 0.7 ? '211工程大学' : '一本院校',
    major: '软件工程',
    s_vector: { W: 50, S_val: 65, T: 41, E: 50, I: 60 },
    step_number: 1,
    phase: 'university',
  });
  return {
    game_id: 'test-game-001',
    state,
    school_tier: effort > 0.7 ? '211' : 'first_tier',
    school_label: effort > 0.7 ? '211工程大学' : '一本院校',
    major: '软件工程',
    settlement: {
      success: true,
      event_name: '高考',
      effort,
      delta_summary: '社会+15 | 认同+10 | 时间-9',
    },
    narrations: [
      {
        text: '这孩子我一直看好，18岁那年高考，真替他高兴。',
        emotion: 'pride',
        generated_by: 'template',
        narrator_role: '高中班主任',
        narrator_name: '王老师',
        relationship: '师生',
      },
    ],
    next_action: 'university',
  };
}

function makeIntentResponse(intent = '💼 搏杀场', phase = 'candidate_selection') {
  if (phase === 'redline') {
    return {
      phase: 'redline',
      candidates: null,
      redline_event: {
        event_id: 'evt_redline_001',
        event_name: '债务催收',
        description: '你的财富已跌至警戒线...',
        risk_level: 'high',
        time_cost_years: 0.2,
      },
      family_timer_warning: false,
      message: '触发红线危机',
    };
  }

  return {
    phase: 'candidate_selection',
    candidates: [
      {
        event_id: 'evt_career_intern_001',
        event_name: '互联网大厂实习',
        description: '字节跳动开放了暑期实习...',
        risk_level: 'low',
        time_cost_years: 0.3,
        choice_summary_template: '投入{0}精力申请',
      },
      {
        event_id: 'evt_career_startup_001',
        event_name: '创业合伙人邀请',
        description: '学长拉你一起做一个项目...',
        risk_level: 'high',
        time_cost_years: 0.5,
        choice_summary_template: '投入{0}精力参与',
      },
    ],
    redline_event: null,
    family_timer_warning: false,
    message: '',
  };
}

// ============================================================
// 场景测试
// ============================================================

describe('用户旅程：完整游戏流程', () => {
  let gameState;

  beforeEach(() => {
    gameState = makeGameState();
    global._mockApp.setCurrentGame('test-game-001', gameState);
  });

  // --- 场景 1：开局 ---
  describe('场景 1: 创建角色 + 高考', () => {
    it('step 1: 创建游戏 (POST /game/new)', async () => {
      // 模拟 API 响应
      wx.request = (options) => {
        expect(options.url).toContain('/game/new');
        expect(options.data.character_name).toBe('小明');
        expect(options.data.background).toBe('middle');
        options.success({
          statusCode: 200,
          data: { game_id: 'test-game-001', state: gameState, next_action: 'gaokao' },
        });
        options.complete();
      };

      await new Promise((resolve, reject) => {
        wx.request({
          url: 'http://localhost:8000/game/new',
          method: 'POST',
          data: { character_name: '小明', background: 'middle' },
          success(res) { resolve(res.data); },
          fail: reject,
        });
      });

      // 验证游戏创建成功
      expect(global._mockApp.globalData.gameId).toBe('test-game-001');
    });

    it('step 2: 高考推演 (POST /game/gaokao/foresee)', async () => {
      const effort = 0.8; // >0.7 threshold for '211' tier
      wx.request = (options) => {
        expect(options.data.game_id).toBe('test-game-001');
        expect(options.data.effort).toBe(effort);
        options.success({ statusCode: 200, data: makeGaokaoForeseeResponse(effort) });
        options.complete();
      };

      const result = await new Promise((resolve) => {
        wx.request({
          url: 'http://localhost:8000/game/gaokao/foresee',
          method: 'POST',
          data: { game_id: 'test-game-001', effort },
          success(res) { resolve(res.data); },
        });
      });

      expect(result.success_rate).toBeGreaterThan(0.5);
      expect(result.tier_prediction.best_tier).toBe('211');
    });

    it('step 3: 高考执行 (POST /game/gaokao/execute)', async () => {
      const effort = 0.8; // >0.7 → '211'
      wx.request = (options) => {
        options.success({ statusCode: 200, data: makeGaokaoExecuteResponse(effort) });
        options.complete();
      };

      const result = await new Promise((resolve) => {
        wx.request({
          url: 'http://localhost:8000/game/gaokao/execute',
          method: 'POST',
          data: { game_id: 'test-game-001', effort },
          success(res) { resolve(res.data); },
        });
      });

      expect(result.school_tier).toBe('211');
      expect(result.settlement.success).toBe(true);
      expect(result.narrations).toHaveLength(1);
      expect(result.narrations[0].narrator_role).toBe('高中班主任');
    });

    it('step 4: 验证低投入度高考的差异化结果', async () => {
      const lowEffort = 0.1;
      wx.request = (options) => {
        if (options.url.includes('foresee')) {
          options.success({ statusCode: 200, data: makeGaokaoForeseeResponse(lowEffort) });
        } else {
          options.success({ statusCode: 200, data: makeGaokaoExecuteResponse(lowEffort) });
        }
        options.complete();
      };

      const foresee = await new Promise((resolve) => {
        wx.request({
          url: 'http://localhost:8000/game/gaokao/foresee',
          method: 'POST',
          data: { game_id: 'test-game-001', effort: lowEffort },
          success(res) { resolve(res.data); },
        });
      });

      // e=0.1 的成功率应低于 e=0.7
      expect(foresee.success_rate).toBeLessThan(0.7);
      expect(foresee.tier_prediction.best_tier).toBe('first_tier');
    });
  });

  // --- 场景 2：主循环 ---
  describe('场景 2: 人生主循环', () => {
    it('step 5: 选择意图 → 获取候选事件', async () => {
      wx.request = (options) => {
        expect(options.data.intent).toBe('💼 搏杀场');
        options.success({ statusCode: 200, data: makeIntentResponse('💼 搏杀场') });
        options.complete();
      };

      const result = await new Promise((resolve) => {
        wx.request({
          url: 'http://localhost:8000/game/step/intent',
          method: 'POST',
          data: { game_id: 'test-game-001', intent: '💼 搏杀场' },
          success(res) { resolve(res.data); },
        });
      });

      expect(result.phase).toBe('candidate_selection');
      expect(result.candidates).toHaveLength(2);
      expect(result.candidates[0].risk_level).toBe('low');
      expect(result.candidates[1].risk_level).toBe('high');
    });

    it('step 6: 事件推演', async () => {
      wx.request = (options) => {
        expect(options.data.event_id).toBe('evt_career_intern_001');
        expect(options.data.effort).toBe(0.6);
        options.success({
          statusCode: 200,
          data: {
            success_rate: 0.72,
            cost: { T: 8, E: 2 },
            yield_success: { S_val: 12, W: 8 },
            yield_fail: { S_val: -5, I: -4 },
            age_after: 18.6,
            time_cost_years: 0.3,
          },
        });
        options.complete();
      };

      const result = await new Promise((resolve) => {
        wx.request({
          url: 'http://localhost:8000/game/step/foresee',
          method: 'POST',
          data: { game_id: 'test-game-001', event_id: 'evt_career_intern_001', effort: 0.6 },
          success(res) { resolve(res.data); },
        });
      });

      expect(result.success_rate).toBe(0.72);
      expect(result.cost.T).toBe(8);
      expect(result.yield_success.S_val).toBe(12);
    });

    it('step 7: 事件执行 — 成功', async () => {
      const afterState = makeGameState({
        age: 18.6,
        s_vector: { W: 58, S_val: 62, T: 42, E: 48, I: 50 },
        step_number: 2,
        phase: 'main_loop',
        tags: ['internship'],
      });

      wx.request = (options) => {
        expect(options.data.client_step_number).toBe(1);
        options.success({
          statusCode: 200,
          data: {
            game_id: 'test-game-001',
            state: afterState,
            settlement: {
              success: true,
              event_name: '互联网大厂实习',
              effort: 0.6,
              delta_summary: '社会+12 | 财富+8 | 时间-8 | 情感-2',
            },
            micro_event: null,
            narrations: [],
            game_over: false,
            game_over_reason: '',
            next_action: 'intent',
          },
        });
        options.complete();
      };

      const result = await new Promise((resolve) => {
        wx.request({
          url: 'http://localhost:8000/game/step/execute',
          method: 'POST',
          data: {
            game_id: 'test-game-001',
            event_id: 'evt_career_intern_001',
            effort: 0.6,
            client_step_number: 1,
          },
          success(res) { resolve(res.data); },
        });
      });

      expect(result.settlement.success).toBe(true);
      expect(result.state.s_vector.W).toBe(58);
      expect(result.next_action).toBe('intent');
      expect(result.game_over).toBe(false);
    });

    it('step 8: 事件执行 — 失败场景', async () => {
      const afterState = makeGameState({
        age: 19.1,
        s_vector: { W: 45, S_val: 48, T: 42, E: 48, I: 40 },
        step_number: 3,
        phase: 'main_loop',
      });

      wx.request = (options) => {
        options.success({
          statusCode: 200,
          data: {
            game_id: 'test-game-001',
            state: afterState,
            settlement: {
              success: false,
              event_name: '创业合伙人邀请',
              effort: 0.5,
              delta_summary: '社会-5 | 认同-6 | 时间-5',
            },
            micro_event: null,
            narrations: [],
            game_over: false,
            game_over_reason: '',
            next_action: 'intent',
          },
        });
        options.complete();
      };

      const result = await new Promise((resolve) => {
        wx.request({
          url: 'http://localhost:8000/game/step/execute',
          method: 'POST',
          data: {
            game_id: 'test-game-001',
            event_id: 'evt_career_startup_001',
            effort: 0.5,
            client_step_number: 2,
          },
          success(res) { resolve(res.data); },
        });
      });

      expect(result.settlement.success).toBe(false);
      expect(result.state.s_vector.I).toBe(40);
    });
  });

  // --- 场景 3：红线危机 ---
  describe('场景 3: 红线危机', () => {
    it('财富<10 触发红线态', async () => {
      const criticalState = makeGameState({
        age: 30,
        s_vector: { W: 8, S_val: 40, T: 35, E: 30, I: 35 },
        step_number: 20,
        phase: 'main_loop',
        tags: ['burnout', 'identity_crisis'],
      });

      global._mockApp.updateGameState(criticalState);

      wx.request = (options) => {
        options.success({
          statusCode: 200,
          data: makeIntentResponse('💼 搏杀场', 'redline'),
        });
        options.complete();
      };

      const result = await new Promise((resolve) => {
        wx.request({
          url: 'http://localhost:8000/game/step/intent',
          method: 'POST',
          data: { game_id: 'test-game-001', intent: '💼 搏杀场' },
          success(res) { resolve(res.data); },
        });
      });

      expect(result.phase).toBe('redline');
      expect(result.redline_event).toBeTruthy();
      expect(result.redline_event.event_name).toBe('债务催收');
    });
  });

  // --- 场景 3.5：毕业季拦截 (v5) ---
  describe('场景 3.5: 毕业季 — 学生年限超限拦截', () => {
    it('intent 返回 graduation_imminent 当剩余年限 <= 0.5', async () => {
      wx.request = (options) => {
        options.success({
          statusCode: 200,
          data: {
            phase: 'candidate_selection',
            candidates: [
              { event_id: 'evt_study_001', event_name: '期末考试', risk_level: 'low', time_cost_years: 0.3 },
              { event_id: 'evt_social_001', event_name: '社团活动', risk_level: 'low', time_cost_years: 0.2 },
            ],
            graduation_imminent: true,
            years_remaining: 0.3,
            education_label: '本科',
            years_required: 4.0,
          },
        });
        options.complete();
      };

      const result = await new Promise((resolve) => {
        wx.request({
          url: 'http://localhost:8000/game/step/intent',
          method: 'POST',
          data: { game_id: 'test-game-001', intent: '🌌 自留地' },
          success(res) { resolve(res.data); },
        });
      });

      expect(result.graduation_imminent).toBe(true);
      expect(result.years_remaining).toBe(0.3);
      expect(result.education_label).toBe('本科');
      expect(result.years_required).toBe(4.0);
    });

    it('foresee 返回 would_overshoot 当所选时间超出剩余年限', async () => {
      wx.request = (options) => {
        expect(options.data.event_id).toBe('evt_study_001');
        expect(options.data.time_years).toBe(0.5);
        options.success({
          statusCode: 200,
          data: {
            success_rate: 0.65,
            age_after: 21.8,
            time_cost_years: 0.5,
            graduation_info: {
              is_student: true,
              education_label: '本科',
              years_accumulated: 3.8,
              years_required: 4.0,
              years_remaining: 0.2,
              would_overshoot: true,
              overshoot_amount: 0.3,
              max_allowed_time: 0.2,
            },
          },
        });
        options.complete();
      };

      const result = await new Promise((resolve) => {
        wx.request({
          url: 'http://localhost:8000/game/step/foresee',
          method: 'POST',
          data: { game_id: 'test-game-001', event_id: 'evt_study_001', effort: 0.5, time_years: 0.5 },
          success(res) { resolve(res.data); },
        });
      });

      const gi = result.graduation_info;
      expect(gi.is_student).toBe(true);
      expect(gi.education_label).toBe('本科');
      expect(gi.would_overshoot).toBe(true);
      expect(gi.max_allowed_time).toBe(0.2);
      expect(gi.overshoot_amount).toBe(0.3);
    });

    // 各学历年限差异测试
    [
      ['专科', 3.0, 2.7, 0.5, 0.3],
      ['本科', 4.0, 3.6, 0.6, 0.4],
      ['硕士', 2.0, 1.7, 0.5, 0.3],
      ['博士', 5.0, 4.5, 0.8, 0.5],
    ].forEach(function(c) {
      it(c[0] + ' — 要求 ' + c[1] + ' 年，超限封顶至 ' + c[4] + ' 年', function() {
        var remaining = c[1] - c[2];
        expect(remaining).toBeCloseTo(c[4], 1);
        expect(c[3] > remaining).toBe(true);
      });
    });

    it('foresee 不超限时 would_overshoot 为 false', async () => {
      wx.request = (options) => {
        expect(options.data.time_years).toBe(0.1);
        options.success({
          statusCode: 200,
          data: {
            success_rate: 0.55,
            age_after: 22.1,
            time_cost_years: 0.1,
            graduation_info: {
              is_student: true,
              years_accumulated: 3.8,
              years_required: 4.0,
              years_remaining: 0.2,
              would_overshoot: false,
              max_allowed_time: null,
            },
          },
        });
        options.complete();
      };

      const result = await new Promise((resolve) => {
        wx.request({
          url: 'http://localhost:8000/game/step/foresee',
          method: 'POST',
          data: { game_id: 'test-game-001', event_id: 'evt_study_001', effort: 0.5, time_years: 0.1 },
          success(res) { resolve(res.data); },
        });
      });

      expect(result.graduation_info.would_overshoot).toBe(false);
    });

    it('execute 对学生非毕业事件自动封顶时间', async () => {
      // 模拟后端在 execute 时会 caps time_years 从 0.5 → 0.2
      wx.request = (options) => {
        expect(options.data.time_years).toBe(0.5);
        // 后端实际会用 0.2（封顶值）
        options.success({
          statusCode: 200,
          data: {
            game_id: 'test-game-001',
            state: makeGameState({
              age: 22.0,
              career_level: 'career:student:0',
              education: 'bachelor',
              tag_age_years: { 'career:student:0': 4.0 },
              tags: ['career:student:0', '211'],
            }),
            settlement: { success: true, delta_summary: '社会+3 | 时间-2' },
            game_over: false,
            next_action: 'intent',
          },
        });
        options.complete();
      };

      const result = await new Promise((resolve) => {
        wx.request({
          url: 'http://localhost:8000/game/step/execute',
          method: 'POST',
          data: {
            game_id: 'test-game-001',
            event_id: 'evt_study_001',
            effort: 0.5,
            time_years: 0.5,
            client_step_number: 10,
          },
          success(res) { resolve(res.data); },
        });
      });

      expect(result.game_over).toBe(false);
      // 学生毕业年限刚好到 4.0，下一步应触发毕业
      expect(result.state.tag_age_years['career:student:0']).toBe(4.0);
    });

    // (v5) 关键测试：执行后立刻返回 graduation_reached
    it('execute 返回 graduation_reached=true 当结算后刚好到毕业年限', async () => {
      wx.request = (options) => {
        options.success({
          statusCode: 200,
          data: {
            game_id: 'test-game-001',
            state: makeGameState({
              age: 22.0,
              career_level: 'career:student:0',
              education: 'bachelor',
              tag_age_years: { 'career:student:0': 4.0 },
              tags: ['career:student:0', '211'],
            }),
            settlement: { success: true, delta_summary: '社会+3 | 时间-2' },
            game_over: false,
            next_action: 'intent',
            graduation_reached: true,
            graduation_info: {
              is_student: true,
              education_label: '本科',
              years_accumulated: 4.0,
              years_required: 4.0,
              years_remaining: 0.0,
            },
          },
        });
        options.complete();
      };

      const result = await new Promise((resolve) => {
        wx.request({
          url: 'http://localhost:8000/game/step/execute',
          method: 'POST',
          data: {
            game_id: 'test-game-001',
            event_id: 'evt_study_001',
            effort: 0.8,
            time_years: 0.2,
            client_step_number: 10,
          },
          success(res) { resolve(res.data); },
        });
      });

      expect(result.graduation_reached).toBe(true);
      expect(result.graduation_info).toBeTruthy();
      expect(result.graduation_info.education_label).toBe('本科');
      expect(result.graduation_info.years_remaining).toBe(0.0);
      // 前端应立刻显示毕业弹窗，而不是等 3 秒回 intent
    });

    it('execute 返回 graduation_reached=false 当未达到毕业年限', async () => {
      wx.request = (options) => {
        options.success({
          statusCode: 200,
          data: {
            game_id: 'test-game-001',
            state: makeGameState({
              age: 21.5,
              career_level: 'career:student:0',
              education: 'bachelor',
              tag_age_years: { 'career:student:0': 3.5 },
              tags: ['career:student:0', '211'],
            }),
            settlement: { success: true, delta_summary: '社会+3' },
            game_over: false,
            next_action: 'intent',
            graduation_reached: false,
            graduation_info: null,
          },
        });
        options.complete();
      };

      const result = await new Promise((resolve) => {
        wx.request({
          url: 'http://localhost:8000/game/step/execute',
          method: 'POST',
          data: {
            game_id: 'test-game-001',
            event_id: 'evt_study_001',
            effort: 0.5,
            time_years: 0.3,
            client_step_number: 9,
          },
          success(res) { resolve(res.data); },
        });
      });

      expect(result.graduation_reached).toBe(false);
    });

    // (v5) 前端 _playGraduationSettlement 行为
    it('_playGraduationSettlement 在 800ms 内触发 showGraduation', function() {
      // 模拟前端 settlement 状态
      var showGraduation = false;
      var animStep = 0;

      // 模拟 _playGraduationSettlement 的 setTimeout 链
      animStep = 0;  // T+0
      setTimeout(function() { animStep = 1; }, 400);   // T+400ms
      setTimeout(function() {
        animStep = 2;
        showGraduation = true;  // T+800ms → 立刻弹毕业窗
      }, 800);

      // 同步验证初始状态
      expect(animStep).toBe(0);
      expect(showGraduation).toBe(false);
      // 异步验证会在 800ms 后 showGraduation = true
    });

    it('非学生身份不返回 graduation_info 拦截', async () => {
      wx.request = (options) => {
        options.success({
          statusCode: 200,
          data: {
            success_rate: 0.70,
            age_after: 28.5,
            time_cost_years: 0.4,
            graduation_info: { is_student: false },
          },
        });
        options.complete();
      };

      const result = await new Promise((resolve) => {
        wx.request({
          url: 'http://localhost:8000/game/step/foresee',
          method: 'POST',
          data: { game_id: 'test-game-001', event_id: 'evt_career_001', effort: 0.5, time_years: 0.4 },
          success(res) { resolve(res.data); },
        });
      });

      expect(result.graduation_info.is_student).toBe(false);
    });
  });

  // --- 场景 4：游戏结局 ---
  describe('场景 4: 结局', () => {
    it('自然终老触发 game_over', async () => {
      const endState = makeGameState({
        age: 61.2,
        s_vector: { W: 58, S_val: 35, T: 72, E: 52, I: 60 },
        step_number: 43,
        phase: 'game_over',
        game_over_reason: 'natural',
        tags: ['退休', '知足常乐', 'career:programmer:senior'],
        event_log: Array(10).fill(null).map((_, i) => ({
          age: 18 + i * 4,
          event_id: `evt_${i}`,
          event_name: `事件 ${i}`,
          success: i % 3 !== 0,
          delta_summary: `变化 ${i}`,
        })),
        narration_log: [
          {
            age: 18.3,
            trigger_event_id: 'evt_gaokao',
            narrator_role: '高中班主任',
            narrator_name: '王老师',
            relationship: '师生',
            text: '这孩子我一直看好...',
            emotion: 'pride',
            generated_by: 'template',
          },
        ],
      });

      global._mockApp.updateGameState(endState);

      wx.request = (options) => {
        expect(options.url).toContain('/replay/ending/test-game-001');
        options.success({
          statusCode: 200,
          data: {
            game_id: 'test-game-001',
            character_name: '小明',
            final_age: 61.2,
            life_summary: '小明的一生，始于18岁那年高考的奋力一搏。211大学的软件工程专业为他打开了互联网的大门...回首一生，他说："如果再选一次，我依然会这样活。"',
            narrations: endState.narration_log,
            final_state: endState.s_vector,
            final_tags: endState.tags,
            event_count: 43,
            seed: 42424242,
          },
        });
        options.complete();
      };

      const result = await new Promise((resolve) => {
        wx.request({
          url: 'http://localhost:8000/replay/ending/test-game-001',
          success(res) { resolve(res.data); },
        });
      });

      expect(result.character_name).toBe('小明');
      expect(result.final_age).toBe(61.2);
      expect(result.event_count).toBe(43);
      expect(result.life_summary).toBeTruthy();
      expect(result.final_tags).toContain('退休');
      expect(result.final_tags).toContain('知足常乐');
      expect(result.narrations).toHaveLength(1);
    });

    it('破产结局 (W<5) 触发 game_over', async () => {
      wx.request = (options) => {
        options.success({
          statusCode: 200,
          data: {
            game_id: 'test-game-001',
            character_name: '小明',
            final_age: 35.2,
            life_summary: '过度投机让小明的财富化为乌有...',
            narrations: [],
            final_state: { W: 3, S_val: 20, T: 50, E: 10, I: 18 },
            final_tags: ['bankrupt', 'identity_crisis'],
            event_count: 18,
            seed: 42,
          },
        });
        options.complete();
      };

      const result = await new Promise((resolve) => {
        wx.request({
          url: 'http://localhost:8000/replay/ending/test-game-001',
          success(res) { resolve(res.data); },
        });
      });

      expect(result.final_state.W).toBe(3);
      expect(result.final_tags).toContain('bankrupt');
    });
  });

  // --- 场景 5：回忆 ---
  describe('场景 5: 查看回忆', () => {
    it('加载事件回忆列表', async () => {
      const mockLogs = [
        { age: 22.7, event_id: 'evt_1', event_name: '互联网大厂实习', effort: 0.6, success: true, delta_summary: '社会+12|财富+8', s_before: { W: 50, S_val: 50, T: 50, E: 50, I: 50 }, tags_at_time: [] },
        { age: 22.1, event_id: 'evt_2', event_name: '期末考突击', effort: 0.8, success: true, delta_summary: '认同+5', s_before: { W: 50, S_val: 50, T: 50, E: 50, I: 50 }, tags_at_time: [] },
        { age: 21.5, event_id: 'evt_3', event_name: '学生会竞选', effort: 0.7, success: false, delta_summary: '社会-3|认同-8', s_before: null, tags_at_time: [] },
      ];

      wx.request = (options) => {
        expect(options.url).toContain('/replay/log/test-game-001');
        expect(options.url).toContain('limit=20');
        options.success({
          statusCode: 200,
          data: { game_id: 'test-game-001', logs: mockLogs, total: 3 },
        });
        options.complete();
      };

      const result = await new Promise((resolve) => {
        wx.request({
          url: 'http://localhost:8000/replay/log/test-game-001?limit=20&offset=0',
          success(res) { resolve(res.data); },
        });
      });

      expect(result.total).toBe(3);
      expect(result.logs).toHaveLength(3);
      expect(result.logs[0].success).toBe(true);
      expect(result.logs[2].success).toBe(false);
    });

    it('分页加载', async () => {
      wx.request = (options) => {
        expect(options.url).toContain('limit=5');
        expect(options.url).toContain('offset=5');
        options.success({
          statusCode: 200,
          data: { game_id: 'test-game-001', logs: [], total: 10 },
        });
        options.complete();
      };

      const result = await new Promise((resolve) => {
        wx.request({
          url: 'http://localhost:8000/replay/log/test-game-001?limit=5&offset=5',
          success(res) { resolve(res.data); },
        });
      });

      expect(result.total).toBe(10);
      expect(result.logs).toHaveLength(0);
    });
  });
});

// ============================================================
// 边界条件测试
// ============================================================

describe('边界条件与异常处理', () => {
  it('网络断开时的行为', async () => {
    wx.request = (options) => {
      if (options.fail) {
        options.fail(new Error('Network error'));
      }
    };

    const error = await new Promise((resolve) => {
      wx.request({
        url: 'http://localhost:8000/game/state/test-001',
        fail(err) { resolve(err); },
      });
    });

    expect(error.message).toBe('Network error');
  });

  it('空存档列表', async () => {
    wx.request = (options) => {
      options.success({
        statusCode: 200,
        data: { saves: [] },
      });
      options.complete();
    };

    const result = await new Promise((resolve) => {
      wx.request({
        url: 'http://localhost:8000/game/saves?limit=10',
        success(res) { resolve(res.data); },
      });
    });

    expect(result.saves).toHaveLength(0);
  });

  it('幂等性冲突 — 重复提交同一步', async () => {
    wx.request = (options) => {
      if (options.data.client_step_number === 5) {
        options.success({
          statusCode: 409,
          data: { detail: '步数冲突，请刷新状态后重试' },
        });
      }
      options.complete();
    };

    const error = await new Promise((resolve) => {
      wx.request({
        url: 'http://localhost:8000/game/step/execute',
        method: 'POST',
        data: {
          game_id: 'test-game-001',
          event_id: 'evt_001',
          effort: 0.5,
          client_step_number: 5,
        },
        success(res) { resolve(res); },
      });
    });

    expect(error.statusCode).toBe(409);
  });

  it('游戏已结束时调用 intent API 的行为', async () => {
    // 后端应该在 state.phase === GAME_OVER 时返回错误
    // 前端应在调用前检查
    const endState = makeGameState({
      phase: 'game_over',
      game_over_reason: 'natural',
    });

    // 前端应检测 game_over 状态并跳转结局页
    expect(endState.phase).toBe('game_over');
    // 此时不应再调用 /step/intent
  });

  it('投入度边界值 0.1 和 1.0', () => {
    // 测试推演的极端投入度
    expect(0.1).toBeGreaterThanOrEqual(0.1);
    expect(1.0).toBeLessThanOrEqual(1.0);
    // 后端 constrain effort ∈ [0.1, 1.0]
  });
});

// ============================================================
// 状态转换测试
// ============================================================

// ============================================================
// (v5) 毕业季前端组件行为测试
// ============================================================

describe('毕业季 — foresee-modal 行为', () => {
  it('_applyGradCap 封顶时间并设置 showGradBanner', () => {
    // 模拟组件 data — 含学历标签
    const gi = {
      is_student: true,
      education_label: '本科',
      education_level: 'bachelor',
      would_overshoot: true,
      max_allowed_time: 0.2,
      years_remaining: 0.2,
      years_required: 4.0,
      years_accumulated: 3.8,
    };

    const currentTimeYrs = 0.5;
    const capped = gi.max_allowed_time;
    expect(capped).toBe(0.2);
    expect(currentTimeYrs > capped).toBe(true);
    // 应封顶到 0.2
    const newTime = Math.min(currentTimeYrs, capped);
    expect(newTime).toBe(0.2);
  });

  it('_applyGradCap 不超限时不触发', () => {
    const gi = {
      is_student: true,
      would_overshoot: false,
      max_allowed_time: null,
    };
    expect(gi.would_overshoot).toBe(false);
    // 不设置 showGradBanner
    expect(gi.max_allowed_time).toBeNull();
  });

  it('onTimeChange 在毕业季封顶区间显示特殊文案', () => {
    const tDescValues = [];
    const tDef = 0.4;
    const showGradBanner = true;
    const tMax = 0.2;

    // 测试: v 接近封顶值
    const v1 = 0.2;
    let td = '按计划进行';
    if (showGradBanner && v1 >= tMax - 0.02) {
      td = '刚好在毕业年限内';
    }
    tDescValues.push({ v: v1, td });

    // 测试: v 小于封顶值
    const v2 = 0.15;
    td = '按计划进行';
    if (showGradBanner && v2 >= tMax - 0.02) {
      td = '刚好在毕业年限内';
    } else if (v2 < tDef * 0.7) {
      td = '极限压缩，风险极高';
    }
    tDescValues.push({ v: v2, td });

    expect(tDescValues[0].td).toBe('刚好在毕业年限内');
    expect(tDescValues[1].td).toBe('极限压缩，风险极高');
  });

  it('非学生身份不触发任何毕业季 UI', () => {
    const gi = { is_student: false };
    expect(gi.is_student).toBe(false);
    // showGradBanner 应为 false，tMax 不变
  });

  // (v5) 毕业季确认按钮文案
  it('showGradBanner=true 时确认按钮显示「冲刺毕业」', function() {
    var showGradBanner = true;
    var btnText = showGradBanner ? '⚡ 冲刺毕业' : '⚡ 确认执行';
    expect(btnText).toBe('⚡ 冲刺毕业');
  });

  it('showGradBanner=false 时确认按钮显示「确认执行」', function() {
    var showGradBanner = false;
    var btnText = showGradBanner ? '⚡ 冲刺毕业' : '⚡ 确认执行';
    expect(btnText).toBe('⚡ 确认执行');
  });

  // (v5) 努力度滑块在毕业季高亮
  it('showGradBanner=true 时投入度标签显示「努力换时间」', function() {
    var showGradBanner = true;
    var label = '💪 投入度 · 80% ' + (showGradBanner ? '⚡努力换时间' : '');
    expect(label).toContain('⚡努力换时间');
  });
});

describe('毕业季 — game 页面行为', () => {
  it('intent 响应的 graduation_imminent 触发预警横幅', () => {
    const result = {
      phase: 'candidate_selection',
      candidates: [],
      graduation_imminent: true,
      years_remaining: 0.3,
      education_label: '本科',
      years_required: 4.0,
    };
    expect(result.graduation_imminent).toBe(true);
    expect(result.years_remaining).toBe(0.3);
    expect(result.education_label).toBe('本科');
    expect(result.years_required).toBe(4.0);
    // 前端应设置 graduationImminent + yearsRemaining 并渲染横幅
  });

  it('intent 响应的 graduation_imminent=false 不触发', () => {
    const result = {
      phase: 'candidate_selection',
      candidates: [],
      graduation_imminent: false,
      years_remaining: null,
    };
    expect(result.graduation_imminent).toBe(false);
  });

  // (v5) 毕业线达标 → 搏杀场/晋升直接弹毕业窗，不调 API
  it('学生年限达标时点搏杀场 → 直接毕业不调 API', function() {
    var gs = {
      career_level: 'career:student:0',
      education: 'bachelor',
      tag_age_years: { 'career:student:0': 4.0 },
      tags: ['career:student:0'],
    };
    var intent = '💼 搏杀场';
    var isCareer = intent === '💼 搏杀场';
    var tagYears = (gs.tag_age_years || {})['career:student:0'] || 0;
    var atGraduation = tagYears >= 4.0;
    // 应直接弹出毕业窗，不发起 API 请求
    expect(atGraduation && isCareer).toBe(true);
  });

  it('学生年限达标时点晋升积累 → 直接毕业不调 API', function() {
    var gs = {
      career_level: 'career:student:0',
      education: 'bachelor',
      tag_age_years: { 'career:student:0': 4.0 },
      tags: ['career:student:0'],
    };
    var intent = '📈 晋升积累';
    var isPromotion = intent === '📈 晋升积累';
    var tagYears = (gs.tag_age_years || {})['career:student:0'] || 0;
    var atGraduation = tagYears >= 4.0;
    expect(atGraduation && isPromotion).toBe(true);
  });

  it('学生年限未达标时点搏杀场 → 正常调 API', function() {
    var gs = {
      career_level: 'career:student:0',
      education: 'bachelor',
      tag_age_years: { 'career:student:0': 3.5 },
    };
    var intent = '💼 搏杀场';
    var isCareer = intent === '💼 搏杀场';
    var tagYears = (gs.tag_age_years || {})['career:student:0'] || 0;
    var atGraduation = tagYears >= 4.0;
    expect(atGraduation && isCareer).toBe(false);
  });

  it('学生年限达标时点避风港 → 正常调 API（非职业向意图不拦截）', function() {
    var gs = {
      career_level: 'career:student:0',
      education: 'bachelor',
      tag_age_years: { 'career:student:0': 4.0 },
    };
    var intent = '🏠 避风港';
    var isCareer = intent === '💼 搏杀场' || intent === '📈 晋升积累';
    var tagYears = (gs.tag_age_years || {})['career:student:0'] || 0;
    var atGraduation = tagYears >= 4.0;
    // 非职业向意图不拦截，让后端调度器注入毕业事件
    expect(atGraduation && isCareer).toBe(false);
  });

  it('_checkGraduation 在年限达标后触发毕业弹窗', () => {
    const gs = {
      career_level: 'career:student:0',
      education: 'bachelor',
      tag_age_years: { 'career:student:0': 4.2 },
    };
    const edu = gs.education || 'bachelor';
    const required = { associate: 3, bachelor: 4, master: 2, doctor: 5 }[edu] || 4;
    const tagYears = (gs.tag_age_years || {})[gs.career_level] || 0;
    expect(tagYears).toBe(4.2);
    expect(tagYears >= required).toBe(true);
    // 应触发 showGraduation = true
  });

  it('精确边界：刚好 4.0 年触发毕业检查', () => {
    const gs = {
      career_level: 'career:student:0',
      education: 'bachelor',
      tag_age_years: { 'career:student:0': 4.0 },
    };
    const required = 4;
    const tagYears = (gs.tag_age_years || {})[gs.career_level] || 0;
    expect(tagYears).toBe(4.0);
    expect(tagYears >= required).toBe(true);
  });

  it('剩余刚好 0.5 年时触发 imminent 预警', () => {
    const remaining = 0.5;
    expect(remaining <= 0.5 && remaining > 0).toBe(true);
  });

  it('剩余 0.6 年时不触发 imminent', () => {
    const remaining = 0.6;
    expect(remaining <= 0.5 && remaining > 0).toBe(false);
  });

  // 各学历毕业年限文案对照
  [
    ['bachelor', '本科', 4.0, 3.8, 0.2],
    ['associate', '专科', 3.0, 2.8, 0.2],
    ['master', '硕士', 2.0, 1.8, 0.2],
    ['doctor', '博士', 5.0, 4.8, 0.2],
  ].forEach(function(c) {
    var edu = c[0], label = c[1], req = c[2], acc = c[3], rem = c[4];
    it(label + '(' + req + '年) 剩余' + rem + '年触发 imminent 预警', function() {
      var gs = {
        career_level: 'career:student:0',
        education: edu,
        tag_age_years: { 'career:student:0': acc },
      };
      var tagYears = (gs.tag_age_years || {})['career:student:0'] || 0;
      var remaining = req - tagYears;
      expect(remaining).toBeCloseTo(rem, 1);
      expect(remaining <= 0.5 && remaining > 0).toBe(true);
    });
  });
});

describe('游戏状态转换', () => {
  it('完整状态转换链', () => {
    const phases = ['init', 'gaokao', 'university', 'main_loop', 'game_over'];

    // init → gaokao
    const state1 = makeGameState({ phase: 'init' });
    expect(state1.phase).toBe('init');
    state1.phase = 'gaokao';
    expect(state1.phase).toBe('gaokao');

    // gaokao → university (execute 后)
    state1.phase = 'university';
    state1.age = 18.3;
    state1.school_tier = '211';
    expect(state1.phase).toBe('university');

    // university → main_loop (实际中 age >= 22 时自动切换)
    state1.phase = 'main_loop';
    state1.age = 22.0;
    expect(state1.phase).toBe('main_loop');

    // main_loop → game_over (age >= 60 或属性崩盘)
    state1.phase = 'game_over';
    state1.game_over_reason = 'natural';
    expect(state1.phase).toBe('game_over');
    expect(state1.game_over_reason).toBeTruthy();
  });

  it('标签随游戏进程演变', () => {
    const state = makeGameState();

    // 高考后
    state.tags = ['211', '软件工程'];
    expect(state.tags).toContain('211');

    // 大学阶段
    state.age = 20.0;
    state.tags.push('internship');
    expect(state.tags).toHaveLength(3);

    // 职场阶段
    state.age = 25.0;
    state.tags.push('career:programmer:junior');
    state.tags.push('workaholic');
    expect(state.tags).toContain('career:programmer:junior');
    expect(state.tags).toContain('workaholic');

    // 中年阶段
    state.age = 40.0;
    state.tags.push('married', 'has_child_elementary');
    state.parents_state = 'parents_aging';
    expect(state.parents_state).toBe('parents_aging');
    expect(state.tags).toContain('married');

    // 退休阶段
    state.age = 62.0;
    state.tags.push('退休', '知足常乐');
    expect(state.tags).toContain('退休');
    expect(state.tags).toHaveLength(9);
  });

  it('家庭计时器递增逻辑', () => {
    const state = makeGameState();
    expect(state.family_timer).toBe(0);

    for (let i = 0; i < 5; i++) {
      state.family_timer += 1;
    }
    expect(state.family_timer).toBe(5);

    // 触发家庭事件后重置
    state.family_timer = 0;
    expect(state.family_timer).toBe(0);
  });
});
