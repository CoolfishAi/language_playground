import { expect, test } from '@playwright/test';

test('清单中的 D3 卡片可进入颜色 / 形状裁判', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '颜色 / 形状裁判' }) });
  await expect(card.getByRole('link')).toHaveAttribute('href', /^\/child\/play\/d3\/?$/);
  await card.getByRole('link').click();
  await expect(page.getByRole('heading', { name: '颜色 / 形状裁判' })).toBeVisible();
});

test('D3 自动放对到全部完成并写入 tt_d3 汇总', async ({ page }) => {
  await page.goto('/child/play/d3?level=1&items=6&switch=2&autosolve=1&limit=30');
  await page.getByRole('button', { name: '开始当裁判' }).click();
  const result = page.getByRole('region', { name: '颜色形状裁判完成结果' });
  await expect(result).toBeVisible({ timeout: 15000 });
  await expect(result).toHaveAttribute('data-accuracy', '1');
  await expect(result).toHaveAttribute('data-trials', '6');
  const telemetry = await page.evaluate(() => window.__telemetry);
  expect(telemetry?.gameId).toBe('D3');
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_d3') ?? '{}'));
  expect(record.recentAccuracy).toEqual([1]);
});

test('D3 按块切换横幅，块首标出「规则换了」', async ({ page }) => {
  test.setTimeout(30_000);
  await page.goto('/child/play/d3?level=1&items=8&switch=2&autosolve=1&limit=30');
  await page.getByRole('button', { name: '开始当裁判' }).click();
  await expect(page.locator('[data-dimension="shape"][data-switch="true"]')).toBeVisible({ timeout: 9000 });
  await expect(page.locator('[data-dimension="shape"]')).toContainText('规则换了');
});

test('D3 放错会回弹并留在待分类区', async ({ page }) => {
  await page.goto('/child/play/d3?level=1&items=6&switch=50&limit=30');
  await page.getByRole('button', { name: '开始当裁判' }).click();
  const item = page.locator('[data-item-id="0"]');
  await expect(item).toBeVisible();
  await item.click();
  const dimension = await page.locator('[data-dimension]').getAttribute('data-dimension');
  const bins = page.locator('[data-bin-id]');
  await expect(bins).toHaveCount(2);
  const wrong = dimension === 'color' ? '[data-bin-id="blue"]' : '[data-bin-id="star"]';
  await page.locator(wrong).click();
  await expect(item).toHaveAttribute('data-bounce', 'true');
  await expect(item).toBeVisible();
});

test('D3 中途退出记录 exit 且不增加近期成绩', async ({ page }) => {
  await page.goto('/child/play/d3?limit=30');
  await page.getByRole('button', { name: '开始当裁判' }).click();
  await page.getByRole('link', { name: '中途退出' }).click();
  await expect(page).toHaveURL(/\/child\/play\/games\/?$/);
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_d3') ?? '{}'));
  expect(record.events.some((event: { type: string }) => event.type === 'exit')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(0);
});

test('D3 在 320px 下格子与图形按钮不小于 48px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/child/play/d3?limit=30');
  await page.getByRole('button', { name: '开始当裁判' }).click();
  const item = page.locator('[data-item-id]').first();
  await expect(item).toBeVisible();
  const box = await item.boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(48);
  expect(box!.height).toBeGreaterThanOrEqual(48);
  const exit = await page.getByRole('link', { name: '中途退出' }).boundingBox();
  expect(exit!.height).toBeGreaterThanOrEqual(48);
});
