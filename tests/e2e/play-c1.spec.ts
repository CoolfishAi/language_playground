import { expect, test, type Page } from '@playwright/test';

const stageOf = (page: Page) => page.getByRole('group', { name: /记忆格子/ });
const resultOf = (page: Page) => page.getByRole('region', { name: '记忆矩阵完成结果' });
const recordOf = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tt_c1') ?? '{}'));

test('清单中的 C1 卡片可进入记忆矩阵', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '格子亮了·记忆矩阵' }) });
  await expect(card.getByRole('link')).toHaveAttribute('href', /^\/child\/play\/c1\/?$/);
  await card.getByRole('link').click();
  await expect(page.getByRole('heading', { name: '格子亮了·记忆矩阵' })).toBeVisible();
});

test('C1 亮—灭—输入三态依次出现，亮格数量等于 span', async ({ page }) => {
  await page.goto('/child/play/c1?level=0&limit=10&percell=100&span=4&size=3');
  await page.getByRole('button', { name: '开始记格子' }).click();
  const stage = stageOf(page);
  await expect(stage).toHaveAttribute('data-phase', 'show');
  await expect(stage.locator('[data-lit="true"]')).toHaveCount(4);
  await expect(stage).toHaveAttribute('data-phase', 'input', { timeout: 5000 });
  await expect(stage.locator('[data-lit="true"]')).toHaveCount(0);
  const solution = (await stage.getAttribute('data-solution') ?? '').split(',').filter(Boolean);
  expect(solution).toHaveLength(4);
});

test('C1 按亮格点回可升层并累计广度', async ({ page }) => {
  await page.goto('/child/play/c1?level=0&limit=10&percell=100&span=3&size=3');
  await page.getByRole('button', { name: '开始记格子' }).click();
  const stage = stageOf(page);
  for (let layer = 0; layer < 2; layer++) {
    await expect(stage).toHaveAttribute('data-phase', 'input', { timeout: 5000 });
    const solution = (await stage.getAttribute('data-solution') ?? '').split(',').filter(Boolean);
    for (const id of solution) await stage.locator(`[data-cell-id="${id}"]`).click();
    await expect.poll(async () => Number(await stage.getAttribute('data-passed'))).toBeGreaterThanOrEqual(layer + 1);
  }
  await expect.poll(async () => Number(await stage.getAttribute('data-breadth'))).toBe(3);
  await expect.poll(async () => Number(await stage.getAttribute('data-level'))).toBeGreaterThan(1);
});

test('C1 点错格子立即回退一层并清零连对', async ({ page }) => {
  await page.goto('/child/play/c1?level=2&limit=10&percell=100&span=3&size=3');
  await page.getByRole('button', { name: '开始记格子' }).click();
  const stage = stageOf(page);
  await expect(stage).toHaveAttribute('data-level', '3');
  await expect(stage).toHaveAttribute('data-phase', 'input', { timeout: 5000 });
  const solution = (await stage.getAttribute('data-solution') ?? '').split(',').filter(Boolean);
  const cells = await stage.locator('button').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-cell-id')));
  const wrong = cells.find(id => id && !solution.includes(id));
  expect(wrong).toBeTruthy();
  await stage.locator(`[data-cell-id="${wrong}"]`).click();
  await expect.poll(async () => Number(await stage.getAttribute('data-level'))).toBeLessThan(3);
  await expect.poll(async () => Number(await stage.getAttribute('data-streak'))).toBe(0);
});

test('C1 自动答完到时结束并写入 tt_c1 汇总', async ({ page }) => {
  await page.goto('/child/play/c1?limit=5&percell=50&span=3&size=3&autosolve=1');
  await page.getByRole('button', { name: '开始记格子' }).click();
  await expect(page.getByRole('heading', { name: '记得真牢！' })).toBeVisible({ timeout: 12000 });

  const result = resultOf(page);
  await expect(result).toHaveAttribute('data-accuracy', '1');
  await expect(result).toHaveAttribute('data-breadth', '3');
  const attempts = Number(await result.getAttribute('data-attempts'));
  expect(attempts).toBeGreaterThanOrEqual(2);

  const telemetry = await page.evaluate(() => window.__telemetry);
  expect(telemetry?.gameId).toBe('C1');
  expect(telemetry?.version).toBe(1);
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'start')).toBe(true);
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
  const record = await recordOf(page);
  expect(record.recentAccuracy).toEqual([1]);
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
});

test('C1 连续点错会一路回退到最低档', async ({ page }) => {
  await page.goto('/child/play/c1?level=5&limit=12&percell=50&span=3&size=3&wrongfirst=1');
  await page.getByRole('button', { name: '开始记格子' }).click();
  await expect.poll(
    async () => Number(await stageOf(page).getAttribute('data-level')),
    { timeout: 12000 },
  ).toBe(1);
  await expect(page.getByRole('heading', { name: '记得真牢！' })).toBeVisible({ timeout: 15000 });
  const result = resultOf(page);
  await expect(result).toHaveAttribute('data-accuracy', '0');
  expect(Number(await result.getAttribute('data-breadth'))).toBe(0);
});

test('C1 最近三局全对会升档并给出庆祝反馈', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('tt_c1', JSON.stringify({
      gameId: 'C1', version: 1, recentAccuracy: [1, 1, 1], events: [],
    }));
  });
  await page.goto('/child/play/c1?limit=2');
  await expect(page.getByText('升级啦！这次更有挑战性')).toBeVisible();
  const telemetry = await page.evaluate(() => window.__telemetry);
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'level_up')).toBe(true);
});

test('C1 中途退出记录 exit 且不增加近期成绩', async ({ page }) => {
  await page.goto('/child/play/c1?limit=10&percell=100');
  await page.getByRole('button', { name: '开始记格子' }).click();
  await page.getByRole('link', { name: '中途退出' }).click();
  await expect(page).toHaveURL(/\/child\/play\/games\/?$/);
  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'exit')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(0);
});

test('C1 限时到点自动结束本局', async ({ page }) => {
  await page.goto('/child/play/c1?limit=1&percell=100');
  await page.getByRole('button', { name: '开始记格子' }).click();
  await expect(page.getByRole('heading', { name: '记得真牢！' })).toBeVisible({ timeout: 8000 });
  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
});

test('C1 在 320px 下格子不小于 48px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/child/play/c1?limit=10&percell=100&size=3&span=3');
  await page.getByRole('button', { name: '开始记格子' }).click();
  const cell = stageOf(page).locator('button').first();
  const box = await cell.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width).toBeGreaterThanOrEqual(48);
  expect(box!.height).toBeGreaterThanOrEqual(48);
});
