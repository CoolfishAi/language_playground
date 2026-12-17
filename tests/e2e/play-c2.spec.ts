import { expect, test, type Page } from '@playwright/test';

const stageOf = (page: Page) => page.getByRole('group', { name: /片荷叶顺序记忆/ });
const resultOf = (page: Page) => page.getByRole('region', { name: '荷叶序列完成结果' });
const recordOf = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tt_c2') ?? '{}'));

test('清单中的 C2 卡片可进入荷叶序列', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '荷叶序列·青蛙跳' }) });
  await expect(card.getByRole('link')).toHaveAttribute('href', /^\/child\/play\/c2\/?$/);
  await card.getByRole('link').click();
  await expect(page.getByRole('heading', { name: '荷叶序列·青蛙跳' })).toBeVisible();
});

test('C2 亮—灭—输入三态依次出现，正序答案等于呈现顺序', async ({ page }) => {
  await page.goto('/child/play/c2?level=0&limit=10&interval=120&span=4&pads=9');
  await page.getByRole('button', { name: '开始跳荷叶' }).click();
  const stage = stageOf(page);
  await expect(stage).toHaveAttribute('data-phase', 'show');
  await expect(stage).toHaveAttribute('data-direction', 'forward');
  await expect(stage).toHaveAttribute('data-phase', 'input', { timeout: 5000 });
  const sequence = (await stage.getAttribute('data-sequence') ?? '').split(',').filter(Boolean);
  const solution = (await stage.getAttribute('data-solution') ?? '').split(',').filter(Boolean);
  expect(sequence).toHaveLength(4);
  expect(solution).toEqual(sequence);
  await expect(stage.locator('[data-lit="true"]')).toHaveCount(0);
});

test('C2 按正序点回可升关并累计广度', async ({ page }) => {
  await page.goto('/child/play/c2?level=0&limit=12&interval=120&span=3&pads=9');
  await page.getByRole('button', { name: '开始跳荷叶' }).click();
  const stage = stageOf(page);
  for (let layer = 0; layer < 2; layer++) {
    await expect(stage).toHaveAttribute('data-phase', 'input', { timeout: 5000 });
    const solution = (await stage.getAttribute('data-solution') ?? '').split(',').filter(Boolean);
    for (const id of solution) await stage.locator(`[data-pad-id="${id}"]`).click();
    await expect.poll(async () => Number(await stage.getAttribute('data-passed'))).toBeGreaterThanOrEqual(layer + 1);
  }
  await expect.poll(async () => Number(await stage.getAttribute('data-breadth'))).toBe(3);
  await expect.poll(async () => Number(await stage.getAttribute('data-level'))).toBeGreaterThan(1);
});

test('C2 点错顺序立即回退一关并清零连对', async ({ page }) => {
  await page.goto('/child/play/c2?level=2&limit=12&interval=120&span=3&pads=9');
  await page.getByRole('button', { name: '开始跳荷叶' }).click();
  const stage = stageOf(page);
  await expect(stage).toHaveAttribute('data-level', '3');
  await expect(stage).toHaveAttribute('data-phase', 'input', { timeout: 5000 });
  const solution = (await stage.getAttribute('data-solution') ?? '').split(',').filter(Boolean);
  const wrong = (await stage.locator('button').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-pad-id'))))
    .find(id => id && !solution.includes(id));
  expect(wrong).toBeTruthy();
  await stage.locator(`[data-pad-id="${wrong}"]`).click();
  await expect.poll(async () => Number(await stage.getAttribute('data-level'))).toBeLessThan(3);
  await expect.poll(async () => Number(await stage.getAttribute('data-streak'))).toBe(0);
});

test('C2 自动答完到时结束并写入 tt_c2 汇总', async ({ page }) => {
  await page.goto('/child/play/c2?limit=5&interval=120&span=3&pads=9&autosolve=1');
  await page.getByRole('button', { name: '开始跳荷叶' }).click();
  await expect(page.getByRole('heading', { name: '跳得真棒！' })).toBeVisible({ timeout: 12000 });

  const result = resultOf(page);
  await expect(result).toHaveAttribute('data-accuracy', '1');
  await expect(result).toHaveAttribute('data-breadth', '3');
  expect(Number(await result.getAttribute('data-attempts'))).toBeGreaterThanOrEqual(2);

  const telemetry = await page.evaluate(() => window.__telemetry);
  expect(telemetry?.gameId).toBe('C2');
  expect(telemetry?.version).toBe(1);
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'start')).toBe(true);
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
  const record = await recordOf(page);
  expect(record.recentAccuracy).toEqual([1]);
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
});

test('C2 连续点错会一路回退到最低档', async ({ page }) => {
  await page.goto('/child/play/c2?level=6&limit=12&interval=120&span=3&pads=9&wrongfirst=1');
  await page.getByRole('button', { name: '开始跳荷叶' }).click();
  await expect.poll(
    async () => Number(await stageOf(page).getAttribute('data-level')),
    { timeout: 12000 },
  ).toBe(1);
  await expect(page.getByRole('heading', { name: '跳得真棒！' })).toBeVisible({ timeout: 15000 });
  const result = resultOf(page);
  await expect(result).toHaveAttribute('data-accuracy', '0');
  expect(Number(await result.getAttribute('data-breadth'))).toBe(0);
});

test('C2 最近三局全对会升档并给出庆祝反馈', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('tt_c2', JSON.stringify({
      gameId: 'C2', version: 1, recentAccuracy: [1, 1, 1], events: [],
    }));
  });
  await page.goto('/child/play/c2?limit=2');
  await expect(page.getByText('升级啦！这次更有挑战性')).toBeVisible();
  const telemetry = await page.evaluate(() => window.__telemetry);
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'level_up')).toBe(true);
});

test('C2 中途退出记录 exit 且不增加近期成绩', async ({ page }) => {
  await page.goto('/child/play/c2?limit=10&interval=120');
  await page.getByRole('button', { name: '开始跳荷叶' }).click();
  await page.getByRole('link', { name: '中途退出' }).click();
  await expect(page).toHaveURL(/\/child\/play\/games\/?$/);
  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'exit')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(0);
});

test('C2 限时到点自动结束本局', async ({ page }) => {
  await page.goto('/child/play/c2?limit=1&interval=120');
  await page.getByRole('button', { name: '开始跳荷叶' }).click();
  await expect(page.getByRole('heading', { name: '跳得真棒！' })).toBeVisible({ timeout: 8000 });
  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
});

test('C2 在 320px 下荷叶热区不小于 48px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/child/play/c2?limit=10&interval=120&pads=9&span=3');
  await page.getByRole('button', { name: '开始跳荷叶' }).click();
  const pad = stageOf(page).locator('button').first();
  const box = await pad.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width).toBeGreaterThanOrEqual(48);
  expect(box!.height).toBeGreaterThanOrEqual(48);
});
