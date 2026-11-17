import {chooseParentOption} from '../fixtures/parent-select';
import { solveParentGate } from '../fixtures/parent-gate';
import {chooseEmptyListenPlan} from '../fixtures/real-use-course';
import {test,expect,type Page} from '@playwright/test';
import {mkdirSync} from 'node:fs';

const errors=new WeakMap<Page,string[]>();
const engines=new WeakMap<Page,string>();
test.beforeEach(({page},testInfo)=>{engines.set(page,testInfo.project.name);const entries:string[]=[];errors.set(page,entries);page.on('pageerror',error=>entries.push(error.message));page.on('console',message=>{if(message.type()==='error')entries.push(message.text());});});
test.afterEach(({page})=>{expect(errors.get(page)).toEqual([]);});

async function installFailures(page:Page):Promise<void>{
 await page.addInitScript(()=>{
  const transaction=IDBDatabase.prototype.transaction;
  Object.defineProperty(IDBDatabase.prototype,'transaction',{configurable:true,value:function(this:IDBDatabase,stores:string|string[],mode?:IDBTransactionMode,options?:IDBTransactionOptions){
   const names=typeof stores==='string'?[stores]:stores;const failure=document.documentElement.dataset.parentFailure;
   if(this.name==='language-playground' && ((failure==='plan' && mode==='readwrite' && names.length===1 && names.includes('settings')) || (failure==='observation' && mode==='readwrite' && names.includes('observations')) || (failure==='export' && mode!=='readwrite' && names.includes('sessions') && names.includes('children')) || (failure==='clear' && mode==='readwrite' && names.includes('sessions')) || (failure==='history' && mode!=='readwrite' && names.includes('sessions'))))throw new DOMException('Expected isolated parent fixture failure','UnknownError');
   return transaction.call(this,stores,mode,options);
  }});
 });
}
async function fail(page:Page,kind:string):Promise<void>{await page.evaluate(value=>{document.documentElement.dataset.parentFailure=value;},kind);}
/** A real concurrent IndexedDB transaction delays the repository without replacing app code. */
async function holdStorage(page:Page):Promise<void>{
 await page.evaluate(()=>new Promise<void>((resolve,reject)=>{
  const open=indexedDB.open('language-playground');open.onerror=()=>reject(open.error);open.onsuccess=()=>{
   const db=open.result;const tx=db.transaction('settings','readwrite');const store=tx.objectStore('settings');let holding=true;
   document.addEventListener('release-parent-storage',()=>{holding=false;},{once:true});tx.oncomplete=()=>db.close();
   const keepAlive=()=>{const request=store.get('__generation');request.onsuccess=()=>{if(holding)keepAlive();};};keepAlive();resolve();
  };
 }));
}
async function release(page:Page):Promise<void>{await page.evaluate(()=>document.dispatchEvent(new Event('release-parent-storage')));}
async function capture(page:Page,width:number,name:string):Promise<void>{
 for(const image of await page.locator('main img').all())if(await image.isVisible()){
  await image.scrollIntoViewIfNeeded();
  await expect.poll(()=>image.evaluate(el=>el instanceof HTMLImageElement && el.complete && el.naturalWidth>0)).toBe(true);
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const nav=page.getByRole('navigation',{name:'家长中心导航'});if(await nav.count())expect(await nav.getByRole('link').evaluateAll(links=>links.every(link=>{const rect=link.getBoundingClientRect();return rect.left>=0 && rect.right<=innerWidth && rect.width>=48 && rect.height>=48;}))).toBe(true);
 const directory=`output/qa/parent-states/${engines.get(page)}/${width}`;
 mkdirSync(directory,{recursive:true});await page.screenshot({path:`${directory}/${name}.png`,fullPage:true});
}
async function enter(page:Page,path:string):Promise<void>{
 await page.goto(`/parent/gate?next=/parent/${path}`);await solveParentGate(page);await page.getByRole('button',{name:'进入家长模式'}).click();
 await expect(page.getByRole('navigation',{name:'家长中心导航'})).toBeVisible();
}
for(const width of [320,360,375,430,768,1024,1440]){
 test(`家长入口与计划状态逐屏 ${width}px`,async({page})=>{
  test.setTimeout(90_000); // 逐屏视觉：多步导航+截图，并发下 30s 不足
  await page.setViewportSize({width,height:1024});await installFailures(page);
  await page.goto('/parent/gate?next=/parent/plan');await solveParentGate(page, { wrongFirst: true });await page.getByRole('button',{name:'进入家长模式'}).click();await expect(page.locator('main').getByRole('alert')).toContainText('答案不对');await capture(page,width,'gate-invalid');
  await solveParentGate(page);await capture(page,width,'gate-filled');await page.getByRole('button',{name:'进入家长模式'}).click();
  if(width<768){const save=page.getByRole('button',{name:'保存时间'});const box=await save.boundingBox();const group=await save.locator('..').boundingBox();expect(box!.width).toBeCloseTo(group!.width,1);}
  for(const level of ['1','2','3','4','5']){await chooseParentOption(page,page.locator('#listen-difficulty'),`L${level}`);await capture(page,width,`plan-L${level}`);}
  await chooseEmptyListenPlan(page);
  await holdStorage(page);try{await page.getByRole('button',{name:'保存听一听'}).click();await expect(page.getByRole('button',{name:'正在保存…'})).toBeDisabled();await expect(page.getByRole('button',{name:'保存说一说'})).toBeDisabled();await capture(page,width,'plan-saving');}finally{await release(page);}
  await expect(page.getByRole('status').filter({hasText:'已保存'})).toBeVisible();await capture(page,width,'plan-saved');
  await page.goto('/child/module/listen');// 2026-11-16 口径：空计划回退可玩难度，模块页可玩而非空态
  await expect(page.getByRole('button',{name:'开始新游戏 →'})).toBeEnabled();await capture(page,width,'module-empty');
  await page.goto('/parent/plan');const listen=page.locator('section').filter({has:page.getByRole('heading',{name:'听一听',exact:true})});await listen.getByLabel('开启此模块').uncheck();await page.getByRole('button',{name:'保存听一听'}).click();await expect(page.getByText('已保存',{exact:true})).toBeVisible();
  await page.goto('/child/module/listen');await expect(page.getByRole('heading',{name:'这个游戏暂时休息'})).toBeVisible();await capture(page,width,'module-disabled');
  await page.goto('/parent/plan');await page.locator('section').filter({has:page.getByRole('heading',{name:'听一听',exact:true})}).getByLabel('开启此模块').check();await page.getByRole('button',{name:'保存听一听'}).click();await expect(page.getByText('已保存',{exact:true})).toBeVisible();
  await page.getByLabel('每日训练时间（分钟）').fill('15');await page.getByRole('button',{name:'保存时间'}).click();await expect(page.getByText('每日时间已保存',{exact:true})).toBeVisible();await capture(page,width,'daily-saved');
  await chooseParentOption(page,page.locator('#listen-difficulty'),'L4');await fail(page,'plan');await page.getByRole('button',{name:'保存听一听'}).click();await expect(page.getByText('保存失败，请重试。')).toBeVisible();await expect(page.locator('#listen-difficulty')).toHaveText('L4　⌄');await capture(page,width,'plan-failed');
  await fail(page,'');await page.getByRole('button',{name:'重试保存'}).click();await expect(page.getByText('已保存',{exact:true})).toBeVisible();await capture(page,width,'plan-retried');
 });
 test(`家长观察保存状态逐屏 ${width}px`,async({page})=>{
  test.setTimeout(90_000); // 逐屏视觉：多步导航+截图，并发下 30s 不足
  await page.setViewportSize({width,height:1024});await installFailures(page);await enter(page,'observation');
  await page.getByRole('button',{name:'保存观察'}).click();await expect(page.locator('main').getByRole('alert')).toContainText('请填写具体观察');await capture(page,width,'observation-invalid');
  const note=page.getByLabel('具体表现和补充说明');await note.fill('测试观察：主动说起今天的游戏。');await capture(page,width,'observation-filled');
  await holdStorage(page);try{await page.getByRole('button',{name:'保存观察'}).click();await expect(page.getByRole('button',{name:'正在保存…'})).toBeDisabled();await expect(note).toHaveValue('测试观察：主动说起今天的游戏。');await capture(page,width,'observation-saving');}finally{await release(page);}
  await expect(page.getByRole('article').getByText('测试观察：主动说起今天的游戏。')).toBeVisible();await capture(page,width,'observation-saved');
  await note.fill('测试观察：想邀请朋友一起玩。');await fail(page,'observation');await page.getByRole('button',{name:'保存观察'}).click();await expect(page.locator('main').getByRole('alert')).toContainText('保存失败');await capture(page,width,'observation-failed');
  await fail(page,'');await page.getByRole('button',{name:'保存观察'}).click();await expect(page.getByRole('article')).toHaveCount(2);await capture(page,width,'observation-retried');
 });
 test(`家长设置导出与清除状态逐屏 ${width}px`,async({page})=>{
  test.setTimeout(60_000); // 1440px 全页截图 12+ 次 + 下载事件，30s 偶发不足
  await page.setViewportSize({width,height:1024});await installFailures(page);await enter(page,'settings');await expect(page.getByRole('button',{name:'保存设置'})).toBeEnabled();
  if(width<768){const exportButton=page.getByRole('button',{name:'导出 JSON'});const box=await exportButton.boundingBox();const group=await exportButton.locator('..').boundingBox();const clear=await page.getByRole('button',{name:'清除本地数据'}).boundingBox();expect(box!.width).toBeCloseTo(group!.width,1);expect(clear!.y).toBeGreaterThanOrEqual(box!.y+box!.height);}
  await holdStorage(page);try{await page.getByRole('button',{name:'保存设置'}).click();await expect(page.getByRole('button',{name:'正在保存…'})).toBeDisabled();await capture(page,width,'settings-saving');}finally{await release(page);}
  await expect(page.getByText('设置已保存')).toBeVisible();await capture(page,width,'settings-saved');
  await page.getByLabel('每日训练时间（分钟）').fill('15');await fail(page,'plan');await page.getByRole('button',{name:'保存设置'}).click();
  await expect(page.locator('main').getByRole('alert')).toContainText('保存失败');await expect(page.getByLabel('每日训练时间（分钟）')).toHaveValue('15');await capture(page,width,'settings-failed');
  await fail(page,'');await page.getByRole('button',{name:'保存设置'}).click();await expect(page.getByText('设置已保存')).toBeVisible();await capture(page,width,'settings-retried');
  await fail(page,'export');await page.getByRole('button',{name:'导出 JSON'}).click();await expect(page.locator('main').getByRole('alert')).toContainText('导出失败');await capture(page,width,'export-failed');await fail(page,'');
  const download=page.waitForEvent('download');await holdStorage(page);try{await page.getByRole('button',{name:'重试导出'}).click();await expect(page.getByRole('button',{name:'正在导出…'})).toBeDisabled();await capture(page,width,'export-pending');}finally{await release(page);}
  expect((await download).suggestedFilename()).toMatch(/language-playground-backup-\d{4}-\d{2}-\d{2}T[\d-]+\.json/);await expect(page.getByText('已导出本地数据')).toBeVisible();await capture(page,width,'export-saved');
  await page.getByRole('button',{name:'清除本地数据'}).click();const confirmation=page.getByRole('group',{name:'确认清除本地数据'});await capture(page,width,'clear-confirmation');
  const confirmationBox=await confirmation.boundingBox();const settingsBox=await page.getByRole('button',{name:'保存设置'}).locator('..').boundingBox();
  expect(confirmationBox).toBeTruthy();expect(settingsBox).toBeTruthy();expect(Math.abs(confirmationBox!.width-settingsBox!.width)).toBeLessThan(2);
  await confirmation.getByRole('button',{name:'取消'}).click();await expect(confirmation).toHaveCount(0);await expect(page.getByRole('button',{name:'清除本地数据'})).toBeFocused();await capture(page,width,'clear-cancelled');
  await page.getByRole('button',{name:'清除本地数据'}).click();
  await fail(page,'clear');await confirmation.getByRole('button',{name:'确认清除',exact:true}).click();await expect(confirmation.getByRole('alert')).toContainText('清除失败');await expect(confirmation.getByRole('button',{name:'重试清除'})).toBeEnabled();await capture(page,width,'clear-failed');
  await fail(page,'');await holdStorage(page);try{await confirmation.getByRole('button',{name:'重试清除'}).click();await expect(confirmation.getByRole('button',{name:'正在清除…'})).toBeDisabled();await expect(confirmation.getByRole('button',{name:'取消'})).toBeDisabled();await capture(page,width,'clear-pending');}finally{await release(page);}
  await expect(page.getByRole('heading',{name:'今天想玩什么？'})).toBeVisible();await capture(page,width,'clear-completed');await page.goto('/parent');await expect(page.getByRole('heading',{name:'家长确认'})).toBeVisible();
 });
 test(`家长历史读取状态逐屏 ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:1024});await installFailures(page);await enter(page,'settings');await expect(page.getByRole('button',{name:'保存设置'})).toBeVisible();
  await holdStorage(page);try{await page.getByRole('navigation',{name:'家长中心导航'}).getByRole('link',{name:'训练历史'}).click();await expect(page.getByRole('status').filter({hasText:'正在读取训练记录'})).toBeVisible();await capture(page,width,'history-loading');}finally{await release(page);}
  await expect(page.getByRole('heading',{name:'还没有训练记录'})).toBeVisible();await capture(page,width,'history-empty');
  await page.getByRole('link',{name:'设置',exact:true}).click();await fail(page,'history');await page.getByRole('link',{name:'训练历史',exact:true}).click();await expect(page.getByRole('heading',{name:'无法读取训练记录'})).toBeVisible();await capture(page,width,'history-failed');
  await fail(page,'');await page.getByRole('button',{name:'重新读取'}).click();await expect(page.getByRole('heading',{name:'还没有训练记录'})).toBeVisible();
 });
}
