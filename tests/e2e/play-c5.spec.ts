import { expect, test, type Page } from '@playwright/test';

const stageOf = (page: Page) => page.getByRole('group', { name: /位置与字母 n-back/ });
const resultOf = (page: Page) => page.getByRole('region', { name: '双流小侦探完成结果' });
const recordOf = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tt_c5') ?? '{}'));

test('清单中的 C5 卡片可进入双流小侦探', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '双流小侦探·n-back' }) });
  await expect(card.getByRole('link')).toHaveAttribute('href', /^\/child\/play\/c5\/?$/);
  await card.getByRole('link').click();
  await expect(page.getByRole('heading', { name: '双流小侦探·n-back' })).toBeVisible();
});

test('C5 单流 n=1 自动判断完成并写入 tt_c5', async ({ page }) => {
  await page.goto('/child/play/c5?level=0&limit=5&n=1&trials=6&trialms=500&voice=0&autosolve=1');
  await page.getByRole('button', { name: '开始单流' }).click();
  await expect(stageOf(page)).toHaveAttribute('data-dual', '0');
  await expect(page.getByRole('heading', { name: '判断得真不错！' })).toBeVisible({ timeout: 12000 });
  const result = resultOf(page);
  await expect(result).toHaveAttribute('data-accuracy', '1');
  await expect(result).toHaveAttribute('data-scorable', '5');
  const telemetry = await page.evaluate(() => window.__telemetry);
  expect(telemetry?.gameId).toBe('C5');
  expect(telemetry?.version).toBe(1);
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'start')).toBe(true);
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
  const record = await recordOf(page);
  expect(record.recentAccuracy).toEqual([1]);
});

test('C5 n=2 先热身两步再开始计分，试次数为 20+N', async ({ page }) => {
  await page.goto('/child/play/c5?level=2&n=2&trials=8&trialms=600&voice=0&limit=20');
  await page.getByRole('button', { name: '开始单流' }).click();
  const stage = stageOf(page);
  await expect(stage).toHaveAttribute('data-n', '2');
  await expect(stage).toHaveAttribute('data-trials', '8');
  await expect(stage).toHaveAttribute('data-scored', 'warmup');
  await expect(page.getByRole('button', { name: '位置 一样' })).toBeDisabled();
  await expect(stage).toHaveAttribute('data-scored', 'scored', { timeout: 3000 });
  await expect(stage).toHaveAttribute('data-trial', '3');
  await expect(page.getByRole('button', { name: '位置 一样' })).toBeEnabled();
  await expect(stage).toHaveAttribute('data-truth-pos', /^(same|diff)$/);
});

test('C5 双流挑战同时出现位置与字母两组响应区', async ({ page }) => {
  await page.goto('/child/play/c5?level=5&dual=1&n=1&trials=6&trialms=500&voice=0&autosolve=1&limit=5');
  await page.getByRole('button', { name: '开始双流挑战（家长陪同）' }).click();
  const stage = stageOf(page);
  await expect(stage).toHaveAttribute('data-dual', '1');
  await expect(page.getByRole('button', { name: '字母 一样' })).toBeVisible();
  await expect(page.getByRole('button', { name: '字母 不一样' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '判断得真不错！' })).toBeVisible({ timeout: 12000 });
  const result = resultOf(page);
  await expect(result).toHaveAttribute('data-dual', '1');
  await expect(result).toHaveAttribute('data-position-accuracy', '1');
  await expect(result).toHaveAttribute('data-letter-accuracy', '1');
});

test('C5 先答错一步仍然完赛，准确率按各流正确率计算', async ({ page }) => {
  await page.goto('/child/play/c5?level=0&limit=5&n=1&trials=6&trialms=500&voice=0&autosolve=1&wrongfirst=1');
  await page.getByRole('button', { name: '开始单流' }).click();
  await expect(page.getByRole('heading', { name: '判断得真不错！' })).toBeVisible({ timeout: 12000 });
  const result = resultOf(page);
  const accuracy = Number(await result.getAttribute('data-accuracy'));
  expect(accuracy).toBeGreaterThan(0);
  expect(accuracy).toBeLessThan(1);
  await expect(result).toHaveAttribute('data-missed', '1');
});

test('C5 最近三局全对会升档并给出庆祝反馈', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('tt_c5', JSON.stringify({
      gameId: 'C5', version: 1, recentAccuracy: [1, 1, 1], events: [],
    }));
  });
  await page.goto('/child/play/c5?limit=1');
  await expect(page.getByText('升级啦！这次 N 更大、节奏更快')).toBeVisible();
  const telemetry = await page.evaluate(() => window.__telemetry);
  expect(telemetry?.events.some((event: { type: string }) => event.type === 'level_up')).toBe(true);
});

test('C5 中途退出记录 exit 且不增加近期成绩', async ({ page }) => {
  await page.goto('/child/play/c5?limit=10&n=1&voice=0&trialms=800');
  await page.getByRole('button', { name: '开始单流' }).click();
  await page.getByRole('link', { name: '中途退出' }).click();
  await expect(page).toHaveURL(/\/child\/play\/games\/?$/);
  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'exit')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(0);
});

test('C5 限时到点自动结束本局', async ({ page }) => {
  await page.goto('/child/play/c5?limit=1&n=1&voice=0&trialms=800');
  await page.getByRole('button', { name: '开始单流' }).click();
  await expect(page.getByRole('heading', { name: '判断得真不错！' })).toBeVisible({ timeout: 8000 });
  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
});

test('C5 在 320px 下位置与字母响应按钮不小于 48px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/child/play/c5?level=0&dual=1&n=1&voice=0&trialms=800&limit=10');
  await page.getByRole('button', { name: '开始双流挑战（家长陪同）' }).click();
  const buttons = page.getByRole('button', { name: /^(位置|字母) (一样|不一样)$/ });
  await expect(buttons).toHaveCount(4);
  const boxes = await buttons.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect()));
  for (const box of boxes) {
    expect(box.width).toBeGreaterThanOrEqual(48);
    expect(box.height).toBeGreaterThanOrEqual(48);
  }
});
