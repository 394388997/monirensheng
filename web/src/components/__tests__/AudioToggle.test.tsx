import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import AudioToggle from '../AudioToggle/AudioToggle';

// Mock localStorage
const storage: Record<string, string> = {};
beforeEach(() => {
  Object.keys(storage).forEach((k) => delete storage[k]);
  vi.stubGlobal('localStorage', {
    getItem: vi.fn((k: string) => storage[k] ?? null),
    setItem: vi.fn((k: string, v: string) => { storage[k] = v; }),
    removeItem: vi.fn((k: string) => { delete storage[k]; }),
  });
});

describe('AudioToggle', () => {
  it('渲染喇叭按钮', () => {
    render(<AudioToggle />);
    const btn = screen.getByRole('button');
    expect(btn).toBeDefined();
    expect(btn.getAttribute('aria-label')).toMatch(/音效/);
  });

  it('默认关闭 → 显示 🔇', () => {
    render(<AudioToggle />);
    const btn = screen.getByRole('button');
    expect(btn.textContent).toContain('🔇');
    expect(btn.textContent).toContain('OFF');
  });

  it('点击切换状态', async () => {
    render(<AudioToggle />);
    const btn = screen.getByRole('button');

    expect(btn.textContent).toContain('🔇');

    await act(() => fireEvent.click(btn));
    expect(btn.textContent).toContain('🔊');
    expect(btn.textContent).toContain('ON');

    await act(() => fireEvent.click(btn));
    expect(btn.textContent).toContain('🔇');
    expect(btn.textContent).toContain('OFF');
  });

  it('初始关闭，点击开启后 localStorage 被写入 1', async () => {
    render(<AudioToggle />);
    const btn = screen.getByRole('button');

    // 初始是关闭的（默认）
    await act(() => fireEvent.click(btn)); // 开启
    expect(storage['sensory_enabled']).toBe('1');
    expect(storage['sensory_voice_enabled']).toBe('1');
    expect(storage['sensory_anim_enabled']).toBe('1');

    await act(() => fireEvent.click(btn)); // 关闭
    expect(storage['sensory_enabled']).toBe('0');
    expect(storage['sensory_voice_enabled']).toBe('0');
    expect(storage['sensory_anim_enabled']).toBe('0');
  });
});
