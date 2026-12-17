import { expect, test, type Page } from '@playwright/test';

const mazeOf = (page: Page) => page.getByRole('group', { name: /迷宫，当前在/ });
const resultOf = (page: Page) => page.getByRole('region', { name: '迷宫寻宝结果' });
const recordOf = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tt_f2') ?? '{}'));

test('清单中的 F2 卡片可进入迷宫寻宝', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '迷宫寻宝' }) });
  await expect(card.getByRole('link')).toHaveAttribute('href', /^\/child\/play\/f2\/?$/);
  await card.getByRole('link').click();
  await expect(page.getByRole('heading', { name: '迷宫寻宝' })).toBeVisible();
  await expect(page.getByText('同一天，大家拿到的迷宫是一样的', { exact: false })).toBeVisible();
});

test('F2 自动走完宝物路线，结算宝物、步数与成绩并写入 tt_f2', async ({ page }) => {
  await page.goto('/child/play/f2?level=0&size=8&treasures=3&seed=20261202&limit=60&autosolve=1');
  await page.getByRole('button', { name: '出发寻宝' }).click();
  const maze = mazeOf(page);
  await expect(maze).toHaveAttribute('data-maze-seed', '20261202');
  await expect(resultOf(page)).toBeVisible({ timeout: 20000 });
  await expect(resultOf(page)).toHaveAttribute('data-completed', 'true');
  await expect(resultOf(page)).toHaveAttribute('data-collected', '3');
  await expect(resultOf(page)).toHaveAttribute('data-total', '3');
  await expect(page.getByRole('heading', { name: '宝物都找到啦！' })).toBeVisible();

  const record = await recordOf(page);
  expect(record.gameId).toBe('F2');
  const end = record.events.find((event: { type: string }) => event.type === 'end');
  expect(end).toMatchObject({ treasures: 3, totalTreasures: 3 });
  expect(record.recentAccuracy).toHaveLength(1);
  expect(record.recentAccuracy[0]).toBe(1);
});

test('F2 每日种子渲染 8×8 迷宫与 3 个宝物', async ({ page }) => {
  await page.goto('/child/play/f2?level=0&size=8&treasures=3&seed=20261202&limit=60');
  await page.getByRole('button', { name: '出发寻宝' }).click();
  await expect(mazeOf(page)).toHaveAttribute('data-maze-seed', '20261202');
  await expect(mazeOf(page).locator('button')).toHaveCount(64);
  await expect(mazeOf(page).locator('[data-treasure="here"]')).toHaveCount(3);
});
