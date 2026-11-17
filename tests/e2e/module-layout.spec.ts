import { expect, test } from '../fixtures/child/test';
import { installChildFixtures } from '../fixtures/child/bundle';
import { gotoAfterSettling } from '../fixtures/settled-navigation';

for (const width of [320, 360, 375, 430, 640, 700, 767, 768, 800, 1023, 1024, 1440]) {
 test(`模块入口的主题与开始操作适配 ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 });
  await installChildFixtures(page, ['L001']);
  await gotoAfterSettling(page, '/child/module/listen');
  const all = page.getByRole('button', { name: '全部主题' });
  const animal = page.getByRole('button', { name: /^认识动物/ });
  const start = page.getByRole('button', { name: '开始新游戏 →' });
  await expect(start).toBeVisible();
  // M1/P0-4：筛选下拉所有视口一排展示（label 在 select 上方，两个下拉同一行）
  const category = page.getByLabel('主题分类');
  const level = page.getByLabel('难度', { exact: true });
  const categoryBox = await category.boundingBox();
  const levelBox = await level.boundingBox();
  expect(Math.abs(categoryBox!.y - levelBox!.y)).toBeLessThan(8);
  expect(categoryBox!.height).toBeGreaterThanOrEqual(48);
  expect(levelBox!.height).toBeGreaterThanOrEqual(48);
  if (width <= 375) {
   const a = await all.boundingBox();
   const b = await animal.boundingBox();
   if (!a || !b) throw new Error('主题入口不可见');
   expect(b.y).toBeGreaterThan(a.y + a.height - 1);
   expect(Math.abs(a.width - b.width)).toBeLessThan(2);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await animal.click();
  await expect(animal).toHaveAttribute('aria-pressed', 'true');
  await start.click();
  await expect(page.getByRole('heading', { name: '请找到小猫' })).toBeVisible();
 });
}
