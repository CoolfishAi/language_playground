import { expect, test } from '@playwright/test';

test('清单中的 A5 卡片可进入形近字划消', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '形近字划消' }) });
  await expect(card.getByRole('link', { name: '开始玩 →' })).toHaveAttribute('href', /^\/child\/play\/a5\/?$/);
  await card.getByRole('link', { name: '开始玩 →' }).click();
  await expect(page.getByRole('heading', { name: '形近字划消' })).toBeVisible();
});

test('A5 划中所有目标字后交卷给出成绩并写入本地汇总', async ({ page }) => {
  await page.goto('/child/play/a5?rows=4&cols=5&limit=0');
  await page.getByRole('button', { name: '开始找字' }).click();
  const grid = page.getByRole('group', { name: '4 行 5 列汉字方阵' });
  await expect(grid.getByRole('button')).toHaveCount(20);
  const targets = grid.getByRole('button', { name: /^未$/ });
  const targetCount = await targets.count();
  expect(targetCount).toBeGreaterThan(0);
  for (let index = 0; index < targetCount; index++) {
    await grid.getByRole('button', { name: /^未$/ }).first().click();
  }
  await page.getByRole('button', { name: '交卷看结果' }).click();
  await expect(page.getByRole('heading', { name: '交卷啦！' })).toBeVisible();
  await expect(page.getByText('漏划', { exact: true })).toBeVisible();
  await expect(page.getByText('误划', { exact: true })).toBeVisible();
  const live = await page.evaluate(() => window.__telemetry);
  expect(live?.gameId).toBe('A5');
  expect(live?.events.some((event: { type: string }) => event.type === 'start')).toBe(true);
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_a5') ?? '{}'));
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(1);
});

test('A5 漏划与误划分别标注出来', async ({ page }) => {
  await page.goto('/child/play/a5?rows=4&cols=5&limit=0');
  await page.getByRole('button', { name: '开始找字' }).click();
  const grid = page.getByRole('group', { name: '4 行 5 列汉字方阵' });
  const distractor = grid.getByRole('button', { name: /^(末|木|体)$/ }).first();
  await distractor.click();
  await page.getByRole('button', { name: '交卷看结果' }).click();
  await expect(page.getByText(/红色虚线是被漏掉的目标字/)).toBeVisible();
  await expect(page.locator('[data-false="true"]').first()).toBeVisible();
  expect(await page.locator('[data-missed="true"]').count()).toBeGreaterThan(0);
});

test('A5 按年级切换字表', async ({ page }) => {
  await page.goto('/child/play/a5?rows=4&cols=5&grade=g56&limit=0');
  await expect(page.getByText(/五、六年级字表/)).toBeVisible();
  await expect(page.getByText(/辩/).first()).toBeVisible();
});

test('A5 中途退出记录 exit 事件且不增加近期成绩', async ({ page }) => {
  await page.goto('/child/play/a5?rows=4&cols=5&limit=0');
  await page.getByRole('button', { name: '开始找字' }).click();
  await page.getByRole('link', { name: '中途退出' }).click();
  await expect(page).toHaveURL(/\/child\/play\/games\/?$/);
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_a5') ?? '{}'));
  expect(record.events.some((event: { type: string }) => event.type === 'exit')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(0);
});

test('A5 限时到点后自动交卷', async ({ page }) => {
  await page.goto('/child/play/a5?rows=4&cols=5&limit=1');
  await page.getByRole('button', { name: '开始找字' }).click();
  await expect(page.getByRole('heading', { name: '交卷啦！' })).toBeVisible({ timeout: 5000 });
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_a5') ?? '{}'));
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
});
