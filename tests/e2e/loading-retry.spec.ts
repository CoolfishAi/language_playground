import { expect, test as base } from '@playwright/test';
import { installChildFixtures } from '../fixtures/child/bundle';
import { startFixtureMediaServer, bindFixtureMedia, unbindFixtureMedia, type FixtureMediaServer } from '../fixtures/child/media-server';

const test = base.extend<{fixtureMedia: FixtureMediaServer}>({
 fixtureMedia: async ({context}, runFixture) => {
  const server = await startFixtureMediaServer();
  bindFixtureMedia(context, server);
  try { await runFixture(server); } finally { unbindFixtureMedia(context); await server.close(); }
 },
});

test('重新加载题库失败后可重试并保留训练进度', async ({page, fixtureMedia}) => {
 void fixtureMedia;
 await installChildFixtures(page, ['L001']);
 await page.goto('/child/exercise/listen');
 await page.getByRole('button', {name:'提示'}).click(); await page.getByRole('dialog',{name:'芽芽的小提示'}).getByRole('button',{name:'我再试试'}).click();
 await expect(page.getByLabel('小提示')).toBeVisible();
 const sessionUrl = page.url();
 let unavailable = true;
 await page.route('**/content/published.json', route => {
  if (unavailable) { unavailable = false; return route.fulfill({status:503, body:'unavailable'}); }
  return route.fallback();
 });
 await page.reload();
 await expect(page.getByRole('heading',{name:'暂时无法加载游戏'})).toBeVisible();
 await page.getByRole('button', {name:'再试一次'}).click();
 await expect(page.getByLabel('小提示')).toBeVisible();
 expect(page.url()).toBe(sessionUrl);
});
