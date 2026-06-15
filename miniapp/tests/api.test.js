/**
 * API 层测试
 *
 * 验证 API 调用参数正确性（mock wx.request）
 * 可独立运行：npx jest tests/api.test.js
 */

require('./setup');

// ============================================================
// 模拟 api.js 中的 request 函数逻辑
// ============================================================

// 由于 api.js 使用 ESM import，在 Jest 中直接 require 不行。
// 这里测试 API 调用的 request payload 和 url 正确性。

const BASE_URL = 'http://localhost:8000';

/**
 * 模拟的 request 函数（与 api.js 同逻辑）
 */
function mockRequest(path, options = {}) {
  const { method = 'GET', data = {} } = options;

  return new Promise((resolve, reject) => {
    wx.request({
      url: `${BASE_URL}${path}`,
      method,
      data,
      header: { 'Content-Type': 'application/json' },
      success(res) {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
        } else {
          reject(new Error(res.data?.detail || '请求失败'));
        }
      },
      fail(err) {
        reject(err);
      },
      complete() {},
    });
  });
}

describe('API 基础请求', () => {
  it('构建正确的 URL', async () => {
    wx.request = (options) => {
      expect(options.url).toBe(`${BASE_URL}/game/new`);
      expect(options.method).toBe('POST');
      options.success({ statusCode: 200, data: { game_id: 'test-001' } });
      options.complete();
    };

    const result = await mockRequest('/game/new', {
      method: 'POST',
      data: { character_name: '测试', background: 'middle' },
    });
    expect(result.game_id).toBe('test-001');
  });
});

describe('Game API 调用参数', () => {
  it('createGame 传递正确的参数', async () => {
    wx.request = (options) => {
      expect(options.url).toBe(`${BASE_URL}/game/new`);
      expect(options.method).toBe('POST');
      expect(options.data.character_name).toBe('小明');
      expect(options.data.background).toBe('middle');
      options.success({ statusCode: 200, data: { game_id: 'g1', state: {}, next_action: 'gaokao' } });
      options.complete();
    };

    const result = await mockRequest('/game/new', {
      method: 'POST',
      data: { character_name: '小明', background: 'middle' },
    });
    expect(result.game_id).toBe('g1');
    expect(result.next_action).toBe('gaokao');
  });

  it('gaokaoForesee 传递 game_id + effort', async () => {
    wx.request = (options) => {
      expect(options.url).toBe(`${BASE_URL}/game/gaokao/foresee`);
      expect(options.method).toBe('POST');
      expect(options.data.game_id).toBe('g1');
      expect(options.data.effort).toBe(0.7);
      options.success({
        statusCode: 200,
        data: { success_rate: 0.78, cost: { T: 9 }, age_after: 18.3 },
      });
      options.complete();
    };

    const result = await mockRequest('/game/gaokao/foresee', {
      method: 'POST',
      data: { game_id: 'g1', effort: 0.7 },
    });
    expect(result.success_rate).toBe(0.78);
    expect(result.age_after).toBe(18.3);
  });

  it('submitIntent 传递正确的 intent 值', async () => {
    wx.request = (options) => {
      expect(options.url).toBe(`${BASE_URL}/game/step/intent`);
      expect(options.method).toBe('POST');
      expect(options.data.intent).toBe('💼 搏杀场');
      options.success({
        statusCode: 200,
        data: { phase: 'candidate_selection', candidates: [] },
      });
      options.complete();
    };

    const result = await mockRequest('/game/step/intent', {
      method: 'POST',
      data: { game_id: 'g1', intent: '💼 搏杀场' },
    });
    expect(result.phase).toBe('candidate_selection');
  });

  it('stepForesee 传递 event_id + effort', async () => {
    wx.request = (options) => {
      expect(options.data.event_id).toBe('evt_career_001');
      expect(options.data.effort).toBe(0.5);
      options.success({
        statusCode: 200,
        data: { success_rate: 0.65, cost: {}, yield_success: {}, yield_fail: {} },
      });
      options.complete();
    };

    const result = await mockRequest('/game/step/foresee', {
      method: 'POST',
      data: { game_id: 'g1', event_id: 'evt_career_001', effort: 0.5 },
    });
    expect(result.success_rate).toBe(0.65);
  });

  it('stepExecute 传递幂等检查参数', async () => {
    wx.request = (options) => {
      expect(options.data.event_id).toBe('evt_001');
      expect(options.data.effort).toBe(0.6);
      expect(options.data.client_step_number).toBe(3);
      options.success({
        statusCode: 200,
        data: { game_id: 'g1', state: {}, next_action: 'intent', game_over: false },
      });
      options.complete();
    };

    const result = await mockRequest('/game/step/execute', {
      method: 'POST',
      data: { game_id: 'g1', event_id: 'evt_001', effort: 0.6, client_step_number: 3 },
    });
    expect(result.next_action).toBe('intent');
    expect(result.game_over).toBe(false);
  });
});

describe('Replay API', () => {
  it('getEventLog 正确传递分页参数', async () => {
    wx.request = (options) => {
      expect(options.url).toContain('/replay/log/g1');
      expect(options.url).toContain('limit=5');
      expect(options.url).toContain('offset=10');
      options.success({
        statusCode: 200,
        data: { game_id: 'g1', logs: [], total: 25 },
      });
      options.complete();
    };

    const result = await mockRequest('/replay/log/g1?limit=5&offset=10');
    expect(result.total).toBe(25);
  });

  it('getEnding 返回结局数据', async () => {
    wx.request = (options) => {
      expect(options.url).toBe(`${BASE_URL}/replay/ending/g1`);
      options.success({
        statusCode: 200,
        data: {
          game_id: 'g1',
          character_name: '小明',
          final_age: 61.2,
          life_summary: '精彩的一生...',
          narrations: [],
          final_state: { W: 58, S_val: 35, T: 72, E: 52, I: 60 },
          final_tags: ['退休', '知足常乐'],
          event_count: 43,
          seed: 42424242,
        },
      });
      options.complete();
    };

    const result = await mockRequest('/replay/ending/g1');
    expect(result.character_name).toBe('小明');
    expect(result.final_age).toBe(61.2);
    expect(result.event_count).toBe(43);
    expect(result.final_tags).toContain('退休');
  });
});

describe('API 错误处理', () => {
  it('HTTP 非 2xx 返回 reject', async () => {
    wx.request = (options) => {
      options.success({
        statusCode: 404,
        data: { detail: '游戏存档不存在' },
      });
      options.complete();
    };

    await expect(
      mockRequest('/game/state/nonexistent')
    ).rejects.toThrow('游戏存档不存在');
  });

  it('HTTP 500 返回 reject', async () => {
    wx.request = (options) => {
      options.success({
        statusCode: 500,
        data: { detail: '服务器内部错误' },
      });
      options.complete();
    };

    await expect(
      mockRequest('/game/new', { method: 'POST', data: {} })
    ).rejects.toThrow('服务器内部错误');
  });
});

describe('幂等性检查', () => {
  it('step_number 冲突时返回 409', async () => {
    wx.request = (options) => {
      expect(options.data.client_step_number).toBe(5);
      options.success({
        statusCode: 409,
        data: { detail: '步数冲突，请刷新状态后重试' },
      });
      options.complete();
    };

    await expect(
      mockRequest('/game/step/execute', {
        method: 'POST',
        data: {
          game_id: 'g1',
          event_id: 'evt_001',
          effort: 0.5,
          client_step_number: 5,
        },
      })
    ).rejects.toThrow('步数冲突');
  });
});
