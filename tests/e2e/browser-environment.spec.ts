import { expect, test } from '../fixtures/official-test';
import { parsePublishedBundle } from '../../src/lib/content/published-bundle';
import { writeFileSync } from 'node:fs';
import { release } from 'node:os';

test('记录实际浏览器环境并验证真实媒体 Range 响应', async ({ page, browser }, info) => {
 await page.goto('/child');
 const bundle = parsePublishedBundle(await (await page.request.get('/content/published.json')).json());
 const audio = Object.values(bundle.manifest.audio)[0];
 const image = Object.values(bundle.manifest.images)[0];
 const responses = [];
 for (const asset of [audio,image]) {
  const complete = await page.request.get(asset.src);
  const range = await page.request.get(asset.src,{headers:{Range:'bytes=0-15'}});
  expect(complete.status()).toBe(200);
  expect(range.status()).toBe(206);
  expect(range.headers()['content-range']).toBe(`bytes 0-15/${(await complete.body()).length}`);
  expect(await range.body()).toEqual((await complete.body()).subarray(0,16));
  expect(complete.headers()['content-type']).toMatch(asset===audio ? /^audio\/mpeg/ : /^image\/(png|jpeg)/);
  responses.push({src:asset.src,status:complete.status(),rangeStatus:range.status(),contentType:complete.headers()['content-type'],contentRange:range.headers()['content-range'],cacheControl:complete.headers()['cache-control']});
 }
 const environment = {
  project:info.project.name, browserType:browser.browserType().name(), browserVersion:browser.version(),
  runner:{platform:process.platform,release:release(),node:process.version},
  browser:await page.evaluate(()=>({userAgent:navigator.userAgent,platform:navigator.platform,mp3CanPlayType:document.createElement('audio').canPlayType('audio/mpeg')})),
  responses,
 };
 const path = info.outputPath('browser-environment.json');
 writeFileSync(path,JSON.stringify(environment,null,2)+'\n');
 await info.attach('browser-environment',{path,contentType:'application/json'});
});
