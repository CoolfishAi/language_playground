import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { ChildHomeView } from '@/features/child-app/home';

describe('儿童首页', () => {
  it('显示三个训练入口和真实进度', () => {
    render(<ChildHomeView stats={{ todayCount: 2, stars: 3 }} />);
    expect(screen.getByRole('heading', { name: '今天想玩什么？' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: '选择训练' })).toContainElement(screen.getByRole('link', { name: /听一听/ }));
    expect(screen.getByText(/今天完成 2 次/)).toBeInTheDocument();
    expect(screen.getByText(/3 颗星星/)).toBeInTheDocument();
    for (const name of ['听一听', '说一说', '讲故事']) expect(screen.getByRole('link', { name: new RegExp(name) })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '家长入口' })).toHaveAttribute('href', '/parent/gate');
  });

  it('通过同一状态区域播报记录加载、成功和失败', () => {
    const view = render(<ChildHomeView stats={null} />);
    const status = within(view.container).getByRole('status');
    expect(status).toHaveTextContent('正在读取训练记录');
    view.rerender(<ChildHomeView stats={{ todayCount: 2, stars: 3 }} />);
    expect(within(view.container).getByRole('status')).toBe(status);
    expect(status).toHaveTextContent('今天完成 2 次');
    view.rerender(<ChildHomeView stats={null} error />);
    expect(within(view.container).getByRole('status')).toBe(status);
    expect(status).toHaveTextContent('暂时无法读取训练记录');
  });
});
