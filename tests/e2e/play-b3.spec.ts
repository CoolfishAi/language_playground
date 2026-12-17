import { expect, test, type Page } from '@playwright/test';

const fieldOf = (page: Page) => page.getByRole('group', { name: '萤火虫追踪场' });
const resultOf = (page: Page) => page.getByRole('region', { name: '萤火虫追踪完成结果' });
const recordOf = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tt_b3') ?? '{}'));

interface FieldSnapshot {
  targetX: number;
  targetY: number;
  phase: string | null;
  holding: string | null;
  detached: string | null;
  detachCount: number;
  accuracy: number;
  elapsed: number;
}

/** Atomic DOM query that returns null once the field unmounts (no locator wait). */
const snapshotOf = (page: Page): Promise<FieldSnapshot | null> => page.evaluate(() => {
  const el = document.querySelector('[data-target-x]');
  if (!el) return null;
  return {
    targetX: Number(el.getAttribute('data-target-x')),
    targetY: Number(el.getAttribute('data-target-y')),
    phase: el.getAttribute('data-phase'),
    holding: el.getAttribute('data-holding'),
    detached: el.getAttribute('data-detached'),
    detachCount: Number(el.getAttribute('data-detach-count')),
    accuracy: Number(el.getAttribute('data-accuracy')),
    elapsed: Number(el.getAttribute('data-elapsed')),
  };
});

test('清单中的 B3 卡片可进入萤火虫追踪', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '萤火虫追踪' }) });
  await expect(card.getByRole('link')).toHaveAttribute('href', /^\/child\/play\/b3\/?$/);
  await card.getByRole('link').click();
  await expect(page.getByRole('heading', { name: '萤火虫追踪' })).toBeVisible();
});

test('B3 autohold 快速通关写入 tt_b3 汇总', async ({ page }) => {
  await page.goto('/child/play/b3?limit=2&mark=100&ramp=0&autohold=1');
  await page.getByRole('button', { name: '开始追踪' }).click();
  await expect(page.getByRole('heading', { name: '追得真稳！' })).toBeVisible({ timeout: 10000 });

  const telemetry = await page.evaluate(() => window.__telemetry);
  expect(telemetry?.gameId).toBe('B3');
  expect(telemetry?.version).toBe(1);
  expect(telemetry?.events.some(event => event.type === 'start')).toBe(true);
  expect(telemetry?.events.some(event => event.type === 'end')).toBe(true);

  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(1);
  expect(record.recentAccuracy[0]).toBe(1);
  const result = resultOf(page);
  await expect(result).toHaveAttribute('data-accuracy', '1');
  await expect(result).toHaveAttribute('data-misses', '0');
});

test('B3 手动按住跟随目标可保持高保持率', async ({ page }) => {
  await page.goto('/child/play/b3?limit=5&mark=100&speed=40&ramp=0&distractors=3&detach=600');
  await page.getByRole('button', { name: '开始追踪' }).click();
  const field = fieldOf(page);
  // Wait for the halo to finish so the target becomes trackable.
  await expect.poll(async () => (await snapshotOf(page))?.phase).toBe('tracking');

  // Press on the target: move, then down, retrying until holding registers.
  let pressed = false;
  for (let attempt = 0; attempt < 6 && !pressed; attempt++) {
    const snap = await snapshotOf(page);
    if (!snap) break;
    const box = await field.boundingBox();
    if (!box) break;
    await page.mouse.move(box.x + snap.targetX, box.y + snap.targetY);
    await page.mouse.down();
    await page.waitForTimeout(60);
    pressed = (await snapshotOf(page))?.holding === 'true';
    if (!pressed) await page.mouse.up();
  }
  expect(pressed).toBe(true);

  // Keep following the moving target for the rest of the round.
  for (let index = 0; index < 24; index++) {
    const snap = await snapshotOf(page);
    if (!snap) break; // result page reached
    const box = await field.boundingBox();
    if (!box) break;
    await page.mouse.move(box.x + snap.targetX, box.y + snap.targetY);
    await page.waitForTimeout(70);
  }
  if (await snapshotOf(page)) await page.mouse.up();
  await expect(page.getByRole('heading', { name: '追得真稳！' })).toBeVisible({ timeout: 10000 });
  const rate = Number(await resultOf(page).getAttribute('data-keep-rate'));
  // Playwright's move/poll cadence lags a moving target; 0.4 already proves
  // manual holding substantially outperforms the no-hold baseline (near 0).
  expect(rate).toBeGreaterThan(0.4);
});

