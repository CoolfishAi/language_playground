import { expect, test, type Page } from '@playwright/test';

const gridOf = (page: Page) => page.getByRole('group', { name: /6 乘 6 数字方阵/ });
const resultOf = (page: Page) => page.getByRole('region', { name: '嘈杂教室找目标完成结果' });
const recordOf = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tt_b4') ?? '{}'));

test('清单中的 B4 卡片可进入嘈杂教室', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '嘈杂教室·找目标' }) });
  await expect(card.getByRole('link')).toHaveAttribute('href', /^\/child\/play\/b4\/?$/);
  await card.getByRole('link').click();
  await expect(page.getByRole('heading', { name: '嘈杂教室·找目标' })).toBeVisible();
});

test('B4 全部找对后交卷写入 tt_b4 汇总', async ({ page }) => {
  await page.goto('/child/play/b4?size=6&limit=0&distractors=2&similarity=low');
  await page.getByRole('button', { name: '开始找目标' }).click();
  const grid = gridOf(page);
  await expect(grid).toHaveAttribute('data-target-count', '9');
  const targets = grid.getByRole('button', { name: /^数字 8/ });
  const count = await targets.count();
  expect(count).toBe(9);
  for (let index = 0; index < count; index++) await targets.nth(index).click();
  await page.getByRole('button', { name: '交卷看结果' }).click();

  await expect(page.getByRole('heading', { name: '交卷啦！' })).toBeVisible();
  const result = resultOf(page);
  await expect(result).toHaveAttribute('data-accuracy', '1');
  await expect(result).toHaveAttribute('data-omissions', '0');
  await expect(result).toHaveAttribute('data-false-alarms', '0');
  await expect(result).toHaveAttribute('data-level', '1');

  const telemetry = await page.evaluate(() => window.__telemetry);
  expect(telemetry?.gameId).toBe('B4');
  expect(telemetry?.version).toBe(1);
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'start')).toBe(true);
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
  const record = await recordOf(page);
  expect(record.recentAccuracy).toEqual([1]);
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
});

test('B4 漏划与误划分别计数并拉低正确率', async ({ page }) => {
  await page.goto('/child/play/b4?size=6&limit=0&distractors=2&similarity=low');
  await page.getByRole('button', { name: '开始找目标' }).click();
  const grid = gridOf(page);
  const cells = grid.locator('button');
  const labels = await cells.evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label') ?? ''));
  const targetIndex = labels.findIndex(label => label === '数字 8');
  const wrongIndex = labels.findIndex(label => label.startsWith('数字 ') && label !== '数字 8');
  expect(targetIndex).toBeGreaterThanOrEqual(0);
  expect(wrongIndex).toBeGreaterThanOrEqual(0);
  await cells.nth(targetIndex).click();
  await cells.nth(wrongIndex).click();
  await page.getByRole('button', { name: '交卷看结果' }).click();

  const result = resultOf(page);
  await expect(result).toHaveAttribute('data-omissions', '8');
  await expect(result).toHaveAttribute('data-false-alarms', '1');
  const accuracy = Number(await result.getAttribute('data-accuracy'));
  expect(accuracy).toBeLessThan(1);
  expect(accuracy).toBeGreaterThan(0);
});

test('B4 漂浮干扰物数量与相似度随 URL 档位变化', async ({ page }) => {
  await page.goto('/child/play/b4?size=6&limit=0&distractors=12&similarity=high');
  await page.getByRole('button', { name: '开始找目标' }).click();
  await expect(page.locator('[data-floating="true"]')).toHaveCount(12);
  const highDigits = await page.locator('[data-floating="true"]').allTextContents();
  expect(highDigits.every(digit => ['6', '9', '0', '3'].includes(digit))).toBe(true);

  await page.goto('/child/play/b4?size=6&limit=0&distractors=2&similarity=low');
  await page.getByRole('button', { name: '开始找目标' }).click();
  await expect(page.locator('[data-floating="true"]')).toHaveCount(2);
  const lowDigits = await page.locator('[data-floating="true"]').allTextContents();
  expect(lowDigits.every(digit => ['1', '2', '4', '7'].includes(digit))).toBe(true);
});

test('B4 环境音默认关闭，开启需二次确认且可关闭', async ({ page }) => {
  await page.goto('/child/play/b4?size=6&limit=0');
  const toggle = page.getByRole('button', { name: '开启环境音' });
  await expect(toggle).toHaveAttribute('data-noise-state', 'off');

  await toggle.click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: '先不开' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: '开启环境音' })).toHaveAttribute('data-noise-state', 'off');

  await page.getByRole('button', { name: '开启环境音' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '确认开启' }).click();
  const onToggle = page.getByRole('button', { name: '关闭环境音' });
  await expect(onToggle).toHaveAttribute('data-noise-state', 'on');

  await page.getByRole('button', { name: '开始找目标' }).click();
  await expect(page.locator('[data-noise-state="on"]').first()).toBeVisible();
  await page.getByRole('button', { name: '关闭环境音' }).click();
  await expect(page.getByRole('button', { name: '开启环境音' })).toHaveAttribute('data-noise-state', 'off');
});

test('B4 最近三局全对会升档并给出庆祝反馈', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('tt_b4', JSON.stringify({
      gameId: 'B4', version: 1, recentAccuracy: [1, 1, 1], events: [],
    }));
  });
  await page.goto('/child/play/b4?size=6&limit=0');
  await expect(page.getByText('升级啦！这次更像真的教室')).toBeVisible();
  const telemetry = await page.evaluate(() => window.__telemetry);
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'level_up')).toBe(true);
});

test('B4 中途退出记录 exit 且不增加近期成绩', async ({ page }) => {
  await page.goto('/child/play/b4?size=6&limit=0');
  await page.getByRole('button', { name: '开始找目标' }).click();
  await page.getByRole('link', { name: '中途退出' }).click();
  await expect(page).toHaveURL(/\/child\/play\/games\/?$/);
  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'exit')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(0);
});

test('B4 限时到点自动结束本局', async ({ page }) => {
  await page.goto('/child/play/b4?size=6&limit=1');
  await page.getByRole('button', { name: '开始找目标' }).click();
  await expect(page.getByRole('heading', { name: '交卷啦！' })).toBeVisible({ timeout: 8000 });
  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
});

test('B4 在 320px 下格子与环境音按钮不小于 48px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/child/play/b4?size=6&limit=0');
  await page.getByRole('button', { name: '开始找目标' }).click();
  const cell = gridOf(page).locator('button').first();
  const cellBox = await cell.boundingBox();
  expect(cellBox).not.toBeNull();
  expect(cellBox!.width).toBeGreaterThanOrEqual(48);
  expect(cellBox!.height).toBeGreaterThanOrEqual(48);
  const toggleBox = await page.getByRole('button', { name: '开启环境音' }).boundingBox();
  expect(toggleBox).not.toBeNull();
  expect(toggleBox!.height).toBeGreaterThanOrEqual(48);
});
