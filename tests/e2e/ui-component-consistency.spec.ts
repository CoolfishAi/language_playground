import {test,expect} from '../fixtures/child/test';
import { solveParentGate } from '../fixtures/parent-gate';
import {installChildFixtures} from '../fixtures/child/bundle';
import {gotoAfterSettling} from '../fixtures/settled-navigation';
import {mkdirSync} from 'node:fs';
import type {Locator} from '@playwright/test';

async function geometry(control:Locator):Promise<{width:number;height:number}>{
 const box=await control.boundingBox();expect(box).toBeTruthy();return {width:box!.width,height:box!.height};
}

test('语音按钮在加载、播放、暂停、结束时保持 Figma 尺寸',async({page,fixtureMedia})=>{
 // Keep the real synthetic tone playing until the pause state has been inspected.
 await page.addInitScript(()=>{const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){this.loop=true;window.addEventListener('finish-sizing-tone',()=>{this.loop=false;},{once:true});return play.call(this);};});
 await installChildFixtures(page,['L001']);
 await gotoAfterSettling(page,'/child/exercise/listen');
 const audio=page.locator('button[data-audio-state]');
 await expect(audio).toHaveAttribute('data-audio-state','idle');
 expect(await geometry(audio)).toEqual({width:240,height:64});
 await expect(audio).toHaveCSS('line-height','27px');
 const before=await geometry(audio);const release=fixtureMedia.hold('/fixture/tone.mp3');
 try{
  await audio.click();await expect(audio).toHaveAttribute('data-audio-state','loading');
  await expect(audio).toBeEnabled(); // M33：加载中可点击取消
  await expect(audio).toHaveCSS('opacity','1');expect(await geometry(audio)).toEqual(before);
 }finally{release();}
 await expect(audio).toHaveAttribute('data-audio-state','playing');expect(await geometry(audio)).toEqual(before);
 await audio.click();await expect(audio).toHaveAttribute('data-audio-state','paused');expect(await geometry(audio)).toEqual(before);
 await audio.click();await expect(audio).toHaveAttribute('data-audio-state','playing');
 await page.evaluate(()=>window.dispatchEvent(new Event('finish-sizing-tone')));
 await expect(audio).toHaveAttribute('data-audio-state','ended',{timeout:15000});expect(await geometry(audio)).toEqual(before);
});

test('按钮与图片卡片的悬停、焦点和选择状态保持布局',async({page})=>{
 await installChildFixtures(page,['L001']);await gotoAfterSettling(page,'/child/exercise/listen');
 const card=page.getByRole('button',{name:'小猫',exact:true});
 const before=await geometry(card);const border=await card.evaluate(el=>getComputedStyle(el).borderColor);
 await card.hover();await expect.poll(()=>card.evaluate(el=>getComputedStyle(el).borderColor)).not.toBe(border);expect(await geometry(card)).toEqual(before);
 await card.click();await expect(card).toHaveAttribute('aria-pressed','true');
 const complete=page.getByRole('button',{name:'完成',exact:true});
 await expect(complete).toHaveCSS('height','56px');await expect(complete).toHaveCSS('line-height','27px');await expect(complete).toHaveCSS('border-radius','18px');
 const size=await geometry(complete);await page.mouse.move(0,0);const color=await complete.evaluate(el=>getComputedStyle(el).backgroundColor);
 await complete.hover();await expect.poll(()=>complete.evaluate(el=>getComputedStyle(el).backgroundColor)).not.toBe(color);expect(await geometry(complete)).toEqual(size);
 await page.keyboard.press('Tab');await complete.focus();await expect(complete).toHaveCSS('outline-width','3px');
 await page.emulateMedia({reducedMotion:'reduce'});await expect(complete).toHaveCSS('transition-duration','0s');
});

