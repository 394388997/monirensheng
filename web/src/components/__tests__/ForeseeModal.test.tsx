import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import type { EventDefinition, ForeseeResult } from '../../api';
import React from 'react';

// Mock api dynamically (it's imported via dynamic import in the component)
const mockStepForesee = vi.fn();
vi.mock('../../api', () => ({
  stepForesee: (...args: unknown[]) => mockStepForesee(...args),
}));

import ForeseeModal from '../ForeseeModal/ForeseeModal';

const mockForeseeResult: ForeseeResult = {
  success_rate: 0.72,
  cost: { T: 6, W: 3 },
  yield_success: { W: 15, S_val: 5 },
  yield_fail: { T: -3 },
  age_after: 27.4,
  time_cost_years: 0.5,
  crit_preview: {
    base_rate: 0.3,
    luck_bonus: 0.05,
    minor_prob: 0.15,
    major_prob: 0.08,
    perfect_prob: 0.02,
    base_multiplier: 1,
    avg_multiplier: 1.5,
  },
};

const baseEvent: EventDefinition = {
  event_id: 'evt_test_001',
  event_name: '测试事件',
  risk_level: 'medium',
  time_cost_years: 0.5,
  pool: 'career',
};

describe('ForeseeModal', () => {
  beforeEach(() => {
    mockStepForesee.mockReset();
    mockStepForesee.mockResolvedValue(mockForeseeResult);
  });

  it('visible=false 返回 null', () => {
    const { container } = render(
      <ForeseeModal
        visible={false}
        event={baseEvent}
        gameId="g1"
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('event=null 时即使 visible=true 也返回 null', () => {
    const { container } = render(
      <ForeseeModal
        visible={true}
        event={null}
        gameId="g1"
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('visible=true 且 event 存在时渲染标题', () => {
    render(
      <ForeseeModal
        visible={true}
        event={baseEvent}
        gameId="g1"
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );
    expect(screen.getByText('⚡ 测试事件')).toBeTruthy();
  });

  it('渲染投入度 slider', () => {
    render(
      <ForeseeModal
        visible={true}
        event={baseEvent}
        gameId="g1"
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );
    // 用更精确的选择器避免匹配 guide-text 中的"投入度"
    const effortLabels = screen.getAllByText(/投入度/);
    expect(effortLabels.length).toBeGreaterThanOrEqual(2); // guide-text + slider label
    // 确认 slider label 含百分比
    const pctEl = screen.getByText(/50%/);
    expect(pctEl).toBeTruthy();
  });

  it('渲染时长 slider', () => {
    render(
      <ForeseeModal
        visible={true}
        event={baseEvent}
        gameId="g1"
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );
    expect(screen.getByText(/时长/)).toBeTruthy();
  });

  it('滑块含义说明可见', () => {
    render(
      <ForeseeModal
        visible={true}
        event={baseEvent}
        gameId="g1"
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );
    expect(screen.getByText(/投入度越高，成功率越高/)).toBeTruthy();
  });

  it('显示"返回重选"和"确认执行"按钮', () => {
    render(
      <ForeseeModal
        visible={true}
        event={baseEvent}
        gameId="g1"
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );
    expect(screen.getByText('返回重选')).toBeTruthy();
    expect(screen.getByText('⚡ 确认执行')).toBeTruthy();
  });

  it('点击"返回重选"触发 onCancel', () => {
    const onCancel = vi.fn();
    render(
      <ForeseeModal
        visible={true}
        event={baseEvent}
        gameId="g1"
        onConfirm={() => {}}
        onCancel={onCancel}
      />
    );
    fireEvent.click(screen.getByText('返回重选'));
    expect(onCancel).toHaveBeenCalled();
  });

  it('点击遮罩触发 onCancel', () => {
    const onCancel = vi.fn();
    render(
      <ForeseeModal
        visible={true}
        event={baseEvent}
        gameId="g1"
        onConfirm={() => {}}
        onCancel={onCancel}
      />
    );
    // 遮罩是 foresee-mask，其 onClick 传 onCancel
    const mask = document.querySelector('.foresee-mask');
    expect(mask).toBeTruthy();
    if (mask) {
      fireEvent.click(mask);
      expect(onCancel).toHaveBeenCalled();
    }
  });

  it('点击关闭按钮触发 onCancel', () => {
    const onCancel = vi.fn();
    render(
      <ForeseeModal
        visible={true}
        event={baseEvent}
        gameId="g1"
        onConfirm={() => {}}
        onCancel={onCancel}
      />
    );
    fireEvent.click(screen.getByText('✕'));
    expect(onCancel).toHaveBeenCalled();
  });

  it('确认执行调用 onConfirm(event, effort, timeYears)', async () => {
    const onConfirm = vi.fn();
    render(
      <ForeseeModal
        visible={true}
        event={baseEvent}
        gameId="g1"
        onConfirm={onConfirm}
        onCancel={() => {}}
      />
    );
    // 等待 loading 完成（API mock 已 resolve）
    await waitFor(() => {
      expect(screen.queryByText(/成功率/)).toBeTruthy();
    }, { timeout: 2000 });

    fireEvent.click(screen.getByText('⚡ 确认执行'));
    expect(onConfirm).toHaveBeenCalledWith(baseEvent, 0.5, 0.4);
  });

  it('加载中时确认按钮 disabled', async () => {
    // 不 resolve mockForesee → 一直 loading
    mockStepForesee.mockReturnValue(new Promise(() => {}));

    render(
      <ForeseeModal
        visible={true}
        event={baseEvent}
        gameId="g1"
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );

    const btn = screen.getByText('⚡ 确认执行') as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
  });

  it('API 返回后渲染成功率', async () => {
    render(
      <ForeseeModal
        visible={true}
        event={baseEvent}
        gameId="g1"
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('72%')).toBeTruthy();
    }, { timeout: 2000 });
  });

  it('API 返回后渲染暴击预览', async () => {
    render(
      <ForeseeModal
        visible={true}
        event={baseEvent}
        gameId="g1"
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('⚡ 暴击潜力')).toBeTruthy();
    }, { timeout: 2000 });
  });

  it('API 返回后渲染必然代价', async () => {
    render(
      <ForeseeModal
        visible={true}
        event={baseEvent}
        gameId="g1"
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('📉 必然代价')).toBeTruthy();
    }, { timeout: 2000 });
  });

  it('visible 切换时重置 effort/time/foreseeData', () => {
    const { rerender } = render(
      <ForeseeModal
        visible={true}
        event={baseEvent}
        gameId="g1"
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );

    // 先 visible=true → false → true
    rerender(
      <ForeseeModal
        visible={false}
        event={baseEvent}
        gameId="g1"
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );

    rerender(
      <ForeseeModal
        visible={true}
        event={baseEvent}
        gameId="g1"
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );

    // 重置后 effort 回到 50%
    expect(screen.getByText(/50%/)).toBeTruthy();
  });

  it('无 crit_preview 时不渲染暴击区域', async () => {
    mockStepForesee.mockResolvedValue({
      ...mockForeseeResult,
      crit_preview: null,
    });

    render(
      <ForeseeModal
        visible={true}
        event={baseEvent}
        gameId="g1"
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );

    await waitFor(() => {
      expect(screen.queryByText('⚡ 暴击潜力')).toBeNull();
    }, { timeout: 2000 });
  });
});
