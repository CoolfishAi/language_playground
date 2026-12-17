import { expect, test, type Page } from '@playwright/test';

const resultOf = (page: Page) => page.getByRole('region', { name: '听数报数结果' });
const recordOf = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tt_e1') ?? '{}'));

test('清单中的 E1 卡片可进入听数报数', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '听数报数·数字捕获' }) });
  await expect(card.getByRole('link')).toHaveAttribute('href', /^\/child\/play\/e1\/?$/);
  await card.getByRole('link').click();
  await expect(page.getByRole('heading', { name: '听数报数·数字捕获' })).toBeVisible();
  await expect(page.getByText('语速 1.0–1.6 倍', { exact: false })).toBeVisible();
});

test('E1 四档语速可切换且默认第一档', async ({ page }) => {
  await page.goto('/child/play/e1');
  const levels = page.getByRole('group', { name: '选择语速档位' });
  await expect(levels.getByRole('button')).toHaveCount(4);
  await expect(levels.getByRole('button').first()).toHaveAttribute('aria-pressed', 'true');
  await levels.getByRole('button').nth(3).click();
  await expect(levels.getByRole('button').nth(3)).toHaveAttribute('aria-pressed', 'true');
});

test('E1 短测试到时自动结算并写入 tt_e1', async ({ page }) => {
  await page.goto('/child/play/e1?level=0&seconds=3&target=1&count=1&slot=1000&voice=0&autosolve=1');
  await page.getByRole('button', { name: /开始听/ }).click();
  await expect(resultOf(page)).toBeVisible({ timeout: 15_000 });
  await expect(resultOf(page)).toHaveAttribute('data-e1-error', '0');
  await expect(resultOf(page)).toHaveAttribute('data-e1-accuracy', '1');
  await expect(page.getByRole('heading', { name: '小耳朵抓住啦！' })).toBeVisible();
  const record = await recordOf(page);
  expect(record.gameId).toBe('E1');
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
  expect(record.recentAccuracy).toEqual([1]);
});

test('E1 播放中只显示进度，听完用键盘输入次数', async ({ page }) => {
  await page.goto('/child/play/e1?level=0&seconds=1&target=1&count=1&slot=1000&voice=0');
  await page.getByRole('button', { name: /开始听/ }).click();
  const playing = page.getByRole('region', { name: '听数字阶段' });
  await expect(playing).toBeVisible();
  await expect(playing).not.toContainText('1');
  const input = page.getByRole('region', { name: '输入听到的次数' });
  await expect(input).toBeVisible({ timeout: 8000 });
  await page.keyboard.press('1');
  await page.keyboard.press('Enter');
  await expect(resultOf(page)).toBeVisible();
  await expect(resultOf(page)).toHaveAttribute('data-e1-input', '1');
});

test('E1 中途退出只记录 exit，不写入近期成绩', async ({ page }) => {
  await page.goto('/child/play/e1?level=0&seconds=10&voice=0');
  await page.getByRole('button', { name: /开始听/ }).click();
  await page.getByRole('button', { name: '中途退出' }).click();
  await expect(page).toHaveURL(/\/child\/play\/games\/?$/);
  const record = await recordOf(page);
  expect(record.events.some((event: { type: string }) => event.type === 'exit')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(0);
});

test('E1 在 320px 下数字键盘触摸目标不小于 48px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/child/play/e1?level=0&seconds=1&target=1&count=1&slot=1000&voice=0');
  await page.getByRole('button', { name: /开始听/ }).click();
  const input = page.getByRole('region', { name: '输入听到的次数' });
  await expect(input).toBeVisible({ timeout: 8000 });
  for (const box of await input.getByRole('group', { name: '数字键盘' }).locator('button').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect()))) {
    expect(box.width).toBeGreaterThanOrEqual(48);
    expect(box.height).toBeGreaterThanOrEqual(48);
  }
});
