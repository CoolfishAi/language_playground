import { expect, test } from '@playwright/test';

test('清单中的 A2 卡片可进入倒序舒尔特', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '倒序舒尔特' }) });
  await expect(card.getByRole('link', { name: '开始玩 →' })).toHaveAttribute('href', /^\/child\/play\/a2\/?$/);
  await card.getByRole('link', { name: '开始玩 →' }).click();
  await expect(page.getByRole('heading', { name: '倒序舒尔特' })).toBeVisible();
});

test('A2 按从大到小点完一轮后给出成绩并写入本地汇总', async ({ page }) => {
  await page.goto('/child/play/a2?size=4&rounds=1&banner=0');
  await page.getByRole('button', { name: '开始闯关' }).click();
  const board = page.getByRole('group', { name: '倒序数字格子' });
  await expect(board.getByRole('button')).toHaveCount(16);
  for (let value = 16; value >= 1; value--) {
    await board.getByRole('button', { name: new RegExp(`^数字 ${value}，`) }).click();
  }
  await expect(page.getByRole('heading', { name: '全部轮次完成啦！' })).toBeVisible();
  const live = await page.evaluate(() => window.__telemetry);
  expect(live?.events.some((event: { type: string }) => event.type === 'start')).toBe(true);
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_a2') ?? '{}'));
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
});

test('A2 点错给出提示，中途退出记录 exit 事件', async ({ page }) => {
  await page.goto('/child/play/a2?size=4&banner=0');
  await page.getByRole('button', { name: '开始闯关' }).click();
  const board = page.getByRole('group', { name: '倒序数字格子' });
  await board.getByRole('button', { name: /^数字 8，/ }).click();
  await expect(page.getByRole('status')).toContainText('下一个是 16');
  await expect(page.getByText('点错 1 次')).toBeVisible();
  await page.getByRole('link', { name: '中途退出' }).click();
  await expect(page).toHaveURL(/\/child\/play\/?$/);
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_a2') ?? '{}'));
  expect(record.events.some((event: { type: string }) => event.type === 'exit')).toBe(true);
});

test('A2 完成两轮后显示规则切换次数', async ({ page }) => {
  await page.goto('/child/play/a2?size=4&rounds=2&switchEvery=1&banner=0');
  await page.getByRole('button', { name: '开始闯关' }).click();
  const board = page.getByRole('group', { name: '倒序数字格子' });
  for (let value = 16; value >= 1; value--) {
    await board.getByRole('button', { name: new RegExp(`^数字 ${value}，`) }).click();
  }
  for (const value of [16, 14, 12, 10, 8, 6, 4, 2, 15, 13, 11, 9, 7, 5, 3, 1]) {
    await board.getByRole('button', { name: new RegExp(`^数字 ${value}，`) }).click();
  }
  await expect(page.getByRole('heading', { name: '全部轮次完成啦！' })).toBeVisible();
  await expect(page.getByText('换规则', { exact: true })).toBeVisible();
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_a2') ?? '{}'));
  const end = record.events.find((event: { type: string }) => event.type === 'end');
  expect(end.switches).toBe(1);
});
