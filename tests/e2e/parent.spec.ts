import { test, expect } from '@playwright/test';
import { solveParentGate } from '../fixtures/parent-gate';
import { attemptRecordSchema, sessionSchema } from '../../src/types/database';
for (const viewport of [{width:375,height:812},{width:768,height:1024}]) {
 test(`家长后台真实存储与布局 ${viewport.width}`,async({page},testInfo)=>{
  const errors:string[]=[]; page.on('pageerror',error=>errors.push(error.message)); page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  await page.setViewportSize(viewport); await page.goto('/parent/settings');
  await expect(page.getByText('家长确认')).toBeVisible(); await expect(page.getByText('本地数据')).toHaveCount(0);
  await solveParentGate(page); await page.getByRole('button',{name:'进入家长模式'}).press('Enter');
  await expect(page.getByRole('heading',{name:'设置',exact:true})).toBeVisible();
  await page.getByLabel(/音量/).fill('0.5'); await page.getByRole('button',{name:'保存设置'}).click(); await expect(page.getByText('设置已保存')).toBeVisible(); await page.waitForLoadState('networkidle', {timeout:10000}); await page.reload(); await expect(page.getByLabel(/音量/)).toHaveValue('0.5');
  await page.getByRole('link',{name:'今日概览'}).click(); await expect(page.getByText('还没有训练记录')).toBeVisible();
  const childId=await page.evaluate(async()=>new Promise<string>((resolve,reject)=>{const request=indexedDB.open('language-playground');request.onerror=()=>reject(request.error);request.onsuccess=()=>{const db=request.result;const get=db.transaction('children').objectStore('children').getAll();get.onsuccess=()=>{resolve(get.result[0].id);db.close();};get.onerror=()=>reject(get.error);};}));
  const now=new Date().toISOString();
  const attempt={id:'e2e-attempt',sessionId:'e2e-session',exerciseId:'L001',exerciseVersion:1,position:0,result:'prompted' as const,selectedOptionId:null,optionOrder:[],cardOrder:[],orderResult:null,recallResult:null,dialogueTurn:0,hintCount:2,replayCount:3,modelCount:0,retryCount:0,activeDurationMs:60000};
  const checkpoint={version:1 as const,revision:1,sessionId:'e2e-session',childId,moduleId:'listen' as const,difficulty:1 as const,mode:'teaching' as const,startedAt:now,updatedAt:now,refs:[{id:'L001',version:1}],index:0,phase:'completed' as const,attempt,activeDurationMs:60000,awardedStars:1,settled:true};
  const session=sessionSchema.parse({id:'e2e-session',childId,moduleId:'listen',difficulty:1,mode:'teaching',startedAt:now,endedAt:now,status:'completed',questionRefs:checkpoint.refs,activeDurationMs:60000});
  const record=attemptRecordSchema.parse({...attempt,childId,completedAt:now,stars:1,checkpoint});
  await page.evaluate(async({session,record})=>new Promise<void>((resolve,reject)=>{const request=indexedDB.open('language-playground');request.onerror=()=>reject(request.error);request.onsuccess=()=>{const db=request.result;const tx=db.transaction(['sessions','attempts'],'readwrite');tx.objectStore('sessions').put(session);tx.objectStore('attempts').put(record);tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>reject(tx.error);};}),{session,record});
  await page.waitForLoadState('networkidle', {timeout:10000}); await page.reload(); await expect(page.getByText('听一听：1 次')).toBeVisible(); await expect(page.getByText('1 分钟').first()).toBeVisible();
  await page.getByRole('link',{name:'训练历史'}).click(); await expect(page.getByText('题目 L001')).toBeVisible(); await expect(page.getByText('完成方式：提示后完成')).toBeVisible(); await expect(page.getByText('提示 2 次 · 重播 3 次 · 1 分钟')).toBeVisible();
  await page.getByRole('link',{name:'训练计划'}).click(); await page.getByLabel('认识动物').check(); await page.getByRole('button',{name:'保存听一听'}).click(); await expect(page.getByText('已保存')).toBeVisible(); await page.waitForLoadState('networkidle', {timeout:10000}); await page.reload(); await expect(page.getByLabel('认识动物')).toBeChecked();
  await page.getByRole('link',{name:'家长观察'}).click(); await page.getByLabel('具体表现和补充说明').fill('主动邀请朋友一起玩'); await page.getByRole('button',{name:'保存观察'}).click(); await expect(page.getByLabel('具体表现和补充说明')).toHaveValue(''); await expect(page.getByRole('article').filter({hasText:'主动邀请朋友一起玩'})).toBeVisible();
  await page.waitForLoadState('networkidle', {timeout:10000}); await page.reload(); await expect(page.getByRole('article').filter({hasText:'主动邀请朋友一起玩'})).toBeVisible();
  await page.getByRole('link',{name:'设置',exact:true}).click(); const downloadPromise=page.waitForEvent('download'); await page.getByRole('button',{name:'导出 JSON'}).click(); const download=await downloadPromise; expect(download.suggestedFilename()).toMatch(/language-playground-backup-\d{4}-\d{2}-\d{2}T[\d-]+\.json/);
  await page.getByRole('button',{name:'清除本地数据'}).click(); await page.getByRole('button',{name:'取消'}).click(); await page.getByRole('link',{name:'家长观察'}).click(); await expect(page.getByText('主动邀请朋友一起玩')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true); await page.screenshot({path:testInfo.outputPath('parent-observation.png'),fullPage:true});
  await page.getByRole('link',{name:'设置',exact:true}).click(); await page.getByRole('button',{name:'清除本地数据'}).click(); await page.getByRole('button',{name:'确认清除'}).click(); await expect(page).toHaveURL(/\/child/); await page.getByRole('link',{name:'家长入口'}).click(); await expect(page.getByText('家长确认')).toBeVisible(); await solveParentGate(page); await page.getByRole('button',{name:'进入家长模式'}).click(); await page.getByRole('link',{name:'家长观察',exact:true}).click(); await expect(page.getByText('还没有观察记录')).toBeVisible(); expect(errors).toEqual([]);
 });
}
