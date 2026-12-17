import { expect, test, type Page } from '@playwright/test';

const signalOf = (page: Page) => page.getByRole('group', { name: '当前信号灯' });
const actionName = (answer: string): string => (answer === 'go' ? '走' : '停');

/** Click through every trial using the sequence exposed on the signal element. */
async function playAll(page: Page, transform: (answer: string) => string = actionName): Promise<string[]> {
  const signal = signalOf(page);
  const answers = ((await signal.getAttribute('data-sequence')) ?? '').split(',').filter(Boolean);
  for (let index = 0; index < answers.length; index++) {
    await expect(signal).toHaveAttribute('data-trial-index', String(index));
    await expect(signal).toHaveAttribute('data-accepting', 'true');
    await page.getByRole('button', { name: transform(answers[index]) }).click();
  }
  return answers;
}

const recordOf = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tt_b1') ?? '{}'));

test('清单中的 B1 卡片可进入红绿灯游戏', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '红绿灯·反应刹车' }) });
  await expect(card.getByRole('link')).toHaveAttribute('href', /^\/child\/play\/b1\/?$/);
  await card.getByRole('link').click();
  await expect(page.getByRole('heading', { name: '红绿灯 · 反应刹车' })).toBeVisible();
});

test('B1 全部答对后过关并写入 tt_b1 汇总', async ({ page }) => {
  await page.goto('/child/play/b1?trials=6&limit=0&interval=0&stimulus=0');
  await page.getByRole('button', { name: '开始反应刹车' }).click();
  await playAll(page);
  await expect(page.getByRole('heading', { name: '刹得不错！' })).toBeVisible();

  const telemetry = await page.evaluate(() => window.__telemetry);
  expect(telemetry?.gameId).toBe('B1');
  expect(telemetry?.version).toBe(1);
  expect(telemetry?.events.some(event => event.type === 'start')).toBe(true);
  expect(telemetry?.events.some(event => event.type === 'end')).toBe(true);

  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(1);
  expect(record.recentAccuracy[0]).toBe(1);
  const result = page.getByRole('region', { name: '红绿灯完成结果' });
  await expect(result).toHaveAttribute('data-false-alarm', '0');
  await expect(result).toHaveAttribute('data-miss-rate', '0');
});

test('B1 误触 No-Go 触发急刹并计入虚警率', async ({ page }) => {
  await page.goto('/child/play/b1?trials=4&limit=0&interval=0&stimulus=0&nogo=0.5&brake=2000');
  await page.getByRole('button', { name: '开始反应刹车' }).click();
  const answers = (await signalOf(page).getAttribute('data-sequence') ?? '').split(',').filter(Boolean);
  expect(answers.some(answer => answer === 'stop')).toBe(true);
  // Always press 走: Go trials hit, No-Go trials become false alarms.
  // Assert on the persisted result rather than the transient feedback element,
  // which is cleared on the next trial and is race-prone under parallel workers.
  await playAll(page, () => '走');
  await expect(page.getByRole('heading', { name: '刹得不错！' })).toBeVisible();
  const result = page.getByRole('region', { name: '红绿灯完成结果' });
  await expect(result).not.toHaveAttribute('data-false-alarm', '0');
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_b1') ?? '{}'));
  const end = record.events.find((event: { type: string }) => event.type === 'end');
  expect(end.misses).toBeGreaterThan(0);
});

test('B1 漏按 Go 只计入漏报率，不影响虚警率与升降档', async ({ page }) => {
  // stimulus=200 lets every unanswered Go trial time out; never press anything.
  await page.goto('/child/play/b1?trials=4&limit=0&interval=0&stimulus=200');
  await page.getByRole('button', { name: '开始反应刹车' }).click();
  await expect(page.getByRole('heading', { name: '刹得不错！' })).toBeVisible();
  const result = page.getByRole('region', { name: '红绿灯完成结果' });
  await expect(result).toHaveAttribute('data-false-alarm', '0');
  await expect(result).not.toHaveAttribute('data-miss-rate', '0');
  const record = await recordOf(page);
  expect(record.recentAccuracy[0]).toBe(1);
});

test('B1 反向灯 reverse=1 时绿灯停、红灯走', async ({ page }) => {
  await page.goto('/child/play/b1?reverse=1&trials=6&limit=0&interval=0&stimulus=0');
  await page.getByRole('button', { name: '开始反应刹车' }).click();
  const signal = signalOf(page);
  await expect(page.locator('[data-reverse="true"]')).toHaveCount(1);
  await playAll(page);
  const first = await signal.getAttribute('data-sequence');
  expect(first).toBeTruthy();
  // Cross-check the light→action mapping on the first trial.
  const light = await signal.getAttribute('data-light');
  const answer = await signal.getAttribute('data-answer');
  if (light === 'green') expect(answer).toBe('stop');
  if (light === 'red') expect(answer).toBe('go');
  await expect(page.getByRole('heading', { name: '刹得不错！' })).toBeVisible();
  await expect(page.getByRole('region', { name: '红绿灯完成结果' })).toHaveAttribute('data-false-alarm', '0');
});

test('B1 中途退出记录 exit 且不增加近期成绩', async ({ page }) => {
  await page.goto('/child/play/b1?trials=6&limit=0');
  await page.getByRole('button', { name: '开始反应刹车' }).click();
  await page.getByRole('link', { name: '中途退出' }).click();
  await expect(page).toHaveURL(/\/child\/play\/games\/?$/);
  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'exit')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(0);
});

test('B1 限时到点后自动结束本局', async ({ page }) => {
  await page.goto('/child/play/b1?trials=40&limit=1');
  await page.getByRole('button', { name: '开始反应刹车' }).click();
  await expect(page.getByRole('heading', { name: '刹得不错！' })).toBeVisible({ timeout: 6000 });
  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
});

test('B1 在 320px 下两个动作按钮触摸目标不小于 48px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/child/play/b1?trials=6&limit=0&interval=0&stimulus=0');
  await page.getByRole('button', { name: '开始反应刹车' }).click();
  for (const action of ['走', '停']) {
    const box = await page.getByRole('button', { name: action }).boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThanOrEqual(48);
    expect(box!.height).toBeGreaterThanOrEqual(48);
  }
});
