import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Modal from '../Modal/Modal';

describe('Modal', () => {
  it('visible=false 时渲染 null', () => {
    const { container } = render(
      <Modal visible={false} title="测试弹窗" onClose={() => {}}>
        <p>内容</p>
      </Modal>
    );
    expect(container.firstChild).toBeNull();
  });

  it('visible=true 时渲染内容', () => {
    render(
      <Modal visible={true} title="测试弹窗" onClose={() => {}}>
        <p>弹窗内容</p>
      </Modal>
    );
    expect(screen.getByText('测试弹窗')).toBeTruthy();
    expect(screen.getByText('弹窗内容')).toBeTruthy();
  });

  it('点击遮罩触发 onClose', () => {
    const onClose = vi.fn();
    render(
      <Modal visible={true} title="测试" onClose={onClose}>
        <p>内容</p>
      </Modal>
    );

    // 点击 mask（非 card 区域）
    fireEvent.click(screen.getByRole('dialog'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('点击卡片区域不触发 onClose（stopPropagation）', () => {
    const onClose = vi.fn();
    render(
      <Modal visible={true} title="测试" onClose={onClose}>
        <p>内容</p>
      </Modal>
    );

    // 点击 card 内部
    fireEvent.click(screen.getByText('内容'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('点击关闭按钮触发 onClose', () => {
    const onClose = vi.fn();
    render(
      <Modal visible={true} title="测试" onClose={onClose}>
        <p>内容</p>
      </Modal>
    );

    fireEvent.click(screen.getByText('✕'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('按下 Escape 触发 onClose', () => {
    const onClose = vi.fn();
    render(
      <Modal visible={true} title="测试" onClose={onClose}>
        <p>内容</p>
      </Modal>
    );

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('按下 Enter 在关闭按钮上触发 onClose', () => {
    const onClose = vi.fn();
    render(
      <Modal visible={true} title="测试" onClose={onClose}>
        <p>内容</p>
      </Modal>
    );

    const closeBtn = screen.getByText('✕');
    fireEvent.keyDown(closeBtn, { key: 'Enter' });
    expect(onClose).toHaveBeenCalled();
  });

  it('其他按键不触发 onClose', () => {
    const onClose = vi.fn();
    render(
      <Modal visible={true} title="测试" onClose={onClose}>
        <p>内容</p>
      </Modal>
    );

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'a' });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('aria 属性正确', () => {
    render(
      <Modal visible={true} title="提示信息" onClose={() => {}}>
        <p>内容</p>
      </Modal>
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-label')).toBe('提示信息');
  });

  it('关闭按钮有正确的 aria-label', () => {
    render(
      <Modal visible={true} title="测试" onClose={() => {}}>
        <p>内容</p>
      </Modal>
    );

    const closeBtn = screen.getByLabelText('关闭');
    expect(closeBtn).toBeTruthy();
  });
});
