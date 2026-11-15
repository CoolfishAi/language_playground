import { mkdirSync } from 'node:fs';
import { expect, test } from '../fixtures/child/test';
import { installChildFixtures } from '../fixtures/child/bundle';

for (const width of [320, 375, 768, 1440]) {
 test(`统一视觉：欢迎区、模块层级和触摸目标 ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 1024 });
  await page.goto('/child');
  const heading = page.getByRole('heading', { name: '今天想玩什么？' });
  const artwork = page.locator('img[src*="welcome"]');
  const modules = page.getByRole('region', { name: '选择训练' });
  await expect(heading).toBeVisible();
  await expect(artwork).toBeVisible();
  const artBox = await artwork.boundingBox();
  const modulesBox = await modules.boundingBox();
  expect(artBox!.height).toBeGreaterThanOrEqual(144);
  expect(artBox!.y + artBox!.height).toBeLessThanOrEqual(modulesBox!.y);
  for (const name of ['听一听', '说一说', '讲故事']) {
   const link = page.getByRole('link', { name: new RegExp(name) });
   const box = await link.boundingBox();
   expect(box!.height).toBeGreaterThanOrEqual(48);
   expect(box!.width).toBeGreaterThanOrEqual(48);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  for (const image of await page.locator('main img').all()) {
   await image.scrollIntoViewIfNeeded();
   await expect.poll(() => image.evaluate(el => el instanceof HTMLImageElement && el.complete && el.naturalWidth > 0)).toBe(true);
  }
  await heading.scrollIntoViewIfNeeded();
  mkdirSync('output/playwright/unified-design', { recursive: true });
  await page.screenshot({ path: `output/playwright/unified-design/home-${width}.png`, fullPage: true });
 });
}

test('公共操作在儿童与家长页面使用同一套视觉 Token', async ({ page }) => {
 await installChildFixtures(page, ['L001']);
 await page.goto('/child/module/listen');
 const start = page.getByRole('button', { name: '开始新游戏 →' });
 await expect(start).toBeVisible();
 const appearance = await start.evaluate(el => {
  const style = getComputedStyle(el);
  const root = getComputedStyle(document.documentElement);
  return { shadow: style.boxShadow, token: root.getPropertyValue('--shadow-button').trim(), radius: style.borderRadius };
 });
 expect(appearance.token).not.toBe('');
 expect(appearance.shadow).not.toBe('none');
 await start.click();
 const audio = page.getByRole('button', { name: '播放音频', exact: true });
 await expect(audio).toHaveCSS('box-shadow', appearance.shadow);
 await expect(audio).toHaveCSS('border-radius', appearance.radius);
 await page.goto('/parent/gate');
 const confirm = page.getByRole('button', { name: '进入家长模式' });
 await expect(confirm).toHaveCSS('box-shadow', appearance.shadow);
 await expect(confirm).toHaveCSS('border-radius', appearance.radius);
 await page.emulateMedia({ reducedMotion: 'reduce' });
 await expect(confirm).toHaveCSS('transition-duration', '0s');
});
