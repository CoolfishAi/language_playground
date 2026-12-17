import { expect, test, type Page } from '@playwright/test';

const resultOf = (page: Page) => page.getByRole('region', { name: '节奏模仿结果' });
const recordOf = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tt_e4') ?? '{}'));

test('清单中的 E4 卡片可进入节奏模仿', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '节奏模仿·拍手复刻' }) });
  await expect(card.getByRole('link')).toHaveAttribute('href', /^\/child\/play\/e4\/?$/);
  await card.getByRole('link').click();
  await expect(page.getByRole('heading', { name: '节奏模仿·拍手复刻' })).toBeVisible();
  await expect(page.getByText('先听两遍节奏，再跟着拍', { exact: false })).toBeVisible();
});

test('E4 四档起始节奏可切换且默认 4 拍', async ({ page }) => {
  await page.goto('/child/play/e4');
  const levels = page.getByRole('group', { name: '选择起始节奏档位' });
  await expect(levels.getByRole('button')).toHaveCount(4);
  await expect(levels.getByRole('button').first()).toContainText('4拍');
  await expect(levels.getByRole('button').first()).toHaveAttribute('aria-pressed', 'true');
  await levels.getByRole('button').nth(2).click();
  await expect(levels.getByRole('button').nth(2)).toHaveAttribute('aria-pressed', 'true');
});

test('E4 先听两遍再录制，自动拍点结算命中率与 tt_e4', async ({ page }) => {
  await page.goto('/child/play/e4?level=0&beats=2&interval=300&rounds=1&seconds=10&calibrate=0&autotap=1');
  await page.getByRole('button', { name: /开始节奏/ }).click();
  const playing = page.getByRole('region', { name: '节奏模仿阶段' });
  await expect(playing).toBeVisible();
  await expect(playing).toHaveAttribute('data-phase', 'listening');
  await expect(playing).toHaveAttribute('data-phase', 'recording', { timeout: 6000 });
  await expect(resultOf(page)).toBeVisible({ timeout: 15_000 });
  await expect(resultOf(page)).toHaveAttribute('data-e4-accuracy', '1');
  await expect(resultOf(page)).toHaveAttribute('data-e4-longest', '2');
  await expect(resultOf(page)).toHaveAttribute('data-e4-score', '102');
  const record = await recordOf(page);
  expect(record.gameId).toBe('E4');
  expect(record.recentAccuracy).toEqual([1]);
});

test('E4 热身校准不计成绩，拍 4 下后进入正式轮次', async ({ page }) => {
  await page.goto('/child/play/e4?level=0&beats=2&interval=300&rounds=1&seconds=15&calibrate=1&autotap=1');
  await page.getByRole('button', { name: /开始节奏/ }).click();
  const playing = page.getByRole('region', { name: '节奏模仿阶段' });
  await expect(playing).toHaveAttribute('data-phase', 'calibrating');
  for (let index = 0; index < 4; index++) {
    await page.keyboard.press('Space');
    await page.waitForTimeout(250);
  }
  await expect(playing).toHaveAttribute('data-phase', 'listening', { timeout: 8000 });
  await expect(playing).toHaveAttribute('data-e4-latency', /\d+/);
  await expect(resultOf(page)).toBeVisible({ timeout: 20_000 });
  await expect(resultOf(page)).toHaveAttribute('data-e4-accuracy', '1');
});

test('E4 中途退出记录 exit，不写入近期成绩', async ({ page }) => {
  await page.goto('/child/play/e4?level=0&beats=2&interval=400&rounds=2&seconds=20&calibrate=0');
  await page.getByRole('button', { name: /开始节奏/ }).click();
  await page.getByRole('link', { name: '中途退出' }).click();
  await expect(page).toHaveURL(/\/child\/play\/games\/?$/);
  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'exit')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(0);
});

test('E4 在 320px 下大鼓按钮和起始档位不小于 48px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/child/play/e4?level=0&beats=2&interval=300&rounds=1&seconds=10&calibrate=0&autotap=1');
  for (const box of await page.getByRole('group', { name: '选择起始节奏档位' }).getByRole('button').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect()))) {
    expect(box.width).toBeGreaterThanOrEqual(48);
    expect(box.height).toBeGreaterThanOrEqual(48);
  }
  await page.getByRole('button', { name: /开始节奏/ }).click();
  const tap = page.getByRole('region', { name: '节奏模仿阶段' }).getByRole('button', { name: '拍一下' });
  const box = await tap.boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(48);
  expect(box!.height).toBeGreaterThanOrEqual(48);
});
