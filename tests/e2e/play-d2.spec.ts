import { expect, test } from '@playwright/test';

test('清单中的 D2 卡片可进入反转 Stroop', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '反转 Stroop·读字' }) });
  await expect(card.getByRole('link')).toHaveAttribute('href', /^\/child\/play\/d2\/?$/);
  await card.getByRole('link').click();
  await expect(page.getByRole('heading', { name: '反转 Stroop·读字' })).toBeVisible();
});

test('D2 自动答对到点结束并写入 tt_d2 汇总', async ({ page }) => {
  await page.goto('/child/play/d2?limit=6&autosolve=1&switch=20');
  await page.getByRole('button', { name: '开始换规则' }).click();
  const result = page.getByRole('region', { name: '反转 Stroop 完成结果' });
  await expect(result).toBeVisible({ timeout: 12000 });
  await expect(result).toHaveAttribute('data-accuracy', '1');
  await expect(result).toHaveAttribute('data-misses', '0');
  const telemetry = await page.evaluate(() => window.__telemetry);
  expect(telemetry?.gameId).toBe('D2');
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_d2') ?? '{}'));
  expect(record.recentAccuracy).toEqual([1]);
});

test('D2 按秒切换规则并高亮横幅', async ({ page }) => {
  test.setTimeout(30_000);
  await page.goto('/child/play/d2?limit=30&switch=3&autosolve=1');
  await page.getByRole('button', { name: '开始换规则' }).click();
  await expect(page.locator('p[data-rule="ink"]')).toBeVisible();
  await expect(page.locator('p[data-rule="meaning"]')).toBeVisible({ timeout: 9000 });
  const switching = page.locator('p[data-switching="true"]');
  await expect(switching).toBeVisible({ timeout: 3000 });
  await expect(page.getByRole('heading', { name: /看字义/ })).toBeVisible();
});

test('D2 第一题用 wrongfirst 预设答错并计入错误', async ({ page }) => {
  await page.goto('/child/play/d2?limit=6&wrongfirst=1&autosolve=1&switch=20');
  await page.getByRole('button', { name: '开始换规则' }).click();
  const result = page.getByRole('region', { name: '反转 Stroop 完成结果' });
  await expect(result).toBeVisible({ timeout: 12000 });
  const misses = Number(await result.getAttribute('data-misses'));
  expect(misses).toBeGreaterThanOrEqual(1);
});

test('D2 中途退出记录 exit 且不增加近期成绩', async ({ page }) => {
  await page.goto('/child/play/d2?limit=20&switch=20');
  await page.getByRole('button', { name: '开始换规则' }).click();
  await page.getByRole('link', { name: '中途退出' }).click();
  await expect(page).toHaveURL(/\/child\/play\/games\/?$/);
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_d2') ?? '{}'));
  expect(record.events.some((event: { type: string }) => event.type === 'exit')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(0);
});
