import { expect, test, type Page } from '@playwright/test';

const stimulusOf = (page: Page) => page.getByRole('group', { name: '当前刺激' });
const boardOf = (page: Page) => page.locator('[data-resolved-count]');
const resultOf = (page: Page) => page.getByRole('region', { name: '急刹车完成结果' });
const recordOf = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tt_b2') ?? '{}'));

/** Tap 「冲」 on go trials; hold back on stop trials (optionally with a custom action). */
async function playAll(page: Page, onStop?: (index: number) => Promise<void>): Promise<string[]> {
  const stimulus = stimulusOf(page);
  const board = boardOf(page);
  const answers = ((await stimulus.getAttribute('data-sequence')) ?? '').split(',').filter(Boolean);
  for (let index = 0; index < answers.length; index++) {
    await expect(stimulus).toHaveAttribute('data-accepting', 'true');
    // Read the live answer instead of trusting the sequence index: short stop
    // windows can advance before Playwright's next poll.
    const answer = await stimulus.getAttribute('data-answer');
    if (answer === 'go') {
      await page.getByRole('button', { name: '冲' }).click();
    } else if (onStop) {
      await onStop(index);
    }
    if (index === answers.length - 1) {
      // The board unmounts as soon as the final trial resolves into the result page.
      await expect(page.getByRole('heading', { name: '刹得不错！' })).toBeVisible();
    } else {
      // Stop trials can auto-resolve while Playwright is clicking a nearby Go
      // trial, so the counter may jump ahead; it must never lag behind.
      await expect.poll(async () => Number(await board.getAttribute('data-resolved-count')))
        .toBeGreaterThanOrEqual(index + 1);
    }
  }
  return answers;
}

test('清单中的 B2 卡片可进入急刹车游戏', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '急刹车·Stop-Signal' }) });
  await expect(card.getByRole('link')).toHaveAttribute('href', /^\/child\/play\/b2\/?$/);
  await card.getByRole('link').click();
  await expect(page.getByRole('heading', { name: '急刹车 · Stop-Signal' })).toBeVisible();
});

test('B2 全部答对后过关并写入 tt_b2 汇总', async ({ page }) => {
  // ssd=0 shows the X immediately, stopwait=150 ends the hold window quickly.
  await page.goto('/child/play/b2?trials=6&limit=0&isi=0&go=3000&ssd=0&stopwait=150&brake=0');
  await page.getByRole('button', { name: '开始急刹车' }).click();
  await playAll(page);
  await expect(page.getByRole('heading', { name: '刹得不错！' })).toBeVisible();

  const telemetry = await page.evaluate(() => window.__telemetry);
  expect(telemetry?.gameId).toBe('B2');
  expect(telemetry?.version).toBe(1);
  expect(telemetry?.events.some(event => event.type === 'start')).toBe(true);
  expect(telemetry?.events.some(event => event.type === 'end')).toBe(true);

  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(1);
  expect(record.recentAccuracy[0]).toBe(1);
  const result = resultOf(page);
  await expect(result).toHaveAttribute('data-accuracy', '1');
  await expect(result).toHaveAttribute('data-stop-rate', '1');
});

test('B2 冲过头触发急刹动画并计入 stop 失败', async ({ page }) => {
  await page.goto('/child/play/b2?trials=4&limit=0&isi=0&go=3000&ssd=0&stopwait=900&brake=2000');
  await page.getByRole('button', { name: '开始急刹车' }).click();
  const answers = (await stimulusOf(page).getAttribute('data-sequence') ?? '').split(',').filter(Boolean);
  expect(answers.some(answer => answer === 'stop')).toBe(true);
  await playAll(page, async () => {
    await expect(stimulusOf(page)).toHaveAttribute('data-x-shown', 'true');
    await page.getByRole('button', { name: '冲' }).click();
    // Assert while the board is mounted; it unmounts on the final trial.
    await expect(page.locator('[data-judgement="failedStop"]').first()).toBeVisible();
    await expect(page.locator('[data-braking="true"]')).toHaveCount(1);
  });
  await expect(page.getByRole('heading', { name: '刹得不错！' })).toBeVisible();
  await expect(resultOf(page)).not.toHaveAttribute('data-stop-rate', '1');
  const record = await recordOf(page);
  const end = record.events.find((event: { type: string }) => event.type === 'end');
  expect(end.misses).toBeGreaterThan(0);
});

