import { expect, test, type Page } from '@playwright/test';

const mazeOf = (page: Page) => page.getByRole('group', { name: /数字迷宫，当前数字/ });
const resultOf = (page: Page) => page.getByRole('region', { name: '数字迷宫结果' });
const recordOf = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tt_f3') ?? '{}'));

test('清单中的 F3 卡片可进入数字迷宫', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '数字迷宫·按序通路' }) });
  await expect(card.getByRole('link')).toHaveAttribute('href', /^\/child\/play\/f3\/?$/);
  await card.getByRole('link').click();
  await expect(page.getByRole('heading', { name: '数字迷宫·按序通路' })).toBeVisible();
  await expect(page.getByText('走错数字会自动退回', { exact: false })).toBeVisible();
});

test('F3 自动按 1→N 走完并写入 tt_f3', async ({ page }) => {
  await page.goto('/child/play/f3?level=0&size=7&numbers=10&seed=20261202&limit=60&autosolve=1');
  await page.getByRole('button', { name: '按顺序出发' }).click();
  await expect(resultOf(page)).toBeVisible({ timeout: 20000 });
  await expect(resultOf(page)).toHaveAttribute('data-completed', 'true');
  await expect(resultOf(page)).toHaveAttribute('data-step', '10');
  await expect(resultOf(page)).toHaveAttribute('data-numbers', '10');
  await expect(resultOf(page)).toHaveAttribute('data-backtracks', '0');
  await expect(page.getByRole('heading', { name: '数字全走对啦！' })).toBeVisible();

  const record = await recordOf(page);
  expect(record.gameId).toBe('F3');
  const end = record.events.find((event: { type: string }) => event.type === 'end');
  expect(end).toMatchObject({ step: 10, numbers: 10, backtracks: 0 });
  expect(record.recentAccuracy[0]).toBe(1);
});

test('F3 走进错误数字后自动退回上一个数字并计一次回退', async ({ page }) => {
  await page.goto('/child/play/f3?level=0&size=7&numbers=10&seed=20261202&limit=60');
  await page.getByRole('button', { name: '按顺序出发' }).click();
  const maze = mazeOf(page);
  const start = Number(await maze.getAttribute('data-number-current'));
  const first = Number(await maze.getAttribute('data-number-next'));
  await maze.locator(`[data-maze-cell="${first}"]`).click();
  await expect(maze).toHaveAttribute('data-number-step', '2');
  await expect(maze).toHaveAttribute('data-number-current', String(first));

  // 走到数字 2 后，退回数字 1 所在的格子就是一次“走错数字”。
  await maze.locator(`[data-maze-cell="${start}"]`).click();
  await expect(maze).toHaveAttribute('data-number-backtracks', '1');
  await expect(maze.locator(`[data-maze-cell="${start}"]`)).toHaveAttribute('data-number-wrong');
  await expect(maze).toHaveAttribute('data-number-step', '2');
  await expect.poll(async () => Number(await maze.getAttribute('data-number-current'))).toBe(first);
});
