import { expect, test, type Page } from '@playwright/test';

const stageOf = (page: Page) => page.getByRole('group', { name: /片荷叶顺序记忆/ });
const resultOf = (page: Page) => page.getByRole('region', { name: '倒着跳完成结果' });
const recordOf = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tt_c3') ?? '{}'));

test('清单中的 C3 卡片可进入倒着跳', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '倒着跳·逆序复现' }) });
  await expect(card.getByRole('link')).toHaveAttribute('href', /^\/child\/play\/c3\/?$/);
  await card.getByRole('link').click();
  await expect(page.getByRole('heading', { name: '倒着跳·逆序复现' })).toBeVisible();
});

test('C3 答案为呈现顺序的反转且常驻倒着跳图标', async ({ page }) => {
  await page.goto('/child/play/c3?level=0&limit=10&interval=120&span=4&pads=9');
  await page.getByRole('button', { name: '开始倒着跳' }).click();
  const stage = stageOf(page);
  await expect(stage).toHaveAttribute('data-direction', 'reverse');
  await expect(page.locator('[data-hint="reverse"]')).toBeVisible();
  await expect(stage).toHaveAttribute('data-phase', 'input', { timeout: 5000 });
  const sequence = (await stage.getAttribute('data-sequence') ?? '').split(',').filter(Boolean);
  const solution = (await stage.getAttribute('data-solution') ?? '').split(',').filter(Boolean);
  expect(sequence).toHaveLength(4);
  expect(solution).toEqual([...sequence].reverse());
});

test('C3 按逆序点回可升关并累计广度', async ({ page }) => {
  await page.goto('/child/play/c3?level=0&limit=12&interval=120&span=3&pads=9');
  await page.getByRole('button', { name: '开始倒着跳' }).click();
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

test('C3 按正序点（错误顺序）会回退一关', async ({ page }) => {
  await page.goto('/child/play/c3?level=2&limit=12&interval=120&span=3&pads=9');
  await page.getByRole('button', { name: '开始倒着跳' }).click();
  const stage = stageOf(page);
  await expect(stage).toHaveAttribute('data-level', '3');
  await expect(stage).toHaveAttribute('data-phase', 'input', { timeout: 5000 });
  const sequence = (await stage.getAttribute('data-sequence') ?? '').split(',').filter(Boolean);
  // 正序第一个不等于逆序答案第一个，点它应判错
  await stage.locator(`[data-pad-id="${sequence[0]}"]`).click();
  await expect.poll(async () => Number(await stage.getAttribute('data-level'))).toBeLessThan(3);
  await expect.poll(async () => Number(await stage.getAttribute('data-streak'))).toBe(0);
});

test('C3 自动答完到时结束并写入 tt_c3 汇总', async ({ page }) => {
  await page.goto('/child/play/c3?limit=5&interval=120&span=3&pads=9&autosolve=1');
  await page.getByRole('button', { name: '开始倒着跳' }).click();
  await expect(page.getByRole('heading', { name: '倒着跳得真棒！' })).toBeVisible({ timeout: 12000 });
  const result = resultOf(page);
  await expect(result).toHaveAttribute('data-accuracy', '1');
  await expect(result).toHaveAttribute('data-breadth', '3');
  const telemetry = await page.evaluate(() => window.__telemetry);
  expect(telemetry?.gameId).toBe('C3');
  expect(telemetry?.version).toBe(1);
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'start')).toBe(true);
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
  const record = await recordOf(page);
  expect(record.recentAccuracy).toEqual([1]);
});

test('C3 最近三局全对会升档并给出庆祝反馈', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('tt_c3', JSON.stringify({
      gameId: 'C3', version: 1, recentAccuracy: [1, 1, 1], events: [],
    }));
  });
  await page.goto('/child/play/c3?limit=2');
  await expect(page.getByText('升级啦！这次更有挑战性')).toBeVisible();
  const telemetry = await page.evaluate(() => window.__telemetry);
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'level_up')).toBe(true);
});

test('C3 中途退出记录 exit 且不增加近期成绩', async ({ page }) => {
  await page.goto('/child/play/c3?limit=10&interval=120');
  await page.getByRole('button', { name: '开始倒着跳' }).click();
  await page.getByRole('link', { name: '中途退出' }).click();
  await expect(page).toHaveURL(/\/child\/play\/games\/?$/);
  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'exit')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(0);
});

test('C3 限时到点自动结束本局', async ({ page }) => {
  await page.goto('/child/play/c3?limit=1&interval=120');
  await page.getByRole('button', { name: '开始倒着跳' }).click();
  await expect(page.getByRole('heading', { name: '倒着跳得真棒！' })).toBeVisible({ timeout: 8000 });
  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
});

test('C3 在 320px 下荷叶热区不小于 48px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/child/play/c3?limit=10&interval=120&pads=9&span=3');
  await page.getByRole('button', { name: '开始倒着跳' }).click();
  const pad = stageOf(page).locator('button').first();
  const box = await pad.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width).toBeGreaterThanOrEqual(48);
  expect(box!.height).toBeGreaterThanOrEqual(48);
});