test('B2 抢跑（X 出现前点击）判定为 falseStart', async ({ page }) => {
  // A long SSD plus a small ISI keeps the tap before the X and the verdict visible.
  await page.goto('/child/play/b2?trials=4&limit=0&isi=600&go=3000&ssd=2000&stopwait=200&brake=0');
  await page.getByRole('button', { name: '开始急刹车' }).click();
  const answers = (await stimulusOf(page).getAttribute('data-sequence') ?? '').split(',').filter(Boolean);
  expect(answers.some(answer => answer === 'stop')).toBe(true);
  await playAll(page, async () => {
    await page.getByRole('button', { name: '冲' }).click();
  });
  await expect(page.getByRole('heading', { name: '刹得不错！' })).toBeVisible();
  // Assert on the persisted result; the transient feedback is cleared each trial.
  const result = resultOf(page);
  await expect(result).toHaveAttribute('data-false-start', '1');
  await expect(result).toHaveAttribute('data-failed-stop', '0');
});

test('B2 X 在 SSD 后出现且时机可核对', async ({ page }) => {
  await page.goto('/child/play/b2?trials=6&limit=0&isi=0&ssd=300&stopwait=200&brake=0');
  await page.getByRole('button', { name: '开始急刹车' }).click();
  const stimulus = stimulusOf(page);
  const answers = (await stimulus.getAttribute('data-sequence') ?? '').split(',').filter(Boolean);
  let verified = false;
  for (let index = 0; index < answers.length; index++) {
    await expect(stimulus).toHaveAttribute('data-trial-index', String(index));
    await expect(stimulus).toHaveAttribute('data-accepting', 'true');
    if (answers[index] === 'stop') {
      await expect(stimulus).toHaveAttribute('data-x-shown', 'true');
      // The component writes one timing snapshot when X appears; reading three
      // separate attributes can straddle a fast trial transition under load.
      const raw = await stimulus.evaluate(el => el.getAttribute('data-timing'));
      const snap = JSON.parse(raw ?? '{}') as { goAt: number; xAt: number; ssd: number };
      expect(snap.xAt - snap.goAt).toBeGreaterThanOrEqual(200);
      expect(snap.xAt - snap.goAt).toBeLessThanOrEqual(450);
      expect(snap.ssd).toBeGreaterThanOrEqual(200);
      expect(snap.ssd).toBeLessThanOrEqual(450);
      verified = true;
      break;
    }
    await page.getByRole('button', { name: '冲' }).click();
    await expect(boardOf(page)).toHaveAttribute('data-resolved-count', String(index + 1));
  }
  expect(verified).toBe(true);
});

test('B2 Go 试次超时只计入漏冲，不影响 stop 成功率', async ({ page }) => {
  // go=200 lets every Go trial time out; never tap anything.
  await page.goto('/child/play/b2?trials=4&limit=0&isi=0&go=200&ssd=0&stopwait=150&brake=0');
  await page.getByRole('button', { name: '开始急刹车' }).click();
  await expect(page.getByRole('heading', { name: '刹得不错！' })).toBeVisible();
  const result = resultOf(page);
  await expect(result).toHaveAttribute('data-accuracy', '0');
  await expect(result).toHaveAttribute('data-stop-rate', '1');
  const record = await recordOf(page);
  expect(record.recentAccuracy[0]).toBe(0);
});

test('B2 中途退出记录 exit 且不增加近期成绩', async ({ page }) => {
  await page.goto('/child/play/b2?trials=6&limit=0');
  await page.getByRole('button', { name: '开始急刹车' }).click();
  await page.getByRole('link', { name: '中途退出' }).click();
  await expect(page).toHaveURL(/\/child\/play\/games\/?$/);
  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'exit')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(0);
});

test('B2 限时到点后自动结束本局', async ({ page }) => {
  await page.goto('/child/play/b2?trials=40&limit=1');
  await page.getByRole('button', { name: '开始急刹车' }).click();
  await expect(page.getByRole('heading', { name: '刹得不错！' })).toBeVisible({ timeout: 6000 });
  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
});

test('B2 在 320px 下「冲」按钮触摸目标不小于 48px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/child/play/b2?trials=6&limit=0&isi=0&go=3000&ssd=0&stopwait=150&brake=0');
  await page.getByRole('button', { name: '开始急刹车' }).click();
  const box = await page.getByRole('button', { name: '冲' }).boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width).toBeGreaterThanOrEqual(48);
  expect(box!.height).toBeGreaterThanOrEqual(48);
});
