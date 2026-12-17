import { expect, test, type Page } from '@playwright/test';

const resultOf = (page: Page) => page.getByRole('region', { name: '规则反转结果' });
const recordOf = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tt_e2') ?? '{}'));

test('清单中的 E2 卡片可进入规则反转', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '听词做动作·规则反转' }) });
  await expect(card.getByRole('link')).toHaveAttribute('href', /^\/child\/play\/e2\/?$/);
  await card.getByRole('link').click();
  await expect(page.getByRole('heading', { name: '听词做动作·规则反转' })).toBeVisible();
  await expect(page.getByText('听到动物点左边，听到水果点右边', { exact: false })).toBeVisible();
});

test('E2 四档语速可切换，开始时只显示规则横幅', async ({ page }) => {
  await page.goto('/child/play/e2?seconds=8&voice=0');
  const levels = page.getByRole('group', { name: '选择语速档位' });
  await expect(levels.getByRole('button')).toHaveCount(4);
  await levels.getByRole('button').nth(2).click();
  await expect(levels.getByRole('button').nth(2)).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /开始听词/ }).click();
  const playing = page.getByRole('region', { name: '听词做动作阶段' });
  await expect(playing).toBeVisible();
  await expect(playing).toHaveAttribute('data-e2-reversed', 'false');
  await expect(playing.getByText('动物 → 左 · 水果 → 右')).toBeVisible();
});

test('E2 反转间隔到点后横幅和左右规则一起切换', async ({ page }) => {
  await page.goto('/child/play/e2?level=0&wordMs=500&seconds=4&voice=0&distractor=0&flip=1');
  await page.getByRole('button', { name: /开始听词/ }).click();
  const playing = page.getByRole('region', { name: '听词做动作阶段' });
  await expect(playing).toHaveAttribute('data-e2-reversed', 'true', { timeout: 6000 });
  await expect(playing.getByText(/规则反转：水果 → 左/)).toBeVisible();
});

test('E2 自动作答短测试结算正确率与 tt_e2', async ({ page }) => {
  await page.goto('/child/play/e2?level=0&wordMs=1000&seconds=2&voice=0&distractor=0&flip=1&autosolve=1');
  await page.getByRole('button', { name: /开始听词/ }).click();
  await expect(resultOf(page)).toBeVisible({ timeout: 15_000 });
  await expect(resultOf(page)).toHaveAttribute('data-e2-correct', '3');
  await expect(resultOf(page)).toHaveAttribute('data-e2-accuracy', '1');
  await expect(resultOf(page)).toHaveAttribute('data-e2-score', '100');
  const record = await recordOf(page);
  expect(record.gameId).toBe('E2');
  expect(record.recentAccuracy).toEqual([1]);
});

test('E2 点干扰词会记虚警，成绩综合分扣减', async ({ page }) => {
  await page.goto('/child/play/e2?level=3&wordMs=1200&seconds=8&voice=0&distractor=1&flip=1');
  await page.getByRole('button', { name: /开始听词/ }).click();
  const playing = page.getByRole('region', { name: '听词做动作阶段' });
  await expect(playing).toBeVisible();
  await playing.getByRole('button', { name: '拍左边' }).click();
  await expect(resultOf(page)).toBeVisible({ timeout: 12_000 });
  const falseAlarms = Number(await resultOf(page).getAttribute('data-e2-false-alarms'));
  expect(falseAlarms).toBeGreaterThanOrEqual(1);
});

test('E2 中途退出记录 exit，不写入近期成绩', async ({ page }) => {
  await page.goto('/child/play/e2?seconds=10&voice=0');
  await page.getByRole('button', { name: /开始听词/ }).click();
  await page.getByRole('link', { name: '中途退出' }).click();
  await expect(page).toHaveURL(/\/child\/play\/games\/?$/);
  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'exit')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(0);
});

test('E2 在 320px 下左右拍按钮触摸目标不小于 48px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/child/play/e2?seconds=10&voice=0');
  await page.getByRole('button', { name: /开始听词/ }).click();
  const playing = page.getByRole('region', { name: '听词做动作阶段' });
  for (const name of ['拍左边', '拍右边']) {
    const box = await playing.getByRole('button', { name }).boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(48);
    expect(box!.height).toBeGreaterThanOrEqual(48);
  }
});
