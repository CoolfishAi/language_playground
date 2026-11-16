import {test,expect,type Page,type TestInfo} from '@playwright/test';
import { solveParentGate } from '../fixtures/parent-gate';
import {mkdirSync} from 'node:fs';
import type {Exercise} from '../../src/types/exercise';
import {trainingModules} from '../../src/config/training-modules';
import {chooseParentOption} from '../fixtures/parent-select';
import {startRealUseHttp} from '../fixtures/real-use-http';

import {bank,gate,configure,ready,complete,exportData,chooseEmptyListenPlan} from '../fixtures/real-use-course';
const kinds:Exercise['type'][]=['picture_select','sequence_select','instruction_parent_confirm','picture_description','sentence_expansion','question_answer','dialogue','picture_order','story_recall'];
const errors=new WeakMap<Page,string[]>();
const networkFaults=new WeakSet<Page>();
test.beforeEach(({page})=>{const entries:string[]=[];errors.set(page,entries);page.on('pageerror',error=>entries.push(error.message));page.on('console',message=>{if(message.type()==='error')entries.push(message.text());});});
test.afterEach(({page})=>expect((errors.get(page)??[]).filter(message=>!networkFaults.has(page) || (!message.includes('net::ERR_FAILED') && !message.includes('503')))).toEqual([]));
async function capture(page:Page,info:TestInfo,name:string):Promise<void>{
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const folder=`output/functional/screens/${info.project.name}`;mkdirSync(folder,{recursive:true});await page.screenshot({path:`${folder}/${name}.png`,fullPage:true});
}
for(const kind of kinds)test(`真人路线：${kind}从计划到整场结算和历史`,async({page},info)=>{
 test.setTimeout(90_000);const representative=bank.questions.find(q=>q.type===kind);if(!representative)throw new Error(`No production exercise for ${kind}`);
 const questions=await configure(page,representative);expect(questions.length).toBeGreaterThan(0);await ready(page,questions[0]);await capture(page,info,`${kind}-start`);
 for(const question of questions)await complete(page,question);
 await expect(page.getByRole('heading',{name:'你完成啦！',exact:true})).toBeVisible();const resultUrl=page.url();await capture(page,info,`${kind}-result`);await page.reload();await expect(page).toHaveURL(resultUrl);await expect(page.getByRole('heading',{name:'你完成啦！',exact:true})).toBeVisible();
 await page.getByRole('link',{name:'返回首页',exact:true}).click();await expect(page.getByRole('status')).toContainText('今天完成 1 次');
 await gate(page,'/parent/history');for(const q of questions)await expect(page.getByText(`题目 ${q.id}`,{exact:true})).toBeVisible();await capture(page,info,`${kind}-history`);
 const backup=await exportData(page);expect(backup).toMatchObject({sessions:[expect.objectContaining({status:'completed',moduleId:representative.moduleId})],attempts:expect.arrayContaining(questions.map(q=>expect.objectContaining({exerciseId:q.id}))) });
});

test('真人路线：答错、提示、刷新、退出与继续后正确结算',async({page},info)=>{
 test.setTimeout(90_000);await page.goto('/');await page.getByRole('link',{name:/听一听/}).click();await page.getByRole('button',{name:'开始新游戏 →'}).click();const q=bank.questions.find(q=>q.id==='L001');if(!q || q.type!=='picture_select')throw new Error('Missing L001');await ready(page,q);
 await page.getByRole('button',{name:'小狗',exact:true}).click();await expect(page.getByRole('button',{name:'再试一次',exact:true})).toBeVisible();await capture(page,info,'retry-wrong');await page.getByRole('button',{name:'再试一次',exact:true}).click();
 await page.getByRole('button',{name:'提示',exact:true}).click();await page.getByRole('dialog',{name:'芽芽的小提示'}).getByRole('button',{name:'我再试试'}).click();await expect(page.getByText(q.hints[0].text,{exact:true})).toBeVisible();await page.reload();await expect(page.getByText(q.hints[0].text,{exact:true})).toBeVisible();
 await page.getByRole('link',{name:'← 返回',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'保存并退出',exact:true}).click();await page.getByRole('link',{name:/听一听/}).click();await expect(page.getByRole('link',{name:'继续上次游戏 →',exact:true})).toBeVisible();await page.getByRole('link',{name:'继续上次游戏 →',exact:true}).click();await expect(page.getByText(q.hints[0].text,{exact:true})).toBeVisible();await capture(page,info,'resumed');
 await page.getByRole('button',{name:'小猫',exact:true}).click();await page.getByRole('button',{name:'完成',exact:true}).click();await expect(page.getByRole('button',{name:'下一题'})).toBeVisible();
 const backup=await exportData(page);expect(backup).toMatchObject({attempts:[expect.objectContaining({exerciseId:'L001',hintCount:1,result:'prompted'})],rewards:[expect.objectContaining({stars:1})]});
});

