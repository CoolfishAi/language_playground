import { expect, test, type Page } from '@playwright/test';

const boardOf = (page: Page) => page.getByRole('group', { name: /拼图底板/ });
const resultOf = (page: Page) => page.getByRole('region', { name: '拼图完成结果' });
const recordOf = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tt_f1') ?? '{}'));

test('清单中的 F1 卡片可进入限时拼图', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '限时拼图·碎片复原' }) });
  await expect(card.getByRole('link')).toHaveAttribute('href', /^\/child\/play\/f1\/?$/);
  await card.getByRole('link').click();
  await expect(page.getByRole('heading', { name: '限时拼图·碎片复原' })).toBeVisible();
  await expect(page.getByText('双击碎片', { exact: false })).toBeVisible();
});

test('F1 自动拼完 6 块，结算包含用时、旋转与成绩并写入 tt_f1', async ({ page }) => {
  await page.goto('/child/play/f1?level=0&pieces=6&limit=30&preview=0&autosolve=1');
  await page.getByRole('button', { name: '开始拼图' }).click();
  await expect(resultOf(page)).toBeVisible({ timeout: 12000 });
  await expect(resultOf(page)).toHaveAttribute('data-completed', 'true');
  await expect(resultOf(page)).toHaveAttribute('data-placed', '6');
  await expect(resultOf(page)).toHaveAttribute('data-total', '6');
  await expect(resultOf(page)).toHaveAttribute('data-rotations', '0');
  await expect(page.getByRole('heading', { name: '整幅画复原啦！' })).toBeVisible();

  const record = await recordOf(page);
  expect(record.gameId).toBe('F1');
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
  const end = record.events.find((event: { type: string }) => event.type === 'end');
  expect(end).toMatchObject({ pieces: 6, rotations: 0 });
  expect(record.recentAccuracy).toHaveLength(1);
  expect(record.recentAccuracy[0]).toBe(1);
});

test('F1 双击碎片旋转 90 度，旋转次数进入 HUD', async ({ page }) => {
  await page.goto('/child/play/f1?level=0&pieces=6&limit=30&preview=0');
  await page.getByRole('button', { name: '开始拼图' }).click();
  const board = boardOf(page);
  await expect(board).toBeVisible();
  const first = page.getByRole('list', { name: '待拼碎片' }).locator('button').first();
  await first.dblclick();
  await expect.poll(async () => first.getAttribute('data-rotation')).not.toBe('0');
  await expect(board).toHaveAttribute('data-rotations', '1');
  await expect(page.getByText('旋转 1', { exact: false })).toBeVisible();
});
