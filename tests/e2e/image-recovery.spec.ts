import { readFileSync } from 'node:fs';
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

test('教学图片失败后持续阻止作答，重试失败可再次重试并在恢复后作答', async ({page, fixtureMedia}) => {
 void fixtureMedia;
 await installChildFixtures(page, ['L001'], true);
 const bytes = readFileSync('public/assets/demo/l001-cat-gpt-v1.png');
 let available = false;
 let requests = 0;
 await page.route('**/_next/image?**', async route => {
  const url = new URL(route.request().url());
  if (url.searchParams.get('url') !== '/assets/demo/l001-cat-gpt-v1.png') return route.continue();
  requests++;
  if (!available) return route.abort('failed');
  await route.fulfill({status:200, contentType:'image/png', headers:{'cache-control':'no-store'}, body:bytes});
 });
 await page.goto('/child/exercise/listen');
 const cat = page.getByRole('button', {name:'小猫',exact:true});
 const image = cat.locator('img');
 const warning = page.getByText('图片暂时没显示，图片加载后再作答。');
 await expect(warning).toBeVisible();
 await expect(image).toHaveAttribute('srcset', /_next\/image/);
 await expect(cat).toBeDisabled();
 const retry = page.getByRole('button', {name:'重新加载图片'});
 await image.evaluate(el => el.addEventListener('error', () => el.setAttribute('data-retry-error', 'true'), {once:true}));
 const before = requests;
 await retry.click();
 await expect.poll(() => requests).toBeGreaterThan(before);
 await expect(image).toHaveAttribute('data-retry-error', 'true');
 await expect(warning).toBeVisible();
 await expect(cat).toBeDisabled();
 available = true;
 const beforeRecovery = requests;
 await retry.click();
 await expect.poll(() => requests).toBeGreaterThan(beforeRecovery);
 await expect(warning).toBeHidden();
 await expect.poll(() => image.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
 await expect(cat).toBeEnabled();
 await cat.click();
 await expect(page.getByRole('button', {name:'完成'})).toBeEnabled();
});