for(const width of [320,640,767,768,1023,1440])test(`表单错误、导航、开关和弹窗尺寸 ${width}px`,async({page},info)=>{
 await page.setViewportSize({width,height:1024});
 await page.goto('/parent/gate?next=/parent/observation');const answer=page.locator('#answer');
 await solveParentGate(page, { wrongFirst: true });await page.getByRole('button',{name:'进入家长模式'}).click();
 await expect(answer).toHaveAttribute('aria-invalid','true');await expect(answer).toHaveCSS('border-color','rgb(145, 46, 46)');
 await expect(page.locator('main').getByRole('alert')).toContainText('答案不对');
 await solveParentGate(page);await page.getByRole('button',{name:'进入家长模式'}).click();
 await page.getByRole('button',{name:'保存观察'}).click();const note=page.getByLabel('具体表现和补充说明');
 await expect(note).toHaveAttribute('aria-invalid','true');await expect(note).toHaveCSS('border-color','rgb(145, 46, 46)');
 await note.fill('主动邀请家人一起讲故事。');await expect(note).not.toHaveAttribute('aria-invalid','true');
 await page.getByRole('link',{name:'训练计划',exact:true}).click();await expect(page.locator('#listen-difficulty')).toBeVisible();
 const toggle=page.getByLabel('开启此模块').first();
 const centers=await toggle.evaluate(el=>{const label=el.closest('label')!;const text=label.firstElementChild!.getBoundingClientRect();const control=el.parentElement!.getBoundingClientRect();return {text:text.y+text.height/2,control:control.y+control.height/2};});
 expect(centers.text).toBeCloseTo(centers.control,1);
 const controls=await page.locator('main a,main button,main input,main textarea').evaluateAll(els=>els.filter(el=>el.getClientRects().length).map(el=>{
  const target=el.matches('input[type=checkbox]')?el.closest('label')??el:el;const rect=target.getBoundingClientRect();return {name:el.getAttribute('aria-label')||el.textContent?.trim(),width:rect.width,height:rect.height};
 }));expect(controls.filter(c=>c.width<48||c.height<48)).toEqual([]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 mkdirSync('output/qa/ui-components',{recursive:true});await page.screenshot({path:`output/qa/ui-components/${info.project.name}-${width}-plan.png`,fullPage:true});
 await page.goto('/child/exercise/L001?module=listen&new=1');const trigger=page.getByRole('button',{name:'提示',exact:true});await trigger.focus();await trigger.press('Enter');
 const dialog=page.getByRole('dialog');await expect(dialog).toBeVisible();
 const box=await dialog.boundingBox();expect(box!.width).toBeLessThanOrEqual(Math.min(600,width-32));
 for(const button of await dialog.getByRole('button').all()){const rect=await geometry(button);expect(rect.width).toBeGreaterThanOrEqual(48);expect(rect.height).toBeGreaterThanOrEqual(56);}
 await page.screenshot({path:`output/qa/ui-components/${info.project.name}-${width}-hint.png`,fullPage:true});
 await dialog.getByRole('button',{name:'我再试试'}).click();await expect(page.getByRole('button',{name:'提示',exact:true})).toBeFocused();
});

for(const width of [320,375,640,767,768,1023,1440])test(`训练操作层级和区块间距 ${width}px`,async({page},info)=>{
 await page.setViewportSize({width,height:1024});await gotoAfterSettling(page,'/child/exercise/L001?module=listen&new=1');
 const audio=page.locator('button[data-audio-state]');const replay=page.getByRole('button',{name:'重听',exact:true});
 const audioBox=await audio.boundingBox();const replayBox=await replay.boundingBox();expect(audioBox!.height).toBe(64);expect(replayBox!.height).toBe(64);
 if(width>=768){expect(replayBox!.y).toBe(audioBox!.y);expect(replayBox!.x-audioBox!.x-audioBox!.width).toBe(12);}
 const hint=page.getByRole('button',{name:'提示',exact:true});const skip=page.getByRole('button',{name:'跳过',exact:true});
 await expect(hint).toHaveAttribute('data-variant','secondary');await expect(skip).toHaveAttribute('data-variant','tertiary');
 await hint.click();await page.getByRole('dialog').getByRole('button',{name:'我再试试'}).click();
 const panel=page.getByRole('region',{name:'小提示'});const choices=page.locator('[data-required-images]');
 const choiceBox=await choices.boundingBox();const panelBox=await panel.boundingBox();const hintBox=await hint.boundingBox();
 const actions=page.locator('[data-answer-actions]');const actionsBox=await actions.boundingBox();
 expect(Math.round(actionsBox!.y-choiceBox!.y-choiceBox!.height)).toBe(24);expect(Math.round(panelBox!.y-actionsBox!.y-actionsBox!.height)).toBe(24);
 expect(hintBox!.y).toBeGreaterThanOrEqual(actionsBox!.y);
 expect(await geometry(hint)).toEqual(await geometry(skip));
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 mkdirSync('output/qa/ui-components',{recursive:true});await page.screenshot({path:`output/qa/ui-components/${info.project.name}-${width}-exercise.png`,fullPage:true});
 await page.getByRole('button',{name:'小猫',exact:true}).click();await expect(page.getByRole('button',{name:'完成',exact:true})).toBeEnabled();
 for(const image of await choices.locator('img').all())await expect.poll(()=>image.evaluate(el=>el instanceof HTMLImageElement && el.complete && el.naturalWidth>0)).toBe(true);
 await page.screenshot({path:`output/qa/ui-components/${info.project.name}-${width}-selected.png`,fullPage:true});
 await page.getByRole('button',{name:'完成',exact:true}).click();await expect(page.getByRole('button',{name:'下一题',exact:true})).toBeEnabled();
 await page.screenshot({path:`output/qa/ui-components/${info.project.name}-${width}-completed.png`,fullPage:true});
});

for(const width of [320,640,767,768,1023,1440])test(`选择、重试和完成时图片与下方主操作不抖动 ${width}px`,async({page},info)=>{
 await page.setViewportSize({width,height:700});await installChildFixtures(page,['L001']);await gotoAfterSettling(page,'/child/exercise/listen');
 const cards=page.locator('[data-required-images]');
 const position=async(control:Locator)=>control.evaluate(el=>{const r=el.getBoundingClientRect();const precision=(value:number)=>Math.round(value*100)/100;return {x:precision(r.x+scrollX),y:precision(r.y+scrollY),width:precision(r.width),height:precision(r.height)};});
 const original=await position(cards);const correct=page.getByRole('button',{name:'小猫',exact:true});await correct.scrollIntoViewIfNeeded();const scroll=await page.evaluate(()=>scrollY);
 await correct.click();await expect(page.getByText('✓ 已选择')).toBeVisible();await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(scroll);
 await expect.poll(()=>position(cards)).toEqual(original);
 const primary=page.locator('button[data-training-action]');const button=await position(primary);expect(button.y).toBeCloseTo(original.y+original.height+24,2);
 await page.getByRole('button',{name:'完成',exact:true}).click();await expect(page.getByRole('button',{name:'下一题',exact:true})).toBeEnabled();
 await expect.poll(()=>position(cards)).toEqual(original);await expect.poll(()=>position(primary)).toEqual(button);
 await gotoAfterSettling(page,'/child/exercise/listen?new=1');await expect(page.getByRole('button',{name:'完成',exact:true})).toBeDisabled();
 const nextCards=await position(cards);const nextAction=await position(primary);
 await page.getByRole('button',{name:'小狗',exact:true}).click();await expect(page.getByRole('button',{name:'再试一次',exact:true})).toBeEnabled();
 await expect.poll(()=>position(cards)).toEqual(nextCards);await expect.poll(()=>position(primary)).toEqual(nextAction);
 await page.getByRole('button',{name:'再试一次',exact:true}).click();await expect(page.getByRole('button',{name:'完成',exact:true})).toBeDisabled();
 await expect.poll(()=>position(cards)).toEqual(nextCards);await expect.poll(()=>position(primary)).toEqual(nextAction);
 mkdirSync('output/qa/ui-components',{recursive:true});await page.screenshot({path:`output/qa/ui-components/${info.project.name}-${width}-stable-actions.png`,fullPage:true});
});

test('音频失败反馈从下方出现，不推移图片或主操作',async({page,fixtureMedia})=>{
 await installChildFixtures(page,['L001']);fixtureMedia.corrupt('/fixture/tone.mp3');await gotoAfterSettling(page,'/child/exercise/listen');
 const cards=page.locator('[data-required-images]');const before=await geometry(cards);const y=await cards.evaluate(el=>el.getBoundingClientRect().y+scrollY);
 await page.getByRole('button',{name:'播放音频',exact:true}).click();await expect(page.getByText('声音暂时没播出来', { exact: true })).toBeVisible();
 expect(await geometry(cards)).toEqual(before);expect(await cards.evaluate(el=>el.getBoundingClientRect().y+scrollY)).toBe(y);
});

test('已保存结果的图片迟到失败，下一题仍然可用',async({page})=>{
 await installChildFixtures(page,['L001']);await gotoAfterSettling(page,'/child/exercise/listen');
 const cat=page.getByRole('button',{name:'小猫',exact:true});await cat.click();await page.getByRole('button',{name:'完成',exact:true}).click();
 const next=page.getByRole('button',{name:'下一题',exact:true});await expect(next).toBeEnabled();
 await cat.locator('img').dispatchEvent('error');await expect(page.getByText('图片暂时没显示，图片加载后再作答。', { exact: true })).toBeVisible();await expect(next).toBeEnabled();
 await next.click();await expect(page.getByRole('heading',{name:'你完成啦！'})).toBeVisible();
});
