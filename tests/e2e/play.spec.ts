import { expect, test } from '@playwright/test';

test('儿童首页可进入玩一玩栏目，训练模块仍保持三个', async ({ page }) => {
  await page.goto('/child');
  const training = page.getByRole('region', { name: '选择训练' });
  await expect(training.getByRole('link')).toHaveCount(3);
  const play = page.getByRole('region', { name: '玩一玩' });
  await expect(play).toBeVisible();
  await play.getByRole('link', { name: '去玩一玩 →' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '玩一玩' })).toBeVisible();
  for (const title of ['数字小侦探', '火眼金睛', '记忆翻翻乐', '冰块舒尔特', '倒序舒尔特', '残影舒尔特']) {
    await expect(page.getByRole('link', { name: new RegExp(title) })).toBeVisible();
  }
  await expect(page.getByRole('link', { name: /数字小侦探/ })).toHaveAttribute('href', /^\/child\/play\/schulte\/?$/);
  await expect(page.getByRole('link', { name: /残影舒尔特/ })).toHaveAttribute('href', /^\/child\/play\/a3\/?$/);
});

test('数字小侦探按顺序点完三关后给出结果', async ({ page }) => {
  await page.goto('/child/play/schulte');
  await expect(page.getByRole('heading', { name: '数字小侦探' })).toBeVisible();
  await page.getByRole('button', { name: '数字 2', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('再找找，下一个是 1');
  for (let value = 1; value <= 9; value++) await page.getByRole('button', { name: `数字 ${value}`, exact: true }).click();
  await expect(page.getByRole('status')).toContainText('第 1 关完成');
  for (let value = 1; value <= 16; value++) await page.getByRole('button', { name: `数字 ${value}`, exact: true }).click();
  await expect(page.getByRole('status')).toContainText('第 2 关完成');
  for (let value = 1; value <= 25; value++) await page.getByRole('button', { name: `数字 ${value}`, exact: true }).click();
  await expect(page.getByRole('heading', { name: '全部完成！' })).toBeVisible();
  await expect(page.getByText('3 关', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: '再玩一次' })).toBeVisible();
});

test('火眼金睛找齐目标图形后进入下一关', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/child/play/find');
  await page.getByRole('button', { name: /^方块$/ }).first().click();
  await expect(page.getByRole('status')).toContainText('不是圆圈');
  for (let count = 0; count < 3; count++) await page.getByRole('button', { name: /^圆圈$/ }).first().click();
  await expect(page.getByRole('status')).toContainText('第 1 关找齐了');
  await expect(page.getByText(/找出所有的/)).toContainText('星星');
  for (let count = 0; count < 4; count++) await page.getByRole('button', { name: /^星星$/ }).first().click();
  for (let count = 0; count < 4; count++) await page.getByRole('button', { name: /^三角形$/ }).first().click();
  for (let count = 0; count < 5; count++) await page.getByRole('button', { name: /^爱心$/ }).first().click();
  for (let count = 0; count < 5; count++) await page.getByRole('button', { name: /^菱形$/ }).first().click();
  for (let count = 0; count < 6; count++) await page.getByRole('button', { name: /^方块$/ }).first().click();
  await expect(page.getByRole('heading', { name: '全部完成！' })).toBeVisible();
});

test('记忆翻翻乐能翻开卡片并完成一组配对', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/child/play/memory');
  const board = page.getByRole('group', { name: '翻牌格子' });
  await expect(board).toBeVisible();
  const cards = board.getByRole('button');
  await expect(cards).toHaveCount(6);
  const count = await cards.count();
  await cards.nth(0).click();
  await expect(page.getByRole('button', { name: /已翻开/ })).toHaveCount(1);
  for (let index = 1; index < count; index++) {
    await cards.nth(0).click();
    await cards.nth(index).click();
    await page.waitForTimeout(1000);
    if (await board.getByRole('button', { name: /已配对/ }).count() >= 2) break;
  }
  await expect(page.getByText(/已配对 1 \/ 3 对/)).toBeVisible();
});
