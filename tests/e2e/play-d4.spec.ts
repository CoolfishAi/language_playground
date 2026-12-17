import { expect, test } from '@playwright/test';

test('清单中的 D4 卡片可进入整理书包', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '整理书包·多维分类' }) });
  await expect(card.getByRole('link')).toHaveAttribute('href', /^\/child\/play\/d4\/?$/);
  await card.getByRole('link').click();
  await expect(page.getByRole('heading', { name: '整理书包' })).toBeVisible();
});

test('D4 自动归类到全部完成并写入 tt_d4 汇总', async ({ page }) => {
  await page.goto('/child/play/d4?level=0&items=6&autosolve=1&limit=60');
  await page.getByRole('button', { name: '开始整理' }).click();
  const result = page.getByRole('region', { name: '整理书包完成结果' });
  await expect(result).toBeVisible({ timeout: 15000 });
  await expect(result).toHaveAttribute('data-accuracy', '1');
  await expect(result).toHaveAttribute('data-total', '6');
  await expect(result).toHaveAttribute('data-misses', '0');
  const telemetry = await page.evaluate(() => window.__telemetry);
  expect(telemetry?.gameId).toBe('D4');
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_d4') ?? '{}'));
  expect(record.recentAccuracy).toEqual([1]);
});

test('D4 放错格子会回弹，物品留在待分类区', async ({ page }) => {
  await page.goto('/child/play/d4?level=1&items=12&limit=60');
  await page.getByRole('button', { name: '开始整理' }).click();
  const item = page.locator('[data-item-id="0"]');
  await expect(item).toBeVisible();
  await item.click();
  await page.locator('[data-bin-id="math-textbook"]').click();
  await expect(item).toHaveAttribute('data-bounce', 'true');
  await expect(item).toBeVisible();
  await expect(page.getByText(/还剩 12 件/)).toBeVisible();
});

test('D4 最近三局全对会升档并给出庆祝反馈', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('tt_d4', JSON.stringify({
      gameId: 'D4', version: 1, recentAccuracy: [1, 1, 1], events: [],
    }));
  });
  await page.goto('/child/play/d4');
  await expect(page.getByText('升级啦！这次格子和物品都更多')).toBeVisible();
  const telemetry = await page.evaluate(() => window.__telemetry);
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'level_up')).toBe(true);
});

test('D4 中途退出记录 exit 且不增加近期成绩', async ({ page }) => {
  await page.goto('/child/play/d4?limit=60');
  await page.getByRole('button', { name: '开始整理' }).click();
  await page.getByRole('link', { name: '中途退出' }).click();
  await expect(page).toHaveURL(/\/child\/play\/games\/?$/);
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_d4') ?? '{}'));
  expect(record.events.some((event: { type: string }) => event.type === 'exit')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(0);
});

test('D4 在 320px 下物品与格子不小于 48px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/child/play/d4?limit=60');
  await page.getByRole('button', { name: '开始整理' }).click();
  const item = page.locator('[data-item-id]').first();
  await expect(item).toBeVisible();
  const itemBox = await item.boundingBox();
  expect(itemBox!.width).toBeGreaterThanOrEqual(48);
  expect(itemBox!.height).toBeGreaterThanOrEqual(48);
  const binBox = await page.locator('[data-bin-id]').first().boundingBox();
  expect(binBox!.height).toBeGreaterThanOrEqual(48);
});