test('真人路线：家长防误触、观察保存、导出、清除取消与清除后可重玩',async({page},info)=>{
 test.setTimeout(90_000);await page.goto('/');await page.getByRole('link',{name:'家长入口',exact:true}).click();await solveParentGate(page, { wrongFirst: true });await page.getByRole('button',{name:'进入家长模式'}).click();await expect(page.locator('main').getByRole('alert')).toContainText('答案不对');await solveParentGate(page);await page.getByRole('button',{name:'进入家长模式'}).click();
 await page.getByRole('link',{name:'家长观察',exact:true}).click();await page.getByLabel('具体表现和补充说明').fill('真人路线测试：主动邀请家人一起玩。');await chooseParentOption(page,page.getByRole('combobox',{name:'观察场景'}),'与小朋友交流');await page.getByRole('button',{name:'保存观察',exact:true}).click();await expect(page.getByRole('article')).toContainText('真人路线测试：主动邀请家人一起玩。');await page.reload();await expect(page.getByRole('article')).toContainText('与小朋友交流');await capture(page,info,'parent-observation');
 const backup=await exportData(page);expect(backup).toMatchObject({observations:[expect.objectContaining({note:'真人路线测试：主动邀请家人一起玩。'})]});
 await page.getByRole('button',{name:'清除本地数据',exact:true}).click();await page.getByRole('group',{name:'确认清除本地数据'}).getByRole('button',{name:'取消',exact:true}).click();await expect(page.getByRole('group',{name:'确认清除本地数据'})).toHaveCount(0);await expect(page.getByRole('button',{name:'清除本地数据',exact:true})).toBeFocused();
 await page.getByRole('button',{name:'清除本地数据',exact:true}).click();await page.getByRole('group',{name:'确认清除本地数据'}).getByRole('button',{name:'确认清除',exact:true}).click();await expect(page.getByRole('heading',{name:'今天想玩什么？'})).toBeVisible();await expect(page.getByRole('status')).toContainText('0 颗星星');await page.getByRole('link',{name:/听一听/}).click();await page.getByRole('button',{name:'开始新游戏 →'}).click();await expect(page.getByRole('heading',{name:'请找到小猫'})).toBeVisible();await capture(page,info,'clear-and-replay');
});

