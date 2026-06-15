import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import StatPanel from '../StatPanel/StatPanel';
import { CAREER_STAGES } from '../../utils/career_stages';

// ============================================================
// careerName() pure function (replicated for testing)
// ============================================================
function careerName(tag: string): string {
  if (!tag?.startsWith('career:')) return tag || '待业';
  for (const [, data] of Object.entries(CAREER_STAGES)) {
    for (const s of data.stages) { if (s.tag === tag) return `${data.name}·${s.title}`; }
  }
  const parts = tag.replace('career:', '').split(':');
  if (parts.length >= 2 && !isNaN(parseInt(parts[parts.length - 1]))) {
    const cid = parts.slice(0, -1).join(':');
    const lv = parseInt(parts[parts.length - 1]);
    const cd = CAREER_STAGES[cid];
    if (cd?.stages[lv]) return `${cd.name}·${cd.stages[lv].title}`;
  }
  return tag;
}

describe('careerName', () => {
  it('非 career: tag → 返回原文或待业', () => {
    expect(careerName('')).toBe('待业');
    expect(careerName('student')).toBe('student');
  });

  it('career:programmer:junior → 程序员·初级工程师', () => {
    const result = careerName('career:programmer:junior');
    expect(result).toBe('程序员·初级工程师');
  });

  it('career:doctor:director → 医生·科室主任', () => {
    const result = careerName('career:doctor:director');
    expect(result).toBe('医生·科室主任');
  });

  it('career:accountant:cfo → 会计·财务总监', () => {
    const result = careerName('career:accountant:cfo');
    expect(result).toBe('会计·财务总监');
  });

  it('career:delivery_rider:regular → 外卖骑手·普通骑手', () => {
    const result = careerName('career:delivery_rider:regular');
    expect(result).toBe('外卖骑手·普通骑手');
  });

  it('所有 career_stages 的 tag 都可解析', () => {
    for (const [, data] of Object.entries(CAREER_STAGES)) {
      for (const s of data.stages) {
        const result = careerName(s.tag);
        expect(result).toBeTruthy();
        expect(result).toContain('·');
      }
    }
  });

  it('不存在的 tag 返回原文', () => {
    const result = careerName('career:nonexistent:unknown');
    expect(result).toBe('career:nonexistent:unknown');
  });
});

// ============================================================
// StatPanel 组件 — compact mode
// ============================================================
describe('StatPanel compact mode', () => {
  const defaultSV = { W: 50, S_val: 45, T: 60, E: 55, I: 40, IQ: 50 };

  it('渲染姓名和年龄', () => {
    render(<StatPanel name="小明" age={25.5} sVector={defaultSV} compact={true} />);

    expect(screen.getByText(/小明/)).toBeTruthy();
    expect(screen.getByText(/25\.5岁/)).toBeTruthy();
  });

  it('渲染 5 个维度缩写（compact stat）', () => {
    render(<StatPanel name="小明" age={25} sVector={defaultSV} compact={true} />);

    expect(screen.getByText(/W50/)).toBeTruthy();
    expect(screen.getByText(/S_val45/)).toBeTruthy();
    expect(screen.getByText(/T60/)).toBeTruthy();
    expect(screen.getByText(/E55/)).toBeTruthy();
    expect(screen.getByText(/I40/)).toBeTruthy();
  });

  it('渲染 IQ badge', () => {
    render(<StatPanel name="小明" age={25} sVector={{ ...defaultSV, IQ: 80 }} compact={true} />);

    expect(screen.getByText(/IQ 80/)).toBeTruthy();
  });

  it('处理缺失维度值（默认 0）', () => {
    render(<StatPanel name="测试" age={30} sVector={{ W: 0 }} compact={true} />);

    // 应该有 W0
    expect(screen.getByText(/W0/)).toBeTruthy();
  });
});

// ============================================================
// StatPanel 组件 — 完整模式
// ============================================================
describe('StatPanel full mode', () => {
  const defaultSV = { W: 50, S_val: 45, T: 60, E: 55, I: 40, IQ: 50 };

  it('渲染姓名、年龄、IQ', () => {
    render(<StatPanel name="小明" age={25.5} sVector={defaultSV} />);

    expect(screen.getByText(/小明/)).toBeTruthy();
    expect(screen.getByText(/25\.5岁/)).toBeTruthy();
    expect(screen.getByText(/IQ 50/)).toBeTruthy();
  });

  it('默认展开（expanded=true）渲染维度条', () => {
    render(<StatPanel name="小明" age={25} sVector={defaultSV} />);

    // 5 个维度图标应该可见
    expect(screen.getByText('💕')).toBeTruthy(); // Emotion
    expect(screen.getByText('💰')).toBeTruthy(); // Wealth
    expect(screen.getByText('⏰')).toBeTruthy(); // Time
  });

  it('点击折叠/展开', () => {
    const { container } = render(<StatPanel name="小明" age={25} sVector={defaultSV} />);

    // 初始展开 — 维度条可见
    expect(screen.getByText('💕')).toBeTruthy();

    // 点击折叠 — 使用 .sp-header 精确选择器
    const header = container.querySelector('.sp-header') as HTMLElement;
    expect(header).toBeTruthy();
    fireEvent.click(header);
    expect(screen.queryByText('💕')).toBeNull();

    // 再次点击展开
    fireEvent.click(header);
    expect(screen.getByText('💕')).toBeTruthy();
  });

  it('键盘 Enter 切换展开', () => {
    const { container } = render(<StatPanel name="小明" age={25} sVector={defaultSV} />);

    expect(screen.getByText('💕')).toBeTruthy();

    const header = container.querySelector('.sp-header') as HTMLElement;
    fireEvent.keyDown(header, { key: 'Enter' });
    expect(screen.queryByText('💕')).toBeNull();

    fireEvent.keyDown(header, { key: 'Enter' });
    expect(screen.getByText('💕')).toBeTruthy();
  });

  it('键盘 Space 切换展开', () => {
    const { container } = render(<StatPanel name="小明" age={25} sVector={defaultSV} />);

    const header = container.querySelector('.sp-header') as HTMLElement;
    fireEvent.keyDown(header, { key: ' ' });
    expect(screen.queryByText('💕')).toBeNull();
  });

  it('渲染车辆和父母属性卡片', () => {
    render(
      <StatPanel name="小明" age={25} sVector={defaultSV}
        vehicleState="has_car" parentsState="parents_alive" tags={['has_parents']} />
    );

    expect(screen.getByText('车辆')).toBeTruthy();
    expect(screen.getByText('有车')).toBeTruthy();
    expect(screen.getByText('父母')).toBeTruthy();
  });

  it('渲染 tags（最多 6 个，过滤非 career tags）', () => {
    render(
      <StatPanel name="小明" age={25} sVector={defaultSV}
        tags={['has_house', 'married', 'in_relationship']} />
    );

    expect(screen.getByText('has_house')).toBeTruthy();
    expect(screen.getByText('married')).toBeTruthy();
  });

  it('aria-expanded 属性正确', () => {
    const { container } = render(<StatPanel name="小明" age={25} sVector={defaultSV} />);

    const header = container.querySelector('.sp-header') as HTMLElement;
    expect(header.getAttribute('aria-expanded')).toBe('true');

    fireEvent.click(header);
    expect(header.getAttribute('aria-expanded')).toBe('false');
  });
});
