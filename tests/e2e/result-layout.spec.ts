import { expect, test } from '../fixtures/child/test';
import { installChildFixtures } from '../fixtures/child/bundle';

for (const width of [320, 700, 1024]) {
 test(`结果页在 ${width}px 保留真实奖励和可用操作`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 });
  await installChildFixtures(page, ['L001']);
  await page.goto('/child/module/listen');
  await page.getByRole('button', { name: '开始新游戏 →' }).click();
  await page.getByRole('button', { name: '小猫' }).click();
  await page.getByRole('button', { name: '完成' }).click();
  await page.getByRole('button', { name: '下一题' }).click();
  await expect(page.getByRole('heading', { name: '你完成啦！' })).toBeVisible();
  await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();
  const reward = page.getByRole('img', {name:'获得 1 颗星星'}).locator('..');
  const rewardBox = await reward.boundingBox();
  expect(rewardBox!.height).toBeCloseTo(64, 1);
  const replay = page.getByRole('link', { name: '再玩一次' });
  const home = page.getByRole('link', { name: '返回首页' });
  await expect(replay).toHaveAttribute('href', /^\/child\/module\/listen\/?$/);
  await expect(home).toHaveAttribute('href', /^\/child\/?$/);
  const first = await replay.boundingBox(); const second = await home.boundingBox();
  if (!first || !second) throw new Error('结果操作未显示');
  expect(first.height).toBeGreaterThanOrEqual(48);
  expect(second.height).toBeGreaterThanOrEqual(48);
  if (width < 768) {
   expect(second.y).toBeGreaterThan(first.y);
   expect(first.width).toBeCloseTo(await page.locator('section').evaluate(el => el.clientWidth - 48), 1);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
 });
}
