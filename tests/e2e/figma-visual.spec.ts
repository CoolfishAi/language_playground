import { test, expect } from '@playwright/test';
import { solveParentGate } from '../fixtures/parent-gate';
import { mkdirSync } from 'node:fs';
import { parsePublishedBundle } from '../../src/lib/content/published-bundle';
for (const {width,height} of [{width:320,height:700},{width:360,height:800},{width:375,height:1024},{width:430,height:932},{width:640,height:900},{width:700,height:900},{width:767,height:1024},{width:768,height:1024},{width:800,height:900},{width:1023,height:768},{width:1024,height:768},{width:1440,height:900}]) test(`Figma 页面与组件逐屏证据 ${width}x${height}`,async({page})=>{
 // This case visits all nine exercise types plus child and parent screens.
 test.slow();
 await page.setViewportSize({width,height});
 const bundle=parsePublishedBundle(await(await page.request.get('/content/published.json')).json());
 const root=`output/qa/figma/${width}`;mkdirSync(root,{recursive:true});
 const capture=async(name:string):Promise<void>=>{
  // Mobile navigation hides the desktop mascot; a hidden lazy image has no decode request.
  for(const img of await page.locator('main img').all()) if(await img.isVisible()){await img.scrollIntoViewIfNeeded();await expect.poll(()=>img.evaluate(el=>el instanceof HTMLImageElement && el.complete && el.naturalWidth>0),{timeout:15000,message:`图片未解码：${await img.getAttribute('src')}`}).toBe(true);}
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:`${root}/${name}.png`,fullPage:true});
 };
 await page.goto('/child');await expect(page.getByRole('heading',{name:'今天想玩什么？'})).toBeVisible();await capture('home');
 for(const moduleId of ['listen','speak','story']){await page.goto(`/child/module/${moduleId}`);await expect(page.getByRole('button',{name:'开始新游戏 →'})).toBeVisible();await capture(`module-${moduleId}`);}
 for(const type of ['picture_select','sequence_select','instruction_parent_confirm','picture_description','sentence_expansion','question_answer','dialogue','picture_order','story_recall']){
  const q=bundle.questions.find(q=>q.type===type);if(!q)throw new Error(`Missing ${type}`);
  await page.route('**/content/published.json',route=>route.fulfill({json:{...bundle,questions:[{...q,difficulty:q.moduleId==='story'?2:1}]}}));
  await page.goto(`/child/exercise/${q.moduleId}?new=1`);await expect(page.getByRole('heading',{name:q.prompt.text,exact:true})).toBeVisible();await capture(type);
  if(q.type==='dialogue'){
   if(width>=768){const next=await page.getByRole('button',{name:'下一回合',exact:true}).boundingBox();const hint=await page.getByRole('button',{name:'提示',exact:true}).boundingBox();expect(next!.y).toBeCloseTo(hint!.y,1);}
   for(let turn=1;turn<q.dialogueTurns.length;turn++)await page.getByRole('button',{name:'下一回合',exact:true}).click();
  }
  if(q.type==='picture_order'){
   if(width>=768){const order=await page.getByRole('button',{name:'排好了',exact:true}).boundingBox();const hint=await page.getByRole('button',{name:'提示',exact:true}).boundingBox();expect(order!.y).toBeCloseTo(hint!.y,1);}
   const target=q.orderRule.kind==='accepted_sequences'?q.orderRule.sequences[0]:q.cards.map(card=>card.id);
   for(let index=0;index<target.length;index++){
    const card=page.locator(`[data-card-id="${target[index]}"]`);
    while(await card.evaluate(el=>Array.from(el.parentElement!.children).indexOf(el))>index)await card.getByRole('button',{name:/上移/}).click();
   }
   await page.getByRole('button',{name:'排好了',exact:true}).click();
   if(q.orderRule.kind==='parent_review')await page.getByRole('button',{name:'独立完成',exact:true}).click();
  }
  const done=page.getByRole('button',{name:/^我[说讲做]好了$/});if(q.type==='picture_order'||q.type==='dialogue')await expect(done).toBeVisible();if(await done.count()){const box=await done.boundingBox();if(width<=767){const group=await page.locator('[data-required-images]').boundingBox();expect(box!.width).toBeCloseTo(group!.width,1);}if(width>=768 && q.type!=='picture_order'){const hint=await page.getByRole('button',{name:'提示',exact:true}).boundingBox();const skip=await page.getByRole('button',{name:'跳过',exact:true}).boundingBox();expect(box!.y).toBeCloseTo(hint!.y,1);expect(hint!.x).toBeGreaterThanOrEqual(box!.x+box!.width);expect(hint!.width).toBeCloseTo(skip!.width,1);if(width>=1024)expect(hint!.width).toBeGreaterThan(200);}await done.click();await capture(`${type}-parent-confirm`);}
  if(q.type==='picture_select'){
   await page.getByRole('button',{name:'提示',exact:true}).click();await expect(page.getByRole('dialog')).toBeVisible();await capture('hint-dialog');await page.getByRole('button',{name:'我再试试'}).click();
   await page.getByRole('link',{name:'← 返回',exact:true}).click();await expect(page.getByRole('dialog')).toBeVisible();await capture('exit-dialog');await page.getByRole('button',{name:'继续玩'}).click();
   const accepted=q.options.find(option=>q.acceptedOptionIds.includes(option.id));if(!accepted)throw new Error('Missing accepted option');
   await page.getByRole('button',{name:accepted.label,exact:true}).click();await page.getByRole('button',{name:'完成',exact:true}).click();await page.getByRole('button',{name:'下一题',exact:true}).click();
   await expect(page.getByRole('heading',{name:'你完成啦！'})).toBeVisible();await capture('result');
  }
 }
 await page.goto('/parent/gate');await expect(page.locator('label',{hasText:'= ?'})).toBeVisible();await capture('parent-gate');
 await solveParentGate(page);await page.getByRole('button',{name:'进入家长模式'}).click();
 await expect(page).toHaveURL(url=>url.pathname.replace(/\/$/,'')==='/parent');
 await expect(page.getByRole('navigation',{name:'家长中心导航'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'今日概览',exact:true})).toBeVisible();
 if(width===320){
  const durationLine=await page.locator('article p').first().evaluate(el=>{
   const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let text:Node|null;
   do{text=walker.nextNode();}while(text && !text.textContent?.includes('分钟'));
   if(!text)return false;const match=text.textContent?.match(/\d+(?:\.\d+)?\s*分钟/);if(!match || match.index===undefined)return false;
   const range=document.createRange();range.setStart(text,match.index);range.setEnd(text,match.index+match[0].length);
   return range.getClientRects().length===1;
  });
  expect(durationLine).toBe(true);
 }
 await capture('parent-overview');
 for(const [path,heading] of [['/plan','训练计划'],['/history','训练历史'],['/observation','家长观察'],['/settings','设置']]){
  await page.goto(`/parent${path}`);
  await expect(page.getByRole('navigation',{name:'家长中心导航'})).toBeVisible();
  // The shell appears before IndexedDB resolves. Capture the loaded view, not
  // its temporary illustration, which can disappear between image operations.
  await expect(page.getByRole('heading',{name:heading,exact:true})).toBeVisible();
  await capture(`parent-${path.slice(1)}`);
 }
});
