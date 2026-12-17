import { expect, test, type Page } from '@playwright/test';

const stageOf = (page: Page) => page.getByRole('group', { name: /闪烁数字格子/ });
const resultOf = (page: Page) => page.getByRole('region', { name: '闪烁舒尔特完成结果' });
const recordOf = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tt_c4') ?? '{}'));

test('清单中的 C4 卡片可进入闪烁舒尔特', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '闪烁舒尔特·捕光' }) });
  await expect(card.getByRole('link')).toHaveAttribute('href', /^\/child\/play\/c4\/?$/);
  await card.getByRole('link').click();
  await expect(page.getByRole('heading', { name: '闪烁舒尔特·捕光' })).toBeVisible();
});

test('C4 先整片闪现，再全部藏起数字等待按序点回', async ({ page }) => {
  await page.goto('/child/play/c4?level=0&limit=20&flash=400&size=3');
  await page.getByRole('button', { name: '开始捕光' }).click();
  const stage = stageOf(page);
  await expect(stage).toHaveAttribute('data-phase', 'flash');
  await expect(stage).toHaveAttribute('data-size', '3');
  await expect(stage).toHaveAttribute('data-flash', '400');
  const cells = stage.locator('button');
  await expect(cells).toHaveCount(9);
  for (let value = 1; value <= 9; value++) {
    await expect(stage.locator(`[data-value="${value}"]`)).toHaveCount(1);
  }
  await expect(stage).toHaveAttribute('data-phase', 'input', { timeout: 3000 });
  await expect(cells.first()).toBeEnabled();
  await expect(cells.first()).toHaveText('·');
  await expect(stage).toHaveAttribute('data-next', '1');
});

test('C4 按 1→N 点回可完成一轮并继续下一轮', async ({ page }) => {
  await page.goto('/child/play/c4?level=0&limit=20&flash=200&size=3');
  await page.getByRole('button', { name: '开始捕光' }).click();
  const stage = stageOf(page);
  await expect(stage).toHaveAttribute('data-phase', 'input', { timeout: 3000 });
  for (let value = 1; value <= 9; value++) {
    await stage.locator(`[data-value="${value}"]`).click();
  }
  await expect.poll(async () => Number(await stage.getAttribute('data-completed'))).toBeGreaterThanOrEqual(1);
  await expect.poll(async () => Number(await stage.getAttribute('data-errors'))).toBe(0);
  await expect(stage).toHaveAttribute('data-phase', 'flash', { timeout: 3000 });
});

test('C4 点错只计数，已经找到的数字不会被清掉', async ({ page }) => {
  await page.goto('/child/play/c4?level=0&limit=20&flash=200&size=3&wrongfirst=1');
  await page.getByRole('button', { name: '开始捕光' }).click();
  const stage = stageOf(page);
  await expect(stage).toHaveAttribute('data-phase', 'input', { timeout: 3000 });
  await expect.poll(async () => Number(await stage.getAttribute('data-errors'))).toBe(1);
  await expect(stage).toHaveAttribute('data-found', '');
  await stage.locator('[data-value="1"]').click();
  await expect(stage).toHaveAttribute('data-found', '1');
  await expect(stage).toHaveAttribute('data-next', '2');
  await stage.locator('[data-value="3"]').click();
  await expect.poll(async () => Number(await stage.getAttribute('data-errors'))).toBe(2);
  await expect(stage).toHaveAttribute('data-found', '1');
});

test('C4 自动点完到时结束并写入 tt_c4', async ({ page }) => {
  await page.goto('/child/play/c4?level=0&limit=3&flash=150&size=3&autosolve=1');
  await page.getByRole('button', { name: '开始捕光' }).click();
  await expect(page.getByRole('heading', { name: '眼睛真亮！' })).toBeVisible({ timeout: 12000 });
  const result = resultOf(page);
  await expect(result).toHaveAttribute('data-accuracy', '1');
  await expect.poll(async () => Number(await result.getAttribute('data-completed'))).toBeGreaterThanOrEqual(1);
  const telemetry = await page.evaluate(() => window.__telemetry);
  expect(telemetry?.gameId).toBe('C4');
  expect(telemetry?.version).toBe(1);
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'start')).toBe(true);
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
  const record = await recordOf(page);
  expect(record.recentAccuracy).toEqual([1]);
});

test('C4 最近三局全对会升档并给出庆祝反馈', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('tt_c4', JSON.stringify({
      gameId: 'C4', version: 1, recentAccuracy: [1, 1, 1], events: [],
    }));
  });
  await page.goto('/child/play/c4?limit=2');
  await expect(page.getByText('升级啦！这次闪得更快、格子更多')).toBeVisible();
  const telemetry = await page.evaluate(() => window.__telemetry);
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'level_up')).toBe(true);
});

test('C4 中途退出记录 exit 且不增加近期成绩', async ({ page }) => {
  await page.goto('/child/play/c4?limit=10&flash=400');
  await page.getByRole('button', { name: '开始捕光' }).click();
  await page.getByRole('link', { name: '中途退出' }).click();
  await expect(page).toHaveURL(/\/child\/play\/games\/?$/);
  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'exit')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(0);
});

test('C4 限时到点自动结束本局', async ({ page }) => {
  await page.goto('/child/play/c4?limit=1&flash=400');
  await page.getByRole('button', { name: '开始捕光' }).click();
  await expect(page.getByRole('heading', { name: '眼睛真亮！' })).toBeVisible({ timeout: 8000 });
  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
});

test('C4 在 320px 下 6×6 格子仍保持 48px 触摸目标', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/child/play/c4?level=5&size=6&flash=150&limit=20');
  await page.getByRole('button', { name: '开始捕光' }).click();
  await expect(stageOf(page)).toHaveAttribute('data-phase', 'input', { timeout: 3000 });
  const boxes = await stageOf(page).locator('button').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect()));
  expect(boxes).toHaveLength(36);
  for (const box of boxes) {
    expect(box.width).toBeGreaterThanOrEqual(48);
    expect(box.height).toBeGreaterThanOrEqual(48);
  }
});
