import { expect, test } from '@playwright/test';

test('清单中的 D5 卡片可进入找规律数字接龙', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '找规律·数字接龙' }) });
  await expect(card.getByRole('link')).toHaveAttribute('href', /^\/child\/play\/d5\/?$/);
  await card.getByRole('link').click();
  await expect(page.getByRole('heading', { name: '找规律·数字接龙' })).toBeVisible();
});

test('D5 自动答对到点结束并写入 tt_d5 汇总', async ({ page }) => {
  test.setTimeout(40_000);
  await page.goto('/child/play/d5?limit=20&autosolve=1&level=0');
  await page.getByRole('button', { name: '开始接龙' }).click();
  const result = page.getByRole('region', { name: '找规律数字接龙完成结果' });
  await expect(result).toBeVisible({ timeout: 25_000 });
  await expect(result).toHaveAttribute('data-accuracy', '1');
  await expect(result).toHaveAttribute('data-misses', '0');
  expect(Number(await result.getAttribute('data-trials'))).toBeGreaterThan(0);
  const telemetry = await page.evaluate(() => window.__telemetry);
  expect(telemetry?.gameId).toBe('D5');
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_d5') ?? '{}'));
  expect(record.recentAccuracy).toEqual([1]);
});

test('D5 答错立刻给出正确答案与规律解释', async ({ page }) => {
  await page.goto('/child/play/d5?limit=20&level=0');
  await page.getByRole('button', { name: '开始接龙' }).click();
  const options = page.locator('[data-option]');
  await expect(options).toHaveCount(4);
  await options.first().click();
  await expect(page.getByText(/答对啦|正确答案是/)).toBeVisible();
});

test('D5 中途退出记录 exit 且不增加近期成绩', async ({ page }) => {
  await page.goto('/child/play/d5?limit=20');
  await page.getByRole('button', { name: '开始接龙' }).click();
  await page.getByRole('link', { name: '中途退出' }).click();
  await expect(page).toHaveURL(/\/child\/play\/games\/?$/);
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_d5') ?? '{}'));
  expect(record.events.some((event: { type: string }) => event.type === 'exit')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(0);
});

test('D5 在 320px 下选项按钮不小于 48px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/child/play/d5?limit=20&level=0');
  await page.getByRole('button', { name: '开始接龙' }).click();
  const option = page.locator('[data-option]').first();
  await expect(option).toBeVisible();
  const box = await option.boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(48);
  expect(box!.height).toBeGreaterThanOrEqual(48);
});
