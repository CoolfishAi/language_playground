import { expect, test, type Page } from '@playwright/test';

const resultOf = (page: Page) => page.getByRole('region', { name: '专注小树结果' });
const recordOf = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tt_f4') ?? '{}'));
const speciesOf = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tt_f4_species') ?? '[]'));

test('清单中的 F4 卡片可进入专注小树', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '专注小树·番茄钟' }) });
  await expect(card.getByRole('link')).toHaveAttribute('href', /^\/child\/play\/f4\/?$/);
  await card.getByRole('link').click();
  await expect(page.getByRole('heading', { name: '专注小树·番茄钟' })).toBeVisible();
  await expect(page.getByText('超过 10 秒', { exact: false }).first()).toBeVisible();
});

test('F4 三档时长可切换，默认 10 分钟', async ({ page }) => {
  await page.goto('/child/play/f4?notify=0');
  const durations = page.getByRole('group', { name: '选择专注时长' });
  await expect(durations.getByRole('button')).toHaveCount(3);
  await expect(durations.getByRole('button', { name: /10/ })).toHaveAttribute('aria-pressed', 'true');
  await durations.getByRole('button', { name: /20/ }).click();
  await expect(durations.getByRole('button', { name: /20/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: '开始专注 20 分钟' })).toBeVisible();
});

test('F4 完成短时长后结算、写 tt_f4 并解锁树种', async ({ page }) => {
  await page.goto('/child/play/f4?level=0&seconds=4&species=apple&notify=0');
  await page.getByRole('button', { name: /开始专注/ }).click();
  await expect(resultOf(page)).toBeVisible({ timeout: 15000 });
  await expect(resultOf(page)).toHaveAttribute('data-completed', 'true');
  await expect(resultOf(page)).toHaveAttribute('data-violations', '0');
  await expect(resultOf(page)).toHaveAttribute('data-species', 'apple');
  await expect(resultOf(page)).toHaveAttribute('data-unlocked', 'true');
  await expect(page.getByRole('heading', { name: '苹果树长成啦！' })).toBeVisible();
  await expect(page.getByText('已解锁树种：苹果树', { exact: false })).toBeVisible();

  const record = await recordOf(page);
  expect(record.gameId).toBe('F4');
  const end = record.events.find((event: { type: string }) => event.type === 'end');
  expect(end).toMatchObject({ minutes: 4 / 60, violations: 0 });
  expect(Object.keys(record)).toEqual(expect.arrayContaining(['recentAccuracy', 'events']));
  expect(record.recentAccuracy[0]).toBe(1);
  expect(await speciesOf(page)).toContain('apple');
});
