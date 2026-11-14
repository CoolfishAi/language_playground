import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import Home from '@/app/page';
describe('基础首页', () => {
 it('展示儿童首页和训练入口', () => {
  render(<Home />);
  expect(screen.getByRole('heading', { level: 1, name: '今天想玩什么？' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /听一听/ })).toHaveAttribute('href', '/child/module/listen');
 });
});
