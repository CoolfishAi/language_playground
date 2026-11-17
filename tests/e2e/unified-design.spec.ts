import { mkdirSync } from 'node:fs';
import { expect, test } from '../fixtures/child/test';
import { installChildFixtures } from '../fixtures/child/bundle';

for (const width of [375, 700, 768, 1024]) {
 test(`新版首页保留区块节奏与完整说明 ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 1024 });
  await page.goto('/child');
  const heading = page.getByRole('heading', { name: '今天想玩什么？' });
  await expect(heading).toBeVisible();
  await expect(heading).toHaveCSS('font-size', width < 768 ? '28px' : '32px');
  const welcome = heading.locator('..').locator('..');
  const header = page.getByRole('link', { name: '家长入口', exact: true });
  const headerBox = await header.boundingBox();
  const welcomeBox = await welcome.boundingBox();
  expect(welcomeBox!.y - headerBox!.y - headerBox!.height).toBeCloseTo(24, 1);
  if (width >= 768) {
   for (const name of ['说一说', '讲故事']) {
    const description = page.getByRole('link', { name: new RegExp(name) }).locator('small');
    const lines = await description.evaluate(el => {
     const range = document.createRange(); range.selectNodeContents(el);
     return new Set(Array.from(range.getClientRects(), rect => Math.round(rect.y))).size;
    });
    expect(lines).toBe(1);
   }
  }
 });
}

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
  expect(artBox!.height).toBeGreaterThanOrEqual(72); // L9：320px 窄屏插画约 80px：插画高度随宽度等比缩放（max-height 上限不变）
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

test('700px 手机布局保留竖排语音与全宽操作', async ({ page }) => {
 await page.setViewportSize({ width: 700, height: 900 });
 await installChildFixtures(page, ['L001']);
 await page.goto('/child/module/listen');
 const all = await page.getByRole('button', { name: '全部主题' }).boundingBox();
 const topic = await page.getByRole('button', { name: '认识动物' }).boundingBox();
 expect(topic!.y).toBeGreaterThanOrEqual(all!.y + all!.height);
 await page.getByRole('button', { name: '开始新游戏 →' }).click();
 const play = await page.getByRole('button', { name: '播放音频', exact: true }).boundingBox();
 const replay = await page.getByRole('button', { name: '重听', exact: true }).boundingBox();
 expect(replay!.y).toBeGreaterThanOrEqual(play!.y + play!.height);
 expect(play!.width).toBeCloseTo(replay!.width, 1);
 const complete = await page.getByRole('button', { name: '完成', exact: true }).boundingBox();
 const images = await page.locator('[data-required-images]').boundingBox();
 expect(complete!.width).toBeCloseTo(images!.width, 1);
});
