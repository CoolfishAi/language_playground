import { expect, test, type Page } from '@playwright/test';

const fieldOf = (page: Page) => page.getByRole('group', { name: '接球场地，左右移动球拍' });
const resultOf = (page: Page) => page.getByRole('region', { name: '接住小球完成结果' });
const recordOf = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tt_b5') ?? '{}'));

interface BallSnapshot {
  x: number;
  catches: number;
}

/** Atomic read so a respawn between two getAttribute calls cannot skew the test. */
const ballSnapshotOf = (page: Page): Promise<BallSnapshot | null> => page.evaluate(() => {
  const ball = document.querySelector('[data-ball-id]');
  const field = document.querySelector('[data-ball-count]');
  if (!ball || !field) return null;
  return {
    x: Number(ball.getAttribute('data-x')),
    catches: Number(field.getAttribute('data-catches')),
  };
});

test('清单中的 B5 卡片可进入接住小球', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '接住小球·视觉追踪' }) });
  await expect(card.getByRole('link')).toHaveAttribute('href', /^\/child\/play\/b5\/?$/);
  await card.getByRole('link').click();
  await expect(page.getByRole('heading', { name: '接住小球' })).toBeVisible();
});

test('B5 自动接球到点结束并写入 tt_b5 汇总', async ({ page }) => {
  await page.goto('/child/play/b5?limit=1&base=600&speed=4&radius=30&autocatch=1');
  await page.getByRole('button', { name: '开始接球' }).click();
  await expect(page.getByRole('heading', { name: '接得真棒！' })).toBeVisible({ timeout: 10000 });

  const result = resultOf(page);
  await expect(result).toHaveAttribute('data-accuracy', '1');
  await expect(result).toHaveAttribute('data-misses', '0');
  const catches = Number(await result.getAttribute('data-catches'));
  expect(catches).toBeGreaterThan(0);

  const telemetry = await page.evaluate(() => window.__telemetry);
  expect(telemetry?.gameId).toBe('B5');
  expect(telemetry?.version).toBe(1);
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'start')).toBe(true);
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
  const record = await recordOf(page);
  expect(record.recentAccuracy).toEqual([1]);
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
});

test('B5 漏球 3 个立即结束，接球率为 0', async ({ page }) => {
  await page.goto('/child/play/b5?limit=10&base=600&speed=4&automiss=1');
  await page.getByRole('button', { name: '开始接球' }).click();
  await expect(page.getByRole('heading', { name: '接得真棒！' })).toBeVisible({ timeout: 10000 });
  const result = resultOf(page);
  await expect(result).toHaveAttribute('data-misses', '3');
  await expect(result).toHaveAttribute('data-accuracy', '0');
  await expect(result).toHaveAttribute('data-catches', '0');
});

test('B5 手指横向移动球拍可以接住小球', async ({ page }) => {
  await page.goto('/child/play/b5?limit=6&base=300&speed=1&radius=40&maxmiss=20');
  await page.getByRole('button', { name: '开始接球' }).click();
  const field = fieldOf(page);
  const box = await field.boundingBox();
  expect(box).not.toBeNull();
  let caught = 0;
  for (let index = 0; index < 40; index++) {
    const snap = await ballSnapshotOf(page);
    if (!snap) break;
    caught = snap.catches;
    if (caught > 0) break;
    await page.mouse.move(box!.x + snap.x, box!.y + 360);
    await page.waitForTimeout(60);
  }
  expect(caught).toBeGreaterThan(0);
});

test('B5 每接 5 球加速缩径，高难度同时出现两球', async ({ page }) => {
  await page.goto('/child/play/b5?limit=4&base=600&speed=2&radius=30&autocatch=1&boost=5&step=0.2&shrink=0.1');
  await page.getByRole('button', { name: '开始接球' }).click();
  const field = fieldOf(page);
  await expect.poll(async () => Number(await field.getAttribute('data-speed'))).toBeGreaterThan(1200);
  await expect.poll(async () => Number(await field.getAttribute('data-radius'))).toBeLessThan(30);

  await page.goto('/child/play/b5?limit=2&balls=2&autocatch=1');
  await page.getByRole('button', { name: '开始接球' }).click();
  await expect(fieldOf(page).locator('[data-ball-id]')).toHaveCount(2);
});

test('B5 最近三局全对会升档并给出庆祝反馈', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('tt_b5', JSON.stringify({
      gameId: 'B5', version: 1, recentAccuracy: [1, 1, 1], events: [],
    }));
  });
  await page.goto('/child/play/b5?limit=2');
  await expect(page.getByText('升级啦！这次更有挑战性')).toBeVisible();
  const telemetry = await page.evaluate(() => window.__telemetry);
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'level_up')).toBe(true);
});

test('B5 中途退出记录 exit 且不增加近期成绩', async ({ page }) => {
  await page.goto('/child/play/b5?limit=10');
  await page.getByRole('button', { name: '开始接球' }).click();
  await page.getByRole('link', { name: '中途退出' }).click();
  await expect(page).toHaveURL(/\/child\/play\/games\/?$/);
  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'exit')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(0);
});

test('B5 限时到点自动结束本局', async ({ page }) => {
  await page.goto('/child/play/b5?limit=1&autocatch=1');
  await page.getByRole('button', { name: '开始接球' }).click();
  await expect(page.getByRole('heading', { name: '接得真棒！' })).toBeVisible({ timeout: 8000 });
  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
});

test('B5 在 320px 下小球与主按钮不小于 48px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/child/play/b5?limit=10&radius=30&maxmiss=20');
  await page.getByRole('button', { name: '开始接球' }).click();
  const ball = fieldOf(page).locator('[data-ball-id]').first();
  await expect(ball).toBeVisible();
  const ballBox = await ball.boundingBox();
  expect(ballBox).not.toBeNull();
  expect(ballBox!.width).toBeGreaterThanOrEqual(48);
  expect(ballBox!.height).toBeGreaterThanOrEqual(48);
  const buttonBox = await page.getByRole('link', { name: '中途退出' }).boundingBox();
  expect(buttonBox).not.toBeNull();
  expect(buttonBox!.height).toBeGreaterThanOrEqual(48);
});
