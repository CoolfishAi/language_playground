import { expect, test } from '@playwright/test';

test('清单中的 A3 卡片可进入残影舒尔特', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '残影舒尔特' }) });
  await expect(card.getByRole('link', { name: '开始玩 →' })).toHaveAttribute('href', /^\/child\/play\/a3\/?$/);
  await card.getByRole('link', { name: '开始玩 →' }).click();
  await expect(page.getByRole('heading', { name: '残影舒尔特' })).toBeVisible();
});

test('A3 按 1 到 N 点完后给出成绩并写入本地汇总', async ({ page }) => {
  await page.goto('/child/play/a3?size=4&limit=0&fade=200');
  await page.getByRole('button', { name: '开始闯关' }).click();
  const board = page.getByRole('group', { name: '残影数字格子' });
  await expect(board.getByRole('button')).toHaveCount(16);
  for (let value = 1; value <= 16; value++) {
    await board.getByRole('button', { name: new RegExp(`^数字 ${value}，`) }).click();
  }
  await expect(page.getByRole('heading', { name: '本局结束！' })).toBeVisible();
  const live = await page.evaluate(() => window.__telemetry);
  expect(live?.gameId).toBe('A3');
  expect(live?.events.some((event: { type: string }) => event.type === 'start')).toBe(true);
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_a3') ?? '{}'));
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(1);
});

test('A3 重复点击已点位置计错误但不结束本局', async ({ page }) => {
  await page.goto('/child/play/a3?size=4&limit=0&fade=200');
  await page.getByRole('button', { name: '开始闯关' }).click();
  const board = page.getByRole('group', { name: '残影数字格子' });
  await board.getByRole('button', { name: /^数字 1，/ }).click();
  await page.waitForTimeout(260);
  await board.getByRole('button', { name: /^数字 1，/ }).click();
  await expect(page.getByRole('status')).toContainText('点过');
  await expect(page.getByText(/错误 1 次/)).toBeVisible();
  await expect(page.getByRole('group', { name: '残影数字格子' })).toBeVisible();
  const live = await page.evaluate(() => window.__telemetry);
  expect(live?.events.some((event: { type: string }) => event.type === 'end')).toBe(false);
});

test('A3 低龄 gray=1 模式数字变灰保留且带已点标记', async ({ page }) => {
  await page.goto('/child/play/a3?size=4&gray=1&limit=0');
  await page.getByRole('button', { name: '开始闯关' }).click();
  const board = page.getByRole('group', { name: '残影数字格子' });
  const first = board.getByRole('button', { name: /^数字 1，/ });
  await first.click();
  await expect(first).toHaveAttribute('data-gray', 'true');
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await expect(first.getByText('✓')).toBeVisible();
  await expect(board.getByRole('button', { name: /已点过/ })).toHaveCount(1);
  await first.click();
  await expect(page.getByText(/错误 1 次/)).toBeVisible();
});

test('A3 预置三局高正确率后升档并播报', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('tt_a3', JSON.stringify({
      gameId: 'A3', version: 1, recentAccuracy: [0.95, 0.96, 0.97], events: [],
    }));
  });
  await page.goto('/child/play/a3?size=4');
  await expect(page.getByText(/格子更大/)).toBeVisible();
  const live = await page.evaluate(() => window.__telemetry);
  const up = live?.events.find((event: { type: string }) => event.type === 'level_up') as { size?: number } | undefined;
  expect(up?.size).toBe(5);
});

test('A3 中途退出记录 exit 事件且不增加近期成绩', async ({ page }) => {
  await page.goto('/child/play/a3?size=4&limit=0');
  await page.getByRole('button', { name: '开始闯关' }).click();
  await page.getByRole('link', { name: '中途退出' }).click();
  await expect(page).toHaveURL(/\/child\/play\/?$/);
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_a3') ?? '{}'));
  expect(record.events.some((event: { type: string }) => event.type === 'exit')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(0);
});

test('A3 限时到点后自动结束本局', async ({ page }) => {
  await page.goto('/child/play/a3?size=4&limit=1');
  await page.getByRole('button', { name: '开始闯关' }).click();
  await expect(page.getByRole('heading', { name: '本局结束！' })).toBeVisible({ timeout: 5000 });
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_a3') ?? '{}'));
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
});
