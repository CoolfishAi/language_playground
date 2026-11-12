import { expect, test } from '../fixtures/child/test';
import { installChildFixtures } from '../fixtures/child/bundle';
import { mkdirSync } from 'node:fs';

for (const viewport of [{width:320,height:700},{width:375,height:812},{width:430,height:932},{width:768,height:1024},{width:1024,height:768},{width:1440,height:900}]) {
 test(`儿童首页和非空训练布局 ${viewport.width}x${viewport.height}`, async ({page, browserName}, info) => {
  await page.setViewportSize(viewport); await installChildFixtures(page, ['L001']); await page.goto('/child');
  mkdirSync('output/qa', {recursive:true});
  await page.screenshot({path:`output/qa/${browserName}-${viewport.width}x${viewport.height}-home.png`,fullPage:true});
  await expect(page.getByRole('link',{name:/听一听/})).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('link',{name:/听一听/}).click(); await page.getByRole('button',{name:'开始新游戏 →'}).click();
  await expect(page.getByRole('heading',{name:'请找到小猫'})).toBeVisible();
  await page.screenshot({path:`output/qa/${browserName}-${viewport.width}x${viewport.height}-exercise.png`,fullPage:true});
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const sizes = await page.locator('button:visible, a:visible').evaluateAll(nodes => nodes.map(node => {const r=node.getBoundingClientRect(); return {label:node.getAttribute('aria-label') || node.textContent?.trim(), width:r.width,height:r.height};}));
  await info.attach('touch-targets.json',{body:JSON.stringify(sizes,null,2),contentType:'application/json'});
  expect(sizes.filter(item => item.width < 48 || item.height < 48)).toEqual([]);
 });
}
