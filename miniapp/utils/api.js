/**
 * API 客户端 — 封装 wx.request
 *
 * 所有后端 API 调用集中在这里，统一处理：
 * - baseURL 拼接
 * - 请求/响应拦截
 * - 错误处理 + Toast 提示
 */

const app = getApp();

/**
 * 通用请求方法
 * @param {string} path - API 路径（如 '/game/new'）
 * @param {object} options - { method, data, showLoading, errorMsg }
 * @returns {Promise<any>}
 */
function request(path, options = {}) {
  const {
    method = 'GET',
    data = {},
    showLoading = true,
    errorMsg = '请求失败，请重试',
  } = options;

  if (showLoading) {
    wx.showLoading({ title: '加载中...', mask: true });
  }

  return new Promise((resolve, reject) => {
    const baseURL = app ? app.globalData.baseURL : 'http://localhost:8000';

    wx.request({
      url: `${baseURL}${path}`,
      method,
      data,
      timeout: 10000,  // 10 秒超时，避免无限挂起
      header: {
        'Content-Type': 'application/json',
      },
      success(res) {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
        } else {
          const detail = res.data?.detail || errorMsg;
          wx.showToast({ title: detail, icon: 'none', duration: 2000 });
          reject(new Error(detail));
        }
      },
      fail(err) {
        wx.showToast({ title: '网络连接失败', icon: 'none', duration: 2000 });
        reject(err);
      },
      complete() {
        if (showLoading) {
          wx.hideLoading();
        }
      },
    });
  });
}

// ============================================================
// 游戏流程 API
// ============================================================

/** POST /game/new — 创建新游戏 */
export function createGame(characterName, background, seed) {
  return request('/game/new', {
    method: 'POST',
    data: {
      character_name: characterName,
      background,
      seed: seed || null,
    },
    errorMsg: '创建游戏失败',
  });
}

/** POST /game/state/{gameId} — 查询游戏状态 */
export function getGameState(gameId) {
  return request(`/game/state/${gameId}`).catch(() => null);
}

/** GET /game/saves — 获取存档列表 */
export function listSaves(limit = 10) {
  return request(`/game/saves?limit=${limit}`, { showLoading: false }).catch(() => ({ saves: [] }));
}

// ============================================================
// 高考 API
// ============================================================

/** POST /game/gaokao/foresee — 高考推演预览 */
export function gaokaoForesee(gameId, effort) {
  return request('/game/gaokao/foresee', {
    method: 'POST',
    data: { game_id: gameId, effort },
    showLoading: false,
  });
}

/** POST /game/gaokao/execute — 高考执行结算 (v8) */
export function gaokaoExecute(gameId, effort, luckMultiplier) {
  return request('/game/gaokao/execute', {
    method: 'POST',
    data: { game_id: gameId, effort, luck_multiplier: luckMultiplier || 4.0 },
    errorMsg: '高考结算失败',
  });
}

/** POST /game/gaokao/set-manual-school — 手动填写实际录取学校 (v7) */
export function setManualSchool(gameId, schoolName, schoolTier) {
  return request('/game/gaokao/set-manual-school', {
    method: 'POST',
    data: { game_id: gameId, manual_school_name: schoolName, manual_school_tier: schoolTier },
    errorMsg: '保存学校失败',
  });
}

// ============================================================
// 主循环 API
// ============================================================

/** POST /game/step/intent — 提交意图，获取候选事件 */
export function submitIntent(gameId, intent) {
  return request('/game/step/intent', {
    method: 'POST',
    data: { game_id: gameId, intent },
    errorMsg: '获取事件失败',
  });
}

/** POST /game/step/foresee — 事件推演预览 */
export function stepForesee(gameId, eventId, effort) {
  return request('/game/step/foresee', {
    method: 'POST',
    data: { game_id: gameId, event_id: eventId, effort },
    showLoading: false,
  });
}

/** POST /game/step/execute — 执行事件结算 */
export function stepExecute(gameId, eventId, effort, clientStepNumber) {
  return request('/game/step/execute', {
    method: 'POST',
    data: {
      game_id: gameId,
      event_id: eventId,
      effort,
      client_step_number: clientStepNumber,
    },
    errorMsg: '结算失败',
  });
}

// ============================================================
// 复盘 API
// ============================================================

/** GET /replay/log/{gameId} — 获取事件回忆列表 */
export function getEventLog(gameId, limit = 20, offset = 0) {
  return request(`/replay/log/${gameId}?limit=${limit}&offset=${offset}`, {
    showLoading: offset === 0,
  });
}

/** GET /replay/ending/{gameId} — 获取结局总结 */
export function getEnding(gameId) {
  return request(`/replay/ending/${gameId}`, {
    errorMsg: '获取结局失败',
  });
}

/** GET /replay/narrations/{gameId} — 获取所有旁白 */
// (v4) 学历系统
export function educationEnroll(gameId, studentCategory, major) {
  return request("/game/education/enroll", { method: "POST",
    data: { game_id: gameId, student_category: studentCategory, major: major },
    errorMsg: "入学失败"
  });
}

export function educationGraduate(gameId, choice, opts) {
  opts = opts || {};
  return request('/game/education/graduate', {
    method: 'POST',
    data: {
      game_id: gameId,
      choice: choice,
      new_category: opts.newCategory || '',
      career_id: opts.careerId || '',
      education_level: opts.educationLevel || 'bachelor',
      promote_to_tag: opts.promoteToTag || '',
    },
    errorMsg: '操作失败',
  });
}

export function getNarrations(gameId) {
  return request(`/replay/narrations/${gameId}`, {
    showLoading: false,
    errorMsg: '获取旁白失败',
  });
}
