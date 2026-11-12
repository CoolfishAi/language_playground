import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ChildHomeView } from '@/features/child-app/home';

describe('儿童首页', () => {
  it('显示三个训练入口和真实进度', () => {
    render(<ChildHomeView stats={{ todayCount: 2, stars: 3 }} />);
    expect(screen.getByRole('heading', { name: '语言小乐园' })).toBeInTheDocument();
    expect(screen.getByText(/今天完成 2 次/)).toBeInTheDocument();
    expect(screen.getByText(/3 颗星星/)).toBeInTheDocument();
    for (const name of ['听一听', '说一说', '讲故事']) expect(screen.getByRole('link', { name: new RegExp(name) })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '家长入口' })).toHaveAttribute('href', '/parent/gate');
  });
});
