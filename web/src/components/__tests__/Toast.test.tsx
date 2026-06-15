import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { useGameStore } from '../../stores/gameStore';
import Toast from '../Toast/Toast';

describe('Toast', () => {
  beforeEach(() => {
    useGameStore.setState({
      gameId: null,
      gameState: null,
      loading: false,
      loadingText: '加载中...',
      toast: { message: '', type: 'none', visible: false },
    });
  });

  it('toast.visible=false 时渲染 null', () => {
    const { container } = render(<Toast />);
    expect(container.firstChild).toBeNull();
  });

  it('toast.visible=true 时显示消息', () => {
    useGameStore.getState().showToast('保存成功', 'success');
    render(<Toast />);

    expect(screen.getByText('保存成功')).toBeTruthy();
  });

  it('success 类型显示 ✅ 图标', () => {
    useGameStore.getState().showToast('操作成功', 'success');
    render(<Toast />);

    expect(screen.getByText('✅')).toBeTruthy();
  });

  it('error 类型显示 ❌ 图标', () => {
    useGameStore.getState().showToast('操作失败', 'error');
    render(<Toast />);

    expect(screen.getByText('❌')).toBeTruthy();
  });

  it('info 类型显示 ℹ️ 图标', () => {
    useGameStore.getState().showToast('提示', 'info');
    render(<Toast />);

    expect(screen.getByText('ℹ️')).toBeTruthy();
  });

  it('type=none 时不显示图标', () => {
    useGameStore.getState().showToast('无图标消息', 'none');
    render(<Toast />);

    // none type 不渲染图标（type !== 'none' → false）
    const icons = ['✅', '❌', 'ℹ️'];
    for (const icon of icons) {
      expect(screen.queryByText(icon)).toBeNull();
    }
  });

  it('点击 toast 触发 hideToast', () => {
    useGameStore.getState().showToast('可关闭', 'info');
    render(<Toast />);

    fireEvent.click(screen.getByRole('status'));
    expect(useGameStore.getState().toast.visible).toBe(false);
  });

  it('按下 Escape 触发 hideToast', () => {
    useGameStore.getState().showToast('按 Esc 关闭', 'info');
    render(<Toast />);

    fireEvent.keyDown(screen.getByRole('status'), { key: 'Escape' });
    expect(useGameStore.getState().toast.visible).toBe(false);
  });

  it('有正确的 role 和 aria-live', () => {
    useGameStore.getState().showToast('无障碍消息', 'info');
    render(<Toast />);

    const el = screen.getByRole('status');
    expect(el.getAttribute('aria-live')).toBe('polite');
  });
});