test('真人路线：计划关卡无题时回退可玩难度，关闭模块能经家长计划恢复',async({page},info)=>{
 test.setTimeout(60_000);await gate(page);await chooseEmptyListenPlan(page);await page.getByRole('button',{name:'保存听一听'}).click();await expect(page.getByText('已保存',{exact:true})).toBeVisible();await page.getByRole('link',{name:'返回儿童模式',exact:true}).click();await page.getByRole('link',{name:/听一听/}).click();await expect(page.getByRole('heading',{name:'这里的游戏还在准备中'})).toHaveCount(0);await expect(page.getByRole('button',{name:'开始新游戏 →'})).toBeEnabled();await page.getByRole('button',{name:'开始新游戏 →'}).click();await expect(page.getByRole('heading',{name:'请找到小猫'})).toBeVisible();await capture(page,info,'fallback-level');
 await page.goBack();await gate(page);await chooseParentOption(page,page.locator('#listen-difficulty'),'L1');const section=page.locator('section').filter({has:page.getByRole('heading',{name:'听一听',exact:true})});await section.getByRole('checkbox',{name:'开启此模块'}).uncheck();await page.getByRole('button',{name:'保存听一听'}).click();await expect(page.getByText('已保存',{exact:true})).toBeVisible();await page.getByRole('link',{name:'返回儿童模式',exact:true}).click();await page.getByRole('link',{name:/听一听/}).click();await expect(page.getByRole('heading',{name:'这个游戏暂时休息'})).toBeVisible();await capture(page,info,'disabled-module');
 await page.getByRole('link',{name:'请家长开启'}).click();await solveParentGate(page);await page.getByRole('button',{name:'进入家长模式'}).click();await section.getByRole('checkbox',{name:'开启此模块'}).check();await page.getByRole('button',{name:'保存听一听'}).click();await expect(page.getByText('已保存',{exact:true})).toBeVisible();await page.getByRole('link',{name:'返回儿童模式',exact:true}).click();await page.getByRole('link',{name:/听一听/}).click();await expect(page.getByRole('button',{name:'开始新游戏 →'})).toBeVisible();
});

test('真人路线：真实音频开始暂停重播，网络失败仍能答题',async({page,baseURL},info)=>{
 test.setTimeout(60_000);if(!baseURL)throw new Error('Missing production origin');const proxy=await startRealUseHttp(baseURL);
 try{
  await page.goto(proxy.origin+'/');await page.getByRole('link',{name:/听一听/}).click();await page.getByRole('button',{name:'开始新游戏 →'}).click();await page.getByRole('button',{name:'播放音频',exact:true}).click();await expect(page.getByRole('button',{name:'暂停音频',exact:true})).toBeVisible();await page.getByRole('button',{name:'暂停音频',exact:true}).click();await expect(page.getByRole('button',{name:'继续播放音频',exact:true})).toBeVisible();await page.getByRole('button',{name:'继续播放音频',exact:true}).click();await expect(page.getByRole('button',{name:'重播音频',exact:true})).toBeVisible();await capture(page,info,'real-audio-ended');
  const next=bank.questions.find(q=>q.id==='L002');if(!next)throw new Error('Missing next prompt');networkFaults.add(page);proxy.failAudio(bank.manifest.audio[next.prompt.audioKey].src);await page.getByRole('button',{name:'小猫',exact:true}).click();await page.getByRole('button',{name:'完成',exact:true}).click();await page.getByRole('button',{name:'下一题',exact:true}).click();await expect(page.getByRole('heading',{name:'请找到小狗',exact:true})).toBeVisible();await page.getByRole('button',{name:'播放音频',exact:true}).click();await expect.poll(()=>proxy.failures.length).toBeGreaterThan(0);await expect(page.getByText('可以重试，或请大人读题。')).toBeVisible({timeout:15_000});await capture(page,info,'audio-failed');await page.getByRole('button',{name:'小狗',exact:true}).click();await page.getByRole('button',{name:'完成',exact:true}).click();await expect(page.getByRole('button',{name:'下一题'})).toBeVisible();
 }finally{await page.close();await proxy.close();}
});

test('真人路线：题库断网后可以重试原入口',async({page},info)=>{
 await page.goto('/');networkFaults.add(page);await page.route('**/content/published.json',route=>route.abort());await page.getByRole('link',{name:/听一听/}).click();await expect(page.getByRole('heading',{name:'暂时无法加载游戏'})).toBeVisible();await capture(page,info,'load-failed');await page.unroute('**/content/published.json');await page.getByRole('button',{name:'再试一次',exact:true}).click();await expect(page.getByRole('button',{name:'开始新游戏 →'})).toBeVisible();await page.getByRole('button',{name:'开始新游戏 →'}).click();await expect(page.getByRole('heading',{name:'请找到小猫'})).toBeVisible();
});


