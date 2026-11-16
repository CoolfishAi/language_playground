import { expect, test } from '../fixtures/child/test';
import { solveParentGate } from '../fixtures/parent-gate';
import { installChildFixtures } from '../fixtures/child/bundle';
import type { Page } from '@playwright/test';
import {fixtureMediaFor,type FixtureMediaServer} from '../fixtures/child/media-server';

async function prepare(page:Page):Promise<FixtureMediaServer> {
 const media=fixtureMediaFor(page);
 await page.addInitScript((encouragementUrl:string) => {
  const originalFetch=window.fetch;
  window.fetch=async (...args) => {
   const response=await originalFetch(...args); const input=args[0];
   const url=typeof input==='string'?input:input instanceof URL?input.href:input.url;
   if(!url.includes('/content/published.json')) return response;
   const bundle=await response.json(); bundle.manifest.audio['common.encourage.v1'].src=encouragementUrl;
   return new Response(JSON.stringify(bundle),{status:response.status,headers:{'Content-Type':'application/json'}});
  };
  const play=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function() {
   this.addEventListener('playing',()=>{if(!this.currentSrc.endsWith('/fixture/encouragement.mp3'))return;
    const request=indexedDB.open('language-playground'); request.onsuccess=()=>{const db=request.result;const get=db.transaction('attempts').objectStore('attempts').getAll();get.onsuccess=()=>{document.documentElement.dataset.encouragement=JSON.stringify(get.result.map((row:{result:string;stars:number})=>({result:row.result,stars:row.stars})));db.close();};};
   },{once:true});
   return play.call(this);
  };
 },media.url('/fixture/encouragement.mp3'));
 await installChildFixtures(page,['L001']);
 return media;
}

test('独立完成落库后播放鼓励语，刷新不重播', async ({page},info) => {
 const media=await prepare(page); const requests=()=>media.requests.filter(path=>path==='/fixture/encouragement.mp3');
 await page.goto('/child/exercise/listen'); await page.getByRole('button',{name:'小猫'}).click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible(); await page.screenshot({path:`output/qa/${info.project.name}-encouragement-feedback.png`,fullPage:true});
 await expect(page.locator('html')).toHaveAttribute('data-encouragement',JSON.stringify([{result:'independent',stars:1}]));
 expect(requests().length).toBeGreaterThan(0); const count=requests().length;
 await page.reload(); await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible(); await page.waitForTimeout(1000);
 expect(requests()).toHaveLength(count); await expect(page.locator('html')).not.toHaveAttribute('data-encouragement',/.+/);
});

test('音量为零时独立完成不播放鼓励语', async ({page}) => {
 const media=await prepare(page); const requests=()=>media.requests.filter(path=>path==='/fixture/encouragement.mp3');
 await page.goto('/parent/settings'); await solveParentGate(page); await page.getByRole('button',{name:'进入家长模式'}).click();
 await page.getByLabel(/音量/).fill('0'); await page.getByRole('button',{name:'保存设置'}).click(); await expect(page.getByText('设置已保存')).toBeVisible();
 await page.goto('/child/exercise/listen'); await page.getByRole('button',{name:'小猫'}).click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible(); await page.waitForTimeout(1000); expect(requests()).toEqual([]);
});
