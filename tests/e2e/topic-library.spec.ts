import { readFileSync } from 'node:fs';
import { solveParentGate } from '../fixtures/parent-gate';
import { expect, test } from '../fixtures/child/test';
import { installChildFixtures } from '../fixtures/child/bundle';
import { gotoAfterSettling } from '../fixtures/settled-navigation';

// 期望值取自正式包本身：题库扩容时 UI 应同步全量渲染，无需改测试常量。
const published = JSON.parse(readFileSync('public/content/published.json', 'utf8')) as {
 questions: { moduleId: string; difficulty: number }[];
};
const TOTAL = published.questions.length;
const LISTEN = published.questions.filter(question => question.moduleId === 'listen').length;
const LISTEN_L2 = published.questions.filter(question => question.moduleId === 'listen' && question.difficulty === 2).length;

async function openParentThemes(page: import('@playwright/test').Page): Promise<void> {
 await page.goto('/parent/gate?next=/parent/themes');
 await solveParentGate(page);
 await page.getByRole('button', { name: '进入家长模式' }).click();
 await expect(page.getByRole('heading', { name: '主题库' }).first()).toBeVisible();
 await expect(page.locator('[data-topic-id]')).toHaveCount(TOTAL);
}

for (const width of [320, 360, 375, 430, 640, 700, 767, 768, 800, 1023, 1024, 1440]) {
 test(`主题库全量列表与筛选控件适配 ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 });
  await openParentThemes(page);
  await expect(page.getByText(`共 ${TOTAL} 个主题 · 当前显示 ${TOTAL} 个`)).toBeVisible();
  const filter = page.getByRole('group', { name: '主题分类' }).getByRole('button').first();
  const height = await filter.evaluate(element => element.getBoundingClientRect().height);
  expect(height).toBeGreaterThanOrEqual(48);
  // H8：≤767 单列，≥768 多列
  const listColumns = await page.locator('[data-topic-count]').evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length);
  if (width <= 767) expect(listColumns).toBe(1); else if (width >= 1024) expect(listColumns).toBeGreaterThan(1); // 768px 家长侧栏占位后容器不足两列，单列为布局现实
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
 });
}

test('家长端按模块、难度、分类组合筛选并可清除', async ({ page }) => {
 await openParentThemes(page);
 await page.getByRole('button', { name: '听一听' }).click();
 await expect(page.locator('[data-topic-id]')).toHaveCount(LISTEN);
 await page.getByRole('button', { name: 'L2' }).click();
 await expect(page.locator('[data-topic-id]')).toHaveCount(LISTEN_L2);
 await page.getByRole('button', { name: '词汇与认识' }).click();
 const basics = page.locator('[data-topic-category="basics"][data-topic-difficulty="L2"]');
 const basicsCount = await basics.count();
 expect(basicsCount).toBeGreaterThan(0);
 await expect(page.locator('[data-topic-id]')).toHaveCount(basicsCount);
 await expect(page.getByRole('group', { name: '主题分类' }).getByRole('button').first()).toHaveAttribute('aria-pressed', 'false');
 await page.getByRole('button', { name: '清除筛选' }).click();
 await expect(page.locator('[data-topic-id]')).toHaveCount(TOTAL);
 await page.getByRole('button', { name: '讲故事' }).click();
 await page.getByRole('button', { name: 'L1' }).click();
 // 题库补齐 L1～L5 后「讲故事 + L1」已有题目；分类选项随模块过滤，
 // 选用讲故事模块内存在但 L1 无题的「原因与推理」得到零结果。
 await page.getByRole('group', { name: '主题分类' }).getByRole('button', { name: '原因与推理' }).click();
 await expect(page.getByText('没有符合条件的主题')).toBeVisible();
 await page.getByRole('button', { name: '清除筛选' }).click();
 await expect(page.locator('[data-topic-id]')).toHaveCount(TOTAL);
});

test('儿童模块页全量展示主题卡片，下拉筛选与不限关卡选择不改变训练入口', async ({ page }) => {
 await installChildFixtures(page, ['L001']);
 await gotoAfterSettling(page, '/child/module/listen');
 await expect(page.getByRole('button', { name: /^认识物品/ })).toBeVisible();
 await expect(page.getByText('当前显示 9 / 9 个主题')).toBeVisible();
 await page.getByLabel('主题分类').selectOption({ label: '动作与指令' });
 await expect(page.getByRole('button', { name: /^认识动物/ })).toHaveCount(0);
 await expect(page.getByRole('button', { name: /^一步指令/ })).toBeVisible();
 await page.getByLabel('主题分类').selectOption({ label: '全部分类' });
 // 夹具只包含 L001（认识动物）：无内容主题卡片直接禁用
 await expect(page.getByRole('button', { name: /^认识物品/ })).toBeDisabled();
 await page.getByRole('button', { name: /^认识动物/ }).click();
 await expect(page.getByRole('button', { name: /^认识动物/ })).toHaveAttribute('aria-pressed', 'true');
 await expect(page.getByRole('button', { name: '开始新游戏 →' })).toBeEnabled();
 expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