test('真人路线：故事键盘和指针排序刷新后保持，跳过不发星',async({page},info)=>{
 test.setTimeout(60_000);const q=bank.questions.find(q=>q.type==='picture_order');if(!q || q.type!=='picture_order')throw new Error('Missing story');await configure(page,q);await ready(page,q);
 const cards=page.locator('[data-card-id]');const before=await cards.evaluateAll(items=>items.map(item=>item.getAttribute('data-card-id')));const handle=cards.first().getByRole('button',{name:/拖动/});await handle.focus();await page.keyboard.press('Space');await page.keyboard.press('ArrowDown');await page.keyboard.press('Space');await expect(cards.first()).not.toHaveAttribute('data-card-id',before[0]!);
 const keyboard=await cards.evaluateAll(items=>items.map(item=>item.getAttribute('data-card-id')));await page.reload();await ready(page,q);expect(await cards.evaluateAll(items=>items.map(item=>item.getAttribute('data-card-id')))).toEqual(keyboard);
 const firstHandle=cards.first().getByRole('button',{name:/拖动/});await firstHandle.evaluate(el=>el.scrollIntoView({block:'start',behavior:'auto'}));const a=await firstHandle.boundingBox();const b=await cards.nth(1).getByRole('button',{name:/拖动/}).boundingBox();if(!a || !b)throw new Error('Drag target missing');await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:15});await page.mouse.up();await expect(cards.first()).not.toHaveAttribute('data-card-id',keyboard[0]!);await capture(page,info,'story-pointer-keyboard');
 await page.getByRole('button',{name:'跳过',exact:true}).click();await page.getByRole('button',{name:'完成',exact:true}).click();await expect(page.getByRole('img', {name:'获得 0 颗星星'})).toBeVisible();const backup=await exportData(page);expect(backup).toMatchObject({attempts:[expect.objectContaining({result:'not_completed'})],rewards:[expect.objectContaining({stars:0})]});
});

test('真人路线：每个模块默认计划直接开玩，不依赖深层链接',async({page},info)=>{
 for(const id of ['listen','speak','story'] as const){await page.goto('/');await page.getByRole('link',{name:new RegExp(trainingModules[id].title)}).click();await page.getByRole('button',{name:'开始新游戏 →'}).click();await expect(page.getByRole('button',{name:'播放音频',exact:true})).toBeVisible();await capture(page,info,`default-${id}`);}
});


for(const moduleId of ['listen','speak'] as const)test(`真人路线：${moduleId}切换泛化模式后完成真实课程`,async({page},info)=>{
 test.setTimeout(60_000);const q=bank.questions.find(q=>q.moduleId===moduleId && q.mode==='generalization');if(!q)throw new Error('Missing generalization');const course=await configure(page,q);for(const item of course)await complete(page,item);await expect(page.getByRole('heading',{name:'你完成啦！'})).toBeVisible();await capture(page,info,`${moduleId}-generalization`);expect(await exportData(page)).toMatchObject({sessions:[expect.objectContaining({mode:'generalization',status:'completed'})]});
});

test('真人路线：保存失败答案保留，重试只记一次奖励',async({page},info)=>{
 await page.addInitScript(()=>{const original=IDBDatabase.prototype.transaction;Object.defineProperty(IDBDatabase.prototype,'transaction',{configurable:true,value:function(this:IDBDatabase,stores:string|string[],mode?:IDBTransactionMode,options?:IDBTransactionOptions){const names=typeof stores==='string'?[stores]:stores;if(this.name==='language-playground' && document.documentElement.dataset.qaSaveFailure==='yes' && mode==='readwrite' && names.includes('attempts'))throw new DOMException('Isolated QA write failure','UnknownError');return original.call(this,stores,mode,options);}});});
 await page.goto('/');await page.getByRole('link',{name:/听一听/}).click();await page.getByRole('button',{name:'开始新游戏 →'}).click();await page.getByRole('button',{name:'小猫',exact:true}).click();await page.evaluate(()=>{document.documentElement.dataset.qaSaveFailure='yes';});await page.getByRole('button',{name:'完成',exact:true}).click();const dialog=page.getByRole('dialog',{name:'保存未完成，答案已保留'});await expect(dialog).toBeVisible();await expect(page.getByRole('button',{name:'小猫',exact:true})).toHaveAttribute('aria-pressed','true');await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toHaveCount(0);await capture(page,info,'save-failed');
 await page.evaluate(()=>{document.documentElement.dataset.qaSaveFailure='no';});await dialog.getByRole('button',{name:'重试保存',exact:true}).click();await expect(dialog).toHaveCount(0);await expect(page.getByRole('button',{name:'下一题'})).toBeVisible();await page.reload();await expect(page.getByRole('button',{name:'下一题'})).toBeVisible();const backup=await exportData(page);expect(backup).toMatchObject({attempts:[expect.objectContaining({exerciseId:'L001'})],rewards:[expect.objectContaining({stars:1})]});
});

