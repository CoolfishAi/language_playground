import {test as base, expect, type Page} from '@playwright/test';
import { solveParentGate } from '../fixtures/parent-gate';
import {mkdirSync, readFileSync} from 'node:fs';
import {installChildFixtures} from '../fixtures/child/bundle';
import {startFixtureMediaServer, bindFixtureMedia, unbindFixtureMedia, type FixtureMediaServer} from '../fixtures/child/media-server';
import {parsePublishedBundle} from '../../src/lib/content/published-bundle';

const test=base.extend<{fixtureMedia:FixtureMediaServer}>({
 fixtureMedia:async({context},runFixture)=>{const server=await startFixtureMediaServer();bindFixtureMedia(context,server);try{await runFixture(server);}finally{unbindFixtureMedia(context);await server.close();}},
});
async function capture(page:Page,width:number,name:string):Promise<void>{
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 mkdirSync(`output/qa/figma/${width}`,{recursive:true});
 await page.screenshot({path:`output/qa/figma/${width}/${name}.png`,fullPage:true});
}
for(const width of [375,1024]) {
 test(`播放器播放生命周期的真实交互与截图 ${width}px`,async({page,fixtureMedia})=>{
  await page.setViewportSize({width,height:1024});
  // Keep the native test tone playing long enough to inspect it, then allow a real ended event.
  await page.addInitScript(()=>{const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){this.loop=true;window.addEventListener('end-fixture-loop',()=>{this.loop=false;},{once:true});return play.call(this);};});
  await installChildFixtures(page,['L001'],true);
  const release=fixtureMedia.hold('/fixture/tone.mp3');
  try{
   await page.goto('/child/exercise/listen');
   await expect(page.getByRole('button',{name:'播放音频',exact:true})).toBeVisible();await capture(page,width,'audio-idle');
   await page.getByRole('button',{name:'播放音频',exact:true}).click();
   await expect(page.getByRole('button',{name:'音频加载中'})).toBeDisabled();await capture(page,width,'audio-loading');release();
   await expect(page.getByRole('button',{name:'暂停音频'})).toBeVisible();await capture(page,width,'audio-playing');
   await page.getByRole('button',{name:'暂停音频'}).click();await expect(page.getByRole('button',{name:'继续播放音频'})).toBeVisible();await capture(page,width,'audio-paused');
   await page.getByRole('button',{name:'继续播放音频'}).click();await page.evaluate(()=>window.dispatchEvent(new Event('end-fixture-loop')));
   await expect(page.getByRole('button',{name:'重播音频'})).toBeVisible();await capture(page,width,'audio-ended');
  }finally{release();}
 });
 test(`音频失败可作答、缺失引用拒绝加载且可恢复，减少动态效果保留奖励 ${width}px`,async({page,fixtureMedia})=>{
  await page.setViewportSize({width,height:1024});await installChildFixtures(page,['L001'],true);fixtureMedia.corrupt('/fixture/tone.mp3');
  await page.goto('/child/exercise/listen');await page.getByRole('button',{name:'播放音频',exact:true}).click();
  await expect(page.getByText('声音暂时没播出来', { exact: true })).toBeVisible();await expect(page.getByRole('button',{name:'小猫'})).toBeEnabled();await capture(page,width,'audio-error');
  const bundle=parsePublishedBundle(await(await page.request.get('/content/published.json')).json());
  await page.route('**/content/published.json',route=>route.fulfill({json:{...bundle,manifest:{...bundle.manifest,audio:{}}}}));
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/child/exercise/L001?module=listen&new=1');
  // Production bundle validation rejects broken references before a playable task is exposed.
  await expect(page.getByRole('button',{name:'再试一次',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'小猫'})).toHaveCount(0);await capture(page,width,'audio-reference-missing');
  await installChildFixtures(page,['L001'],true);await page.getByRole('button',{name:'再试一次',exact:true}).click();
  await expect(page.getByRole('button',{name:'小猫'})).toBeEnabled();
  await page.getByRole('button',{name:'小狗',exact:true}).click();await expect(page.getByText('再试一次吧！', { exact: true })).toBeVisible();await capture(page,width,'reduced-motion-retry');
  await page.getByRole('button',{name:'再试一次',exact:true}).click();await page.getByRole('button',{name:'小猫',exact:true}).click();
  await expect(page.getByText('✓ 已选择')).toBeVisible();await expect(page.getByText('✓ 完成啦')).toHaveCount(0);await capture(page,width,'picture-selected');
  await page.getByRole('button',{name:'完成',exact:true}).click();await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();await expect(page.getByText('✓ 完成啦')).toBeVisible();
  expect(await page.getByRole('img', {name:'获得 1 颗星星'}).locator('span').first().evaluate(el=>getComputedStyle(el).animationName)).toBe('none');await capture(page,width,'reduced-motion-completed');
 });
 test(`准备中和加载失败可恢复，无题和关闭模块保持不同状态 ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:1024});let release=()=>{};const gate=new Promise<void>(resolve=>{release=resolve;});let unavailable=true;
  await page.route('**/content/published.json',async route=>{await gate;if(unavailable)await route.fulfill({status:503,body:'fixture offline'});else await route.fallback();});
  try{
   await page.goto('/child/exercise/L001?module=listen&new=1',{waitUntil:'domcontentloaded'});await expect(page.getByRole('status',{name:''}).filter({hasText:'正在准备游戏…'})).toBeVisible();await capture(page,width,'preparing');
   release();await expect(page.getByRole('button',{name:'再试一次'})).toBeVisible();await capture(page,width,'load-failure');
   unavailable=false;await page.getByRole('button',{name:'再试一次'}).click();await expect(page.getByRole('heading',{name:'请找到小猫'})).toBeVisible();
  }finally{release();}
  // Empty content is an isolated error-state fixture, not the actual production bank.
  const emptyRoute = (route: import('@playwright/test').Route) => route.fulfill({json:{version:1,questions:[],manifest:{version:1,images:{},audio:{},animations:{}}}});
  await page.route('**/content/published.json',emptyRoute);
  await page.goto('/child/module/listen');await expect(page.getByRole('heading',{name:'这里的游戏还在准备中'})).toBeVisible();await capture(page,width,'no-questions');
  await page.unroute('**/content/published.json',emptyRoute);
  await page.goto('/parent/gate?next=/parent/plan');await solveParentGate(page);await page.getByRole('button',{name:'进入家长模式'}).click();
  const moduleCard=page.locator('section').filter({has:page.getByRole('heading',{name:'听一听',exact:true})});await moduleCard.getByLabel('开启此模块').uncheck();await page.getByRole('button',{name:'保存听一听'}).click();await expect(page.getByText('已保存',{exact:true})).toBeVisible();
  await page.goto('/child/module/listen');await expect(page.getByRole('heading',{name:'这个游戏暂时休息'})).toBeVisible();await capture(page,width,'module-disabled');
 });
 test(`必需图片失败的视觉提示与原图重试 ${width}px`,async({page,fixtureMedia})=>{
  void fixtureMedia;
  await page.setViewportSize({width,height:1024});await installChildFixtures(page,['L001'],true);let available=false;
  await page.route('**/_next/image?**',route=>{const url=new URL(route.request().url());if(url.searchParams.get('url')!=='/assets/demo/l001-cat-gpt-v1.png')return route.continue();return available?route.fulfill({contentType:'image/png',body:readFileSync('public/assets/demo/l001-cat-gpt-v1.png')}):route.fulfill({contentType:'image/png',body:'fixture invalid image'});});
  await page.goto('/child/exercise/listen');await expect(page.getByText('图片暂时没显示，图片加载后再作答。', { exact: true })).toBeVisible();await expect(page.getByRole('button',{name:'小猫'})).toBeDisabled();await capture(page,width,'image-failure');
  available=true;await page.getByRole('button',{name:'重新加载图片'}).click();await expect(page.getByRole('button',{name:'小猫'})).toBeEnabled();await expect(page.getByText('图片暂时没显示，图片加载后再作答。', { exact: true })).toHaveCount(0);await capture(page,width,'image-recovered');
 });
}
