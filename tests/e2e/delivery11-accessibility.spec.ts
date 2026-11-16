import { expect, test } from '../fixtures/child/test';
import { installChildFixtures } from '../fixtures/child/bundle';

test('故事排序替代按钮键盘移动后仍可找到当前卡片', async ({page}) => {
 await installChildFixtures(page, ['ST001']);
 await page.goto('/child/exercise/story');
 const items = page.getByRole('listitem');
 await expect(items).toHaveCount(4);
 const cardName = await items.nth(1).getByRole('img').getAttribute('alt');
 if (!cardName) throw new Error('故事卡片缺少可访问名称');
 const up = page.getByRole('button', {name:`将${cardName}上移`});
 await up.focus();
 await expect(up).toBeFocused();
 await up.press('Enter');
 await expect(items.first().getByRole('img')).toHaveAttribute('alt', cardName);
 // 到达边界后，上移按钮会禁用；焦点应留在同一卡片的可用操作上。
 await expect(items.first().getByRole('button', {name:`将${cardName}下移`})).toBeFocused();
});

test('选择错误与完成反馈具有可读文字', async ({page}) => {
 await installChildFixtures(page, ['L001']);
 await page.goto('/child/exercise/listen');
 await page.getByRole('button', {name:'小狗'}).click();
 // 可见反馈与常驻 live region 双通道：视觉文本 + 读屏播报
 await expect(page.locator('p[class*="retryFeedback"]')).toBeVisible();
 await expect(page.getByRole('status')).toContainText('再试一次吧！');
 await page.getByRole('button', {name:'再试一次'}).click();
 await page.getByRole('button', {name:'小猫'}).click();
 await page.getByRole('button', {name:'完成'}).click();
 await expect(page.getByRole('status').filter({hasText:'你完成了这一题！'})).toBeVisible();
 await expect(page.locator('div[class*="success"]')).toContainText('你完成了这一题！');
});

for (const viewport of [{width:320,height:568}, {width:768,height:1024}]) {
 test(`${viewport.width}px 放大文字与减少动态效果下仍可操作`, async ({page}) => {
  await page.setViewportSize(viewport);
  await page.emulateMedia({reducedMotion:'reduce'});
  await installChildFixtures(page, ['L001']);
  await page.goto('/child/exercise/listen');
  await page.addStyleTag({content:'html { font-size: 200% !important; }'});
  await expect(page.getByRole('heading', {name:'请找到小猫'})).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const audio = page.getByRole('button', {name:'播放音频'});
  const box = await audio.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width).toBeGreaterThanOrEqual(48);
  expect(box!.height).toBeGreaterThanOrEqual(48);
  await page.getByRole('button', {name:'小猫'}).click();
  await page.getByRole('button', {name:'完成'}).click();
  const star = page.getByRole('img', {name:'获得 1 颗星星'}).locator('span').first();
  expect(await star.evaluate(el => getComputedStyle(el).animationName)).toBe('none');
 });
}
