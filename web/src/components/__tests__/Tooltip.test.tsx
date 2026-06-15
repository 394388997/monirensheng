import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import Tooltip from '../Tooltip/Tooltip';

describe('Tooltip', () => {
  it('渲染 children', () => {
    render(
      <Tooltip content="提示文本">
        <button>悬停我</button>
      </Tooltip>,
    );
    expect(screen.getByText('悬停我')).toBeDefined();
  });

  it('hover 时显示 tooltip', async () => {
    render(
      <Tooltip content="这是提示">
        <span>目标</span>
      </Tooltip>,
    );
    const host = screen.getByText('目标').closest('.tooltip-host')!;
    await act(() => {
      fireEvent.mouseEnter(host);
    });
    expect(screen.getByRole('tooltip')).toBeDefined();
    expect(screen.getByRole('tooltip').textContent).toBe('这是提示');
  });

  it('移开鼠标后隐藏 tooltip', async () => {
    render(
      <Tooltip content="提示">
        <span>目标</span>
      </Tooltip>,
    );
    const host = screen.getByText('目标').closest('.tooltip-host')!;

    await act(() => fireEvent.mouseEnter(host));
    expect(screen.getByRole('tooltip')).toBeDefined();

    await act(() => fireEvent.mouseLeave(host));
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('focus 时显示 tooltip', async () => {
    render(
      <Tooltip content="聚焦提示">
        <button>按钮</button>
      </Tooltip>,
    );
    const host = screen.getByText('按钮').closest('.tooltip-host')!;

    await act(() => fireEvent.focus(host));
    expect(screen.getByRole('tooltip')).toBeDefined();
  });

  it('空 content 时 tooltip 气泡仍渲染（但为空）', async () => {
    render(
      <Tooltip content="">
        <span>目标</span>
      </Tooltip>,
    );
    const host = screen.getByText('目标').closest('.tooltip-host')!;
    await act(() => fireEvent.mouseEnter(host));
    const bubble = screen.getByRole('tooltip');
    expect(bubble).toBeDefined();
    expect(bubble.textContent).toBe('');
  });

  it('position=top 时 bubble class 包含 top', async () => {
    render(
      <Tooltip content="上方" position="top">
        <span>目标</span>
      </Tooltip>,
    );
    const host = screen.getByText('目标').closest('.tooltip-host')!;
    await act(() => fireEvent.mouseEnter(host));
    expect(screen.getByRole('tooltip').className).toContain('top');
  });
});
