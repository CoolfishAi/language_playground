import { expect, test } from '@playwright/test';

const answersOf = async (page: import('@playwright/test').Page): Promise<number[]> => {
  const raw = await page.getByRole('group', { name: '有差异的图形' }).getAttribute('data-answer');
  return (raw ?? '').split(',').filter(Boolean).map(Number);
};

test('清单中的 A6 卡片可进入找不同', async ({ page }) => {
  await page.goto('/child/play/games');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: '找不同·像素侦探' }) });
  await expect(card.getByRole('link', { name: '开始玩 →' })).toHaveAttribute('href', /^\/child\/play\/a6\/?$/);
  await card.getByRole('link', { name: '开始玩 →' }).click();
  await expect(page.getByRole('heading', { name: '找不同 · 像素侦探' })).toBeVisible();
});

test('A6 找出全部差异后过关并写入本地汇总', async ({ page }) => {
  await page.goto('/child/play/a6?level=0&limit=0');
  await page.getByRole('button', { name: '开始找不同' }).click();
  const group = page.getByRole('group', { name: '有差异的图形' });
  await expect(group.getByRole('button')).toHaveCount(30);
  const answers = await answersOf(page);
  expect(answers).toHaveLength(3);
  for (const index of answers) {
    await group.getByRole('button').nth(index).click();
  }
  await expect(page.getByRole('heading', { name: '找完啦！' })).toBeVisible();
  const live = await page.evaluate(() => window.__telemetry);
  expect(live?.gameId).toBe('A6');
  expect(live?.events.some((event: { type: string }) => event.type === 'start')).toBe(true);
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_a6') ?? '{}'));
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(1);
});

test('A6 找到的差异标记星标，点错不计入答案', async ({ page }) => {
  await page.goto('/child/play/a6?level=0&limit=0');
  await page.getByRole('button', { name: '开始找不同' }).click();
  const group = page.getByRole('group', { name: '有差异的图形' });
  const answers = await answersOf(page);
  const wrong = [...Array(30).keys()].find(index => !answers.includes(index))!;
  await group.getByRole('button').nth(wrong).click();
  await expect(page.getByText(/这里是一样的/)).toBeVisible();
  await expect(group.getByRole('button').nth(wrong)).not.toHaveAttribute('data-found', 'true');
  await group.getByRole('button').nth(answers[0]).click();
  await expect(group.getByRole('button').nth(answers[0])).toHaveAttribute('data-found', 'true');
  await expect(group.getByRole('button').nth(answers[0]).locator('[aria-hidden="true"]').last()).toHaveText('★');
});

test('A6 中途退出记录 exit 事件且不增加近期成绩', async ({ page }) => {
  await page.goto('/child/play/a6?level=0&limit=0');
  await page.getByRole('button', { name: '开始找不同' }).click();
  await page.getByRole('link', { name: '中途退出' }).click();
  await expect(page).toHaveURL(/\/child\/play\/games\/?$/);
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_a6') ?? '{}'));
  expect(record.events.some((event: { type: string }) => event.type === 'exit')).toBe(true);
  expect(record.recentAccuracy).toHaveLength(0);
});

test('A6 限时到点后自动结束本局', async ({ page }) => {
  await page.goto('/child/play/a6?level=0&limit=1');
  await page.getByRole('button', { name: '开始找不同' }).click();
  await expect(page.getByRole('heading', { name: '找完啦！' })).toBeVisible({ timeout: 5000 });
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tt_a6') ?? '{}'));
  expect(record.events.some((event: { type: string }) => event.type === 'end')).toBe(true);
});
