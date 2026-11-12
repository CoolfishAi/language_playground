import { devices } from '@playwright/test';
import { expect, test } from '../fixtures/child/test';
import { mkdirSync } from 'node:fs';
import { installChildFixtures } from '../fixtures/child/bundle';
for (const [name, viewport] of [['手机', devices['iPhone 13'].viewport],['平板', devices['iPad (gen 7)'].viewport]] as const) {
 test(`${name}首页和模块不横向溢出`, async ({page}) => {
  await page.setViewportSize(viewport); await installChildFixtures(page); await page.goto('/child');
  await expect(page.getByRole('link',{name:/听一听/})).toBeVisible();
  mkdirSync('output/playwright', {recursive:true}); await page.screenshot({path:`output/playwright/child-${name}.png`,fullPage:true});
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole('link',{name:/听一听/}).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole('button',{name:'开始新游戏 →'}).click();
  await expect(page.getByRole('heading',{name:'请找到小猫'})).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({path:`output/playwright/exercise-${name}.png`,fullPage:true});
 });
}
