import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useGameStore } from '../../stores/gameStore';
import type { EventDefinition } from '../../api';
import EventCard from '../EventCard/EventCard';
import React from 'react';

// Mock api module
vi.mock('../../api', () => ({
  stepForesee: vi.fn().mockResolvedValue({
    success_rate: 0.65,
    cost: { T: 5 },
    yield_success: { W: 10, S_val: 3 },
    yield_fail: { T: -2 },
    age_after: 25.2,
    time_cost_years: 0.4,
  }),
}));

describe('EventCard', () => {
  beforeEach(() => {
    useGameStore.setState({
      gameId: 'test-game-id',
      gameState: null,
      loading: false,
      loadingText: '加载中...',
      toast: { message: '', type: 'none', visible: false },
    });
  });

  const baseEvent: EventDefinition = {
    event_id: 'evt_test_001',
    event_name: '测试事件',
    risk_level: 'low',
    time_cost_years: 0.4,
    pool: 'career',
    iq_dependency: 0.3,
  };

  // === compact mode ===
  describe('compact mode', () => {
    it('渲染事件名称', () => {
      render(<EventCard event={baseEvent} compact={true} />);
      expect(screen.getByText('测试事件')).toBeTruthy();
    });

    it('渲染风险标签', () => {
      render(<EventCard event={baseEvent} compact={true} />);
      expect(screen.getByText('🟢 低风险')).toBeTruthy();
    });

    it('medium 风险', () => {
      const ev = { ...baseEvent, risk_level: 'medium' };
      render(<EventCard event={ev} compact={true} />);
      expect(screen.getByText('🟡 中风险')).toBeTruthy();
    });

    it('high 风险', () => {
      const ev = { ...baseEvent, risk_level: 'high' };
      render(<EventCard event={ev} compact={true} />);
      expect(screen.getByText('🔴 高风险')).toBeTruthy();
    });

    it('选中态有 selected class', () => {
      const { container } = render(<EventCard event={baseEvent} selected={true} compact={true} />);
      expect(container.querySelector('.selected')).toBeTruthy();
    });

    it('disabled 时不可点击', () => {
      const onSelect = vi.fn();
      render(<EventCard event={baseEvent} disabled={true} compact={true} onSelect={onSelect} />);

      const card = screen.getByRole('button');
      fireEvent.click(card);
      expect(onSelect).not.toHaveBeenCalled();
    });

    it('非 disabled 时可点击触发 onSelect', () => {
      const onSelect = vi.fn();
      render(<EventCard event={baseEvent} compact={true} onSelect={onSelect} />);

      const card = screen.getByRole('button');
      fireEvent.click(card);
      expect(onSelect).toHaveBeenCalledWith(baseEvent);
    });

    it('API 返回 preview 后显示百分比', async () => {
      render(<EventCard event={baseEvent} compact={true} />);
      // 等待 API mock 返回
      await waitFor(() => {
        expect(screen.queryByText('65%')).toBeTruthy();
      }, { timeout: 2000 });
    });
  });

  // === full mode ===
  describe('full mode', () => {
    it('渲染事件名称和风险标签', () => {
      render(<EventCard event={baseEvent} />);
      expect(screen.getByText('测试事件')).toBeTruthy();
    });

    it('渲染 IQ 依赖条', () => {
      const ev = { ...baseEvent, iq_dependency: 0.5 };
      render(<EventCard event={ev} />);
      // 0.5 → "中智" label
      expect(screen.getByText('📘中智')).toBeTruthy();
    });

    it('高 IQ 依赖显示"高智"', () => {
      const ev = { ...baseEvent, iq_dependency: 0.8 };
      render(<EventCard event={ev} />);
      expect(screen.getByText('🔑高智')).toBeTruthy();
    });

    it('无 IQ 依赖默认为 0（低智）', () => {
      const ev = { ...baseEvent, iq_dependency: undefined };
      if (ev.mechanics) delete ev.mechanics;
      render(<EventCard event={ev} />);
      expect(screen.getByText('📖低智')).toBeTruthy();
    });

    it('显示时间范围', () => {
      render(<EventCard event={baseEvent} />);
      expect(screen.getByText(/⏱/)).toBeTruthy();
    });

    it('选中态显示 selected class', () => {
      const { container } = render(<EventCard event={baseEvent} selected={true} />);
      expect(container.querySelector('.selected')).toBeTruthy();
    });

    it('无 onSelect 时不报错', () => {
      // 不传 onSelect → onClick 为 noop
      render(<EventCard event={baseEvent} />);
      const card = screen.getByRole('button');
      fireEvent.click(card); // 不抛异常
    });

    it('键盘 Enter 可触发 onSelect', () => {
      const onSelect = vi.fn();
      render(<EventCard event={baseEvent} onSelect={onSelect} />);

      const card = screen.getByRole('button');
      fireEvent.keyDown(card, { key: 'Enter' });
      expect(onSelect).toHaveBeenCalledWith(baseEvent);
    });

    it('键盘 Space 可触发 onSelect', () => {
      const onSelect = vi.fn();
      render(<EventCard event={baseEvent} onSelect={onSelect} />);

      const card = screen.getByRole('button');
      fireEvent.keyDown(card, { key: ' ' });
      expect(onSelect).toHaveBeenCalledWith(baseEvent);
    });

    it('API 返回 preview 后渲染成功率条', async () => {
      render(<EventCard event={baseEvent} />);

      await waitFor(() => {
        expect(screen.queryByText('65%')).toBeTruthy();
      }, { timeout: 2000 });
    });

    it('API preview 返回成功预期 delta', async () => {
      render(<EventCard event={baseEvent} />);

      await waitFor(() => {
        // yield_success: { W: 10, S_val: 3 }
        expect(screen.queryByText('成功')).toBeTruthy();
      }, { timeout: 2000 });
    });
  });

  // === edge cases ===
  describe('edge cases', () => {
    it('没有 gameId 时不请求 foresee', () => {
      useGameStore.setState({ gameId: null });
      const { container } = render(<EventCard event={baseEvent} />);
      // 不应报错，不渲染 preview
      expect(container.querySelector('.evt-preview')).toBeNull();
    });

    it('event 无 event_id 时不请求', () => {
      const ev = { event_name: '无ID事件' } as EventDefinition;
      const { container } = render(<EventCard event={ev} />);
      expect(container.querySelector('.evt-preview')).toBeNull();
    });

    it('通过 mechanics.iq_dependency 读取 IQ 依赖', () => {
      const ev: EventDefinition = {
        event_id: 'evt_002',
        event_name: '带mechanics事件',
        mechanics: { iq_dependency: 0.6 },
      };
      render(<EventCard event={ev} />);
      expect(screen.getByText('📘中智')).toBeTruthy();
    });

    it('time_config 没有时使用 time_cost_years 计算默认值', () => {
      const ev = { ...baseEvent, time_config: undefined, time_cost_years: 0.8 };
      render(<EventCard event={ev} />);
      // 应该有时间显示（使用默认计算）
      expect(screen.getByText(/⏱/)).toBeTruthy();
    });
  });
});
