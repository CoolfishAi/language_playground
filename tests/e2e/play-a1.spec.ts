import { expect, test } from '@playwright/test';

test('清单中的 A1 卡片可进入冰块舒尔特', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '冰块舒尔特' }) });
  await expect(card.getByRole('link', { name: '开始玩 →' })).toHaveAttribute('href', /^\/child\/play\/a1\/?$/);
  await card.getByRole('link', { name: '开始玩 →' }).click();
  await expect(page.getByRole('heading', { name: '冰块舒尔特' })).toBeVisible();
});

test('A1 按顺序点完 3×3 后给出成绩并写入本地汇总', async ({ page }) => {
  await page.goto('/child/play/a1?size=3');
  await page.getByRole('button', { name: '开始找数字' }).click();
  const grid = page.getByRole('group', { name: '冰块数字格子' });
  await expect(grid.getByRole('button')).toHaveCount(9);

  await page.getByRole('button', { name: /^数字 2，/ }).click();
  await expect(page.getByRole('status')).toContainText('下一个是 1');
  await expect(page.getByText(/点错 1 次/)).toBeVisible();

  for (let value = 1; value <= 9; value++) await page.getByRole('button', { name: new RegExp(`^数字 ${value}，`) }).click();
  await expect(page.getByRole('heading', { name: '全部找到啦！' })).toBeVisible();
  await expect(page.getByText('点错', { exact: true })).toBeVisible();
  const stored = await page.evaluate(() => localStorage.getItem('tt_a1'));
  expect(stored).not.toBeNull();
  const record = JSON.parse(stored as string) as { events: { type: string }[] };
  expect(record.events.map(event => event.type)).toContain('end');
});

test('A1 中途退出记录 exit 事件并返回清单', async ({ page }) => {
  await page.goto('/child/play/a1?size=3');
  await page.getByRole('button', { name: '开始找数字' }).click();
  await page.getByRole('link', { name: '中途退出' }).click();
  await expect(page).toHaveURL(/\/child\/play\/?$/);
  const stored = await page.evaluate(() => localStorage.getItem('tt_a1'));
  const record = JSON.parse(stored as string) as { events: { type: string }[] };
  expect(record.events.map(event => event.type)).toContain('exit');
});
