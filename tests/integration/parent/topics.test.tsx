import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { TopicLibrary } from '@/features/child-app/demo-courses';
import { validateBank } from '@/lib/content/schema';

const questions = validateBank(JSON.parse(readFileSync('public/content/published.json', 'utf8')).questions);
// 合并 master 后正式包扩充到 88 题；计数由题库独立计算，内容扩容不会误判为功能回归。
const total = questions.length;
const listenCount = questions.filter(question => question.moduleId === 'listen').length;
const listenL2Count = questions.filter(question => question.moduleId === 'listen' && question.difficulty === 2).length;
afterEach(cleanup);
const shown = (): number => Number(document.querySelector('[data-topic-count]')?.getAttribute('data-topic-count'));
const cards = (): HTMLElement[] => [...document.querySelectorAll('[data-topic-id]')] as HTMLElement[];

describe('家长端主题库', () => {
 it('默认全量展示正式包主题，卡片字段完整', () => {
  const { container } = render(<TopicLibrary questions={questions} />);
  expect(shown()).toBe(total);
  expect(cards()).toHaveLength(total);
  expect(screen.getByText(`共 ${total} 个主题 · 当前显示 ${total} 个`)).toBeInTheDocument();
  const first = cards()[0];
  expect(first.textContent).toContain('训练模块');
  expect(first.textContent).toContain('主题分类');
  expect(first.textContent).toContain('技能主题');
  expect(first.textContent).toContain('素材引用');
  expect(first.textContent).toContain('可玩状态');
  expect(container.querySelector('[data-topic-id="L001"]')).toBeTruthy();
 });

 it('按模块与难度组合筛选，计数基于全量题库', () => {
  render(<TopicLibrary questions={questions} />);
  fireEvent.click(screen.getByRole('button', { name: '听一听' }));
  expect(shown()).toBe(listenCount);
  fireEvent.click(screen.getByRole('button', { name: 'L2' }));
  expect(shown()).toBe(listenL2Count);
  expect(cards().every(card => card.getAttribute('data-topic-difficulty') === 'L2')).toBe(true);
  fireEvent.click(screen.getByRole('button', { name: '词汇与认识' }));
  expect(shown()).toBeGreaterThan(0);
  expect(cards().every(card => card.getAttribute('data-topic-category') === 'basics')).toBe(true);
  expect(screen.getByText(new RegExp(`共 ${total} 个主题`))).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: '清除筛选' }));
  expect(shown()).toBe(total);
 });

 it('无匹配结果时展示空态与清除入口，且可恢复全量', () => {
  render(<TopicLibrary questions={questions} />);
  fireEvent.click(screen.getByRole('button', { name: '讲故事' }));
  fireEvent.click(screen.getByRole('button', { name: 'L1' }));
 // 题库补齐 L1～L5 后，单纯「讲故事 + L1」已有题目；分类选项随模块过滤，
 // 选用讲故事模块内存在但 L1 无题的「原因与推理」得到零结果。
 fireEvent.click(screen.getByRole('button', { name: '原因与推理' }));
  expect(document.querySelector('[data-topic-count]')).toBeNull();
  expect(screen.getByText('没有符合条件的主题')).toBeInTheDocument();
  expect(screen.getByText(`共 ${total} 个主题 · 当前显示 0 个`)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: '清除筛选' }));
  expect(shown()).toBe(total);
 });
});
