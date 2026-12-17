import { expect, test } from '@playwright/test';

test('清单中的 A4 卡片可进入数字划消', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '数字划消·找 8' }) });
  await expect(card.getByRole('link', { name: '开始玩 →' })).toHaveAttribute('href', /^\/child\/play\/a4\/?$/);
  await card.getByRole('link', { name: '开始玩 →' }).click();
  await expect(page.getByRole('heading', { name: '数字划消 · 找 8' })).toBeVisible();
});

test('A4 划中全部目标后交卷给出成绩并写入本地汇总', async ({ page }) => {
  await page.goto('/child/play/a4?size=6&limit=0');
  await page.getByRole('button', { name: '开始找数字' }).click();
  const grid = page.getByRole('group', { name: '6 乘 6 数字方阵' });
  await expect(grid.getByRole('button')).toHaveCount(36);
  const targets = grid.getByRole('button', { name: /^数字 8/ });
  const targetCount = await targets.count();
  expect(targetCount).toBeGreaterThan(0);
  for (let index = 0; index < targetCount; index++) {
    await targets.nth(index).click();
  }
  await page.getByRole('button', { name: '交卷看结果' }).click();
  await expect(page.getByRole('heading', { name: '交卷啦！' })).toBeVisible();
  await expect(page.getByText('漏划', { exact: true })).toBeVisible();
  await expect(page.getByText('误划', { exact: true })).toBeVisible();
  const live = await page.evaluate(() => window.__telemetry);
  expect(live?.gameId).toBe('A4');
  expect(live?.events.some((event: { type: string }) => event.type === 'start')).toBe(true);
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_a4') ?? '{}'));
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(1);
});

test('A4 漏划与误划分别标注出来', async ({ page }) => {
  await page.goto('/child/play/a4?size=6&limit=0');
  await page.getByRole('button', { name: '开始找数字' }).click();
  const grid = page.getByRole('group', { name: '6 乘 6 数字方阵' });
  const distractor = grid.getByRole('button', { name: /^数字 (6|9|0|3)$/ }).first();
  await distractor.click();
  await page.getByRole('button', { name: '交卷看结果' }).click();
  await expect(page.getByText(/红色虚线是被漏掉的目标/)).toBeVisible();
  await expect(page.locator('[data-false="true"]').first()).toBeVisible();
  expect(await page.locator('[data-missed="true"]').count()).toBeGreaterThan(0);
});

test('A4 中途退出记录 exit 事件且不增加近期成绩', async ({ page }) => {
  await page.goto('/child/play/a4?size=6&limit=0');
  await page.getByRole('button', { name: '开始找数字' }).click();
  await page.getByRole('link', { name: '中途退出' }).click();
  await expect(page).toHaveURL(/\/child\/play\/games\/?$/);
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_a4') ?? '{}'));
  expect(record.events.some((event: { type: string }) => event.type === 'exit')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(0);
});

test('A4 限时到点后自动交卷', async ({ page }) => {
  await page.goto('/child/play/a4?size=6&limit=1');
  await page.getByRole('button', { name: '开始找数字' }).click();
  await expect(page.getByRole('heading', { name: '交卷啦！' })).toBeVisible({ timeout: 5000 });
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_a4') ?? '{}'));
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
});
