import { expect, test } from '@playwright/test';

test('清单中的 D1 卡片可进入色词大作战', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '色词大作战·Stroop' }) });
  await expect(card.getByRole('link')).toHaveAttribute('href', /^\/child\/play\/d1\/?$/);
  await card.getByRole('link').click();
  await expect(page.getByRole('heading', { name: '色词大作战' })).toBeVisible();
});

test('D1 自动答对到点结束并写入 tt_d1 汇总', async ({ page }) => {
  await page.goto('/child/play/d1?limit=1&autosolve=1&palette=3&incongruent=0.3');
  await page.getByRole('button', { name: '开始看颜色' }).click();
  const result = page.getByRole('region', { name: '色词大作战完成结果' });
  await expect(result).toBeVisible({ timeout: 10000 });
  await expect(result).toHaveAttribute('data-accuracy', '1');
  await expect(result).toHaveAttribute('data-misses', '0');
  expect(Number(await result.getAttribute('data-trials'))).toBeGreaterThan(0);

  const telemetry = await page.evaluate(() => window.__telemetry);
  expect(telemetry?.gameId).toBe('D1');
  expect(telemetry?.version).toBe(1);
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'start')).toBe(true);
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_d1') ?? '{}'));
  expect(record.recentAccuracy).toEqual([1]);
});

test('D1 点错立即标出正确颜色并计入错误', async ({ page }) => {
  await page.goto('/child/play/d1?limit=1&wrongfirst=1&palette=3');
  await page.getByRole('button', { name: '开始看颜色' }).click();
  const ink = await page.locator('[data-word]').getAttribute('data-ink');
  await page.locator(`[data-color]:not([data-color="${ink}"])`).first().click();
  await expect(page.getByText(/它其实是用/)).toBeVisible();
  await expect(page.locator(`[data-color="${ink}"]`)).toHaveAttribute('data-state', 'correct');
  const result = page.getByRole('region', { name: '色词大作战完成结果' });
  await expect(result).toBeVisible({ timeout: 8000 });
  await expect(result).toHaveAttribute('data-misses', '1');
});

test('D1 最近三局全对会升档并给出庆祝反馈', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('tt_d1', JSON.stringify({
      gameId: 'D1', version: 1, recentAccuracy: [1, 1, 1], events: [],
    }));
  });
  await page.goto('/child/play/d1');
  await expect(page.getByText('升级啦！这次更有挑战性')).toBeVisible();
  const telemetry = await page.evaluate(() => window.__telemetry);
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'level_up')).toBe(true);
});

test('D1 中途退出记录 exit 且不增加近期成绩', async ({ page }) => {
  await page.goto('/child/play/d1?limit=10');
  await page.getByRole('button', { name: '开始看颜色' }).click();
  await page.getByRole('link', { name: '中途退出' }).click();
  await expect(page).toHaveURL(/\/child\/play\/games\/?$/);
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_d1') ?? '{}'));
  expect(record.events.some((event: { type: string }) => event.type === 'exit')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(0);
});

test('D1 在 320px 下色块与按钮不小于 48px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/child/play/d1?limit=10');
  await page.getByRole('button', { name: '开始看颜色' }).click();
  const choice = page.locator('[data-color]').first();
  await expect(choice).toBeVisible();
  const box = await choice.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width).toBeGreaterThanOrEqual(48);
  expect(box!.height).toBeGreaterThanOrEqual(48);
  const exit = await page.getByRole('link', { name: '中途退出' }).boundingBox();
  expect(exit!.height).toBeGreaterThanOrEqual(48);
});