test('真人路线：必需图片失败阻止误答，恢复后可以继续',async({page},info)=>{
 networkFaults.add(page);const q=bank.questions.find(q=>q.id==='L001');if(!q || q.type!=='picture_select')throw new Error('Missing picture choice');const path=bank.manifest.images[q.options[0].imageKey].src;const pattern=(url:URL):boolean=>url.pathname===path || (url.pathname==='/_next/image' && url.searchParams.get('url')===path);
 await page.goto('/');await page.getByRole('link',{name:/听一听/}).click();await page.route(pattern,route=>route.abort());await page.getByRole('button',{name:'开始新游戏 →'}).click();await expect(page.getByText('图片暂时没显示，图片加载后再作答。', { exact: true })).toBeVisible();await expect(page.getByRole('button',{name:'小猫',exact:true})).toBeDisabled();await expect(page.getByRole('button',{name:'跳过',exact:true})).toBeEnabled();await capture(page,info,'required-image-failed');await page.unroute(pattern);await page.getByRole('button',{name:'重新加载图片',exact:true}).click();await expect(page.getByRole('button',{name:'小猫',exact:true})).toBeEnabled();await page.getByRole('button',{name:'小猫',exact:true}).click();await page.getByRole('button',{name:'完成',exact:true}).click();await expect(page.getByRole('button',{name:'下一题'})).toBeVisible();
});


test('真人路线：选择、结算与退出弹窗均保持可用宽度',async({page},info)=>{
 await page.goto('/');await page.getByRole('link',{name:/听一听/}).click();await page.getByRole('button',{name:'开始新游戏 →'}).click();const question=bank.questions.find(q=>q.id==='L001');if(!question)throw new Error('Missing L001');await ready(page,question);
 const root=page.locator('[data-required-images]');const measure=()=>root.evaluate(el=>{const r=el.getBoundingClientRect();return {x:r.x+scrollX,y:r.y+scrollY,width:r.width};});const before=await measure();expect(before.width).toBeGreaterThan(280);
 await page.getByRole('button',{name:'小猫',exact:true}).click();const selected=await measure();expect(selected.x).toBeCloseTo(before.x,1);expect(selected.y).toBeCloseTo(before.y,1);expect(selected.width).toBeCloseTo(before.width,1);await capture(page,info,'choice-layout');
 await page.getByRole('button',{name:'完成',exact:true}).click();await expect(page.getByRole('button',{name:'下一题'})).toBeVisible();const settled=await measure();expect(settled.x).toBeCloseTo(before.x,1);expect(settled.y).toBeCloseTo(before.y,1);expect(settled.width).toBeCloseTo(before.width,1);await capture(page,info,'settled-layout');
 await page.getByRole('link',{name:'← 返回',exact:true}).press('Enter');const dialog=page.getByRole('dialog',{name:'要休息一下吗？'});await expect(dialog).toBeVisible();expect((await root.boundingBox())?.width).toBeGreaterThan(280);expect((await dialog.boundingBox())?.width).toBeGreaterThan(280);await capture(page,info,'exit-layout');await dialog.getByRole('button',{name:'继续玩',exact:true}).click();await expect(dialog).toHaveCount(0);await expect(page.getByRole('link',{name:'← 返回',exact:true})).toBeFocused();
});
