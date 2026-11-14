import {startAt} from '../fixtures/official-course';
import { expect, test } from '../fixtures/official-test';
import { parsePublishedBundle } from '../../src/lib/content/published-bundle';

for(const width of [375,768]) test(`故事复述分镜加载前后按钮位置稳定，解码后可手动播放示范 ${width}px`,async({page},info)=>{
 await page.setViewportSize({width,height:1024});
 const bundle=parsePublishedBundle(await(await page.request.get('/content/published.json')).json());
 const story=bundle.questions.find(q=>q.type==='story_recall');
 if(!story || story.type!=='story_recall')throw new Error('Missing recall fixture');
 await startAt(page,story);
 let release=()=>{};const hold=new Promise<void>(resolve=>{release=resolve;});
 for(const card of story.cards)await page.route(`**${bundle.manifest.images[card.imageKey].src}`,async route=>{await hold;await route.continue();});
 await page.addInitScript(()=>{
  const play=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function(){this.addEventListener('playing',()=>{document.documentElement.dataset.playedSrc=this.currentSrc;},{once:true});return play.call(this);};
 });
 try {
  await page.reload({waitUntil:'domcontentloaded'});
  const button=page.getByRole('button',{name:'听示范故事',exact:true});await expect(button).toBeVisible();
  const before=await button.boundingBox();if(!before)throw new Error('No button bounds');
  release();
  for(const image of await page.locator('main img').all())await image.evaluate(async el=>{if(el instanceof HTMLImageElement)await el.decode();});
  const after=await button.boundingBox();if(!after)throw new Error('No button bounds');
  expect(after.y).toBeCloseTo(before.y,0);
  await page.screenshot({path:info.outputPath('recall-layout.png'),fullPage:true});
  await button.click();await expect(page.locator('html')).toHaveAttribute('data-played-src',new RegExp(story.modelAudioKey));
 } finally {release();}
});
