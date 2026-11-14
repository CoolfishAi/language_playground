import { expect, test } from '../fixtures/child/test';
import { installChildFixtures } from '../fixtures/child/bundle';
import { gotoAfterSettling } from '../fixtures/settled-navigation';

for (const { width, columns } of [{ width: 375, columns: 1 }, { width: 768, columns: 2 }, { width: 1024, columns: 3 }]) {
 test(`故事排序在 ${width}px 按 ${columns} 列布局`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 });
  await installChildFixtures(page, ['ST001']);
  await gotoAfterSettling(page, '/child/exercise/story');
  const cards = page.getByRole('listitem');
  await expect(cards).toHaveCount(4);
  const boxes = await cards.evaluateAll(nodes => nodes.map(node => {
   const box = node.getBoundingClientRect();
   return { x: box.x, y: box.y };
  }));
  for (let index = 1; index < columns; index++) expect(Math.abs(boxes[index].y - boxes[0].y)).toBeLessThan(2);
  expect(boxes[columns].y).toBeGreaterThan(boxes[0].y + 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
 });
}

test('桌面故事卡片可跨列拖动，并保留按钮排序', async ({ page }) => {
 await page.setViewportSize({ width: 1024, height: 900 });
 await installChildFixtures(page, ['ST001']);
 await gotoAfterSettling(page, '/child/exercise/story');
 const cards = page.getByRole('listitem');
 const firstName = await cards.first().getByRole('img').getAttribute('alt');
 const thirdName = await cards.nth(2).getByRole('img').getAttribute('alt');
 if (!firstName || !thirdName) throw new Error('故事卡片缺少描述');
 const from = await cards.first().getByRole('button', { name: /拖动/ }).boundingBox();
 const to = await cards.nth(2).getByRole('button', { name: /拖动/ }).boundingBox();
 if (!from || !to) throw new Error('拖动手柄不可见');
 await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
 await page.mouse.down();
 await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
 await page.mouse.up();
 await expect(cards.nth(2).getByRole('img')).toHaveAttribute('alt', firstName);
 await expect(cards.nth(1).getByRole('img')).toHaveAttribute('alt', thirdName);
 await cards.nth(2).getByRole('button', { name: /上移/ }).click();
 await expect(cards.nth(1).getByRole('img')).toHaveAttribute('alt', firstName);
});

test('桌面网格支持键盘移动到相邻列并播报位置', async ({page}) => {
 await page.setViewportSize({width:1024,height:900});
 await installChildFixtures(page, ['ST001']);
 await gotoAfterSettling(page, '/child/exercise/story');
 const cards = page.getByRole('listitem');
 const name = await cards.first().getByRole('img').getAttribute('alt');
 if (!name) throw new Error('故事卡片缺少描述');
 const handle = cards.first().getByRole('button',{name:/拖动/});
 await handle.focus(); await handle.press('Space'); await expect(handle).toHaveAttribute('aria-pressed','true');
 await page.keyboard.press('ArrowRight');
 await expect(page.getByRole('status').filter({hasText:'将移到第 2 张'})).toHaveCount(1);
 await page.keyboard.press('Space');
 await expect(cards.nth(1).getByRole('img')).toHaveAttribute('alt',name);
 await expect(page.getByRole('status').filter({hasText:`已将“${name}”移到第 2 张，共 4 张。`})).toHaveCount(1);
});