test('B3 全程不按住会记脱离并拉低保持率', async ({ page }) => {
  await page.goto('/child/play/b3?limit=3&mark=0&detach=400&ramp=0&distractors=3');
  await page.getByRole('button', { name: '开始追踪' }).click();
  await expect(page.getByRole('heading', { name: '追得真稳！' })).toBeVisible({ timeout: 10000 });
  const result = resultOf(page);
  const detachCount = Number(await result.getAttribute('data-detach-count'));
  expect(detachCount).toBeGreaterThanOrEqual(1);
  expect(Number(await result.getAttribute('data-fail-ms'))).toBeGreaterThan(0);
  expect(Number(await result.getAttribute('data-accuracy'))).toBeLessThan(1);
});

test('B3 重新按住目标可恢复追踪', async ({ page }) => {
  await page.goto('/child/play/b3?limit=6&mark=100&speed=40&ramp=0&distractors=3&detach=400');
  await page.getByRole('button', { name: '开始追踪' }).click();
  const field = fieldOf(page);
  await expect.poll(async () => (await snapshotOf(page))?.phase).toBe('tracking');

  // Let a detach episode cross the grace with no pointer contact.
  await expect.poll(async () => (await snapshotOf(page))?.detachCount ?? 0, { timeout: 4000 }).toBeGreaterThanOrEqual(1);

  // Re-press the target and verify holding is restored (retry if it drifts).
  let recovered = false;
  for (let attempt = 0; attempt < 6 && !recovered; attempt++) {
    const snap = await snapshotOf(page);
    if (!snap) break;
    const box = await field.boundingBox();
    if (!box) break;
    await page.mouse.move(box.x + snap.targetX, box.y + snap.targetY);
    await page.mouse.down();
    await page.waitForTimeout(60);
    recovered = (await snapshotOf(page))?.holding === 'true';
    if (!recovered) await page.mouse.up();
  }
  expect(recovered).toBe(true);
  // Once held, the detach episode resets; the count stays put while holding.
  const heldCount = (await snapshotOf(page))?.detachCount ?? 0;
  await page.waitForTimeout(150);
  expect((await snapshotOf(page))?.holding).toBe('true');
  expect((await snapshotOf(page))?.detachCount ?? 0).toBe(heldCount);
  if (await snapshotOf(page)) await page.mouse.up();
});

test('B3 中途退出记录 exit 且不增加近期成绩', async ({ page }) => {
  await page.goto('/child/play/b3?limit=10&mark=100&ramp=0');
  await page.getByRole('button', { name: '开始追踪' }).click();
  await expect(fieldOf(page)).toBeVisible();
  await page.getByRole('link', { name: '中途退出' }).click();
  await expect(page).toHaveURL(/\/child\/play\/games\/?$/);
  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'exit')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(0);
});

test('B3 限时到点自动结束', async ({ page }) => {
  await page.goto('/child/play/b3?limit=1&mark=100&ramp=0&autohold=1');
  await page.getByRole('button', { name: '开始追踪' }).click();
  await expect(page.getByRole('heading', { name: '追得真稳！' })).toBeVisible({ timeout: 8000 });
  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
});

test('B3 在 320px 下萤火虫热区不小于 48px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/child/play/b3?limit=10&mark=5000&ramp=0');
  await page.getByRole('button', { name: '开始追踪' }).click();
  const firefly = fieldOf(page).locator('[data-firefly-id="f0"]');
  await expect(firefly).toBeVisible();
  const box = await firefly.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width).toBeGreaterThanOrEqual(48);
  expect(box!.height).toBeGreaterThanOrEqual(48);
});
