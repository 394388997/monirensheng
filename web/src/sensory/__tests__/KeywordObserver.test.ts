import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { startKeywordObserver, stopKeywordObserver } from '../perception/KeywordObserver';

describe('KeywordObserver', () => {
  beforeEach(() => {
    stopKeywordObserver();
    vi.useFakeTimers();
  });

  afterEach(() => {
    stopKeywordObserver();
    vi.useRealTimers();
  });

  it('start 和 stop 不抛异常', () => {
    expect(() => startKeywordObserver(vi.fn())).not.toThrow();
    expect(() => stopKeywordObserver()).not.toThrow();
  });

  it('重复 start 不抛异常', () => {
    startKeywordObserver(vi.fn());
    startKeywordObserver(vi.fn());
    expect(() => stopKeywordObserver()).not.toThrow();
  });

  it('匹配关键词时回调被调用', async () => {
    const cb = vi.fn();
    startKeywordObserver(cb);

    // 模拟 DOM 变化：添加包含关键词的文本
    const div = document.createElement('div');
    div.textContent = '⚡ 完美暴击！属性变化 ×8 倍！';
    document.body.appendChild(div);

    // 等待 MutationObserver（microtask）
    await vi.runAllTimersAsync();

    expect(cb).toHaveBeenCalledTimes(1);
    const rule = cb.mock.calls[0][0];
    expect(rule.triggers[0].textContains).toContain('完美暴击！');

    document.body.removeChild(div);
  });

  it('短文本（<4字）不触发回调', async () => {
    const cb = vi.fn();
    startKeywordObserver(cb);

    const div = document.createElement('div');
    div.textContent = '成功';
    document.body.appendChild(div);

    await vi.runAllTimersAsync();
    expect(cb).not.toHaveBeenCalled();

    document.body.removeChild(div);
  });

  it('无匹配关键词不触发回调', async () => {
    const cb = vi.fn();
    startKeywordObserver(cb);

    const div = document.createElement('div');
    div.textContent = '这是一段没有任何匹配关键词的普通文本';
    document.body.appendChild(div);

    await vi.runAllTimersAsync();
    expect(cb).not.toHaveBeenCalled();

    document.body.removeChild(div);
  });

  it('冷却期内不触发第二次回调', async () => {
    const cb = vi.fn();
    startKeywordObserver(cb);

    const div1 = document.createElement('div');
    div1.textContent = '完美暴击！第一次';
    document.body.appendChild(div1);

    await vi.runAllTimersAsync();
    expect(cb).toHaveBeenCalledTimes(1);

    // 立即添加第二条
    const div2 = document.createElement('div');
    div2.textContent = '完美暴击！第二次';
    document.body.appendChild(div2);

    await vi.runAllTimersAsync();
    // 冷却中，不触发
    expect(cb).toHaveBeenCalledTimes(1);

    document.body.removeChild(div1);
    document.body.removeChild(div2);
  });
});
