import { expect, test } from '../fixtures/child/test';
import { solveParentGate } from '../fixtures/parent-gate';
import { installChildFixtures } from '../fixtures/child/bundle';
import { readFileSync } from 'node:fs';

test('非空家长记录跨视口、导出逐表一致且无外部网络', async ({page}, info) => {
 const external:string[]=[]; page.on('request',request=>{const url=new URL(request.url());if(!['127.0.0.1','localhost'].includes(url.hostname)) external.push(`${request.method()} ${url.origin}${url.pathname}`);});
 await installChildFixtures(page,['L001']); await page.goto('/child/exercise/listen');
 await page.getByRole('button',{name:'小猫'}).click(); await page.getByRole('button',{name:'完成'}).click(); await page.getByRole('button',{name:'下一题'}).click();
 await expect(page.getByRole('heading',{name:'你完成啦！'})).toBeVisible();
 await page.getByRole('link',{name:'返回首页'}).click(); await page.getByRole('link',{name:'家长入口'}).click(); await solveParentGate(page); await page.getByRole('button',{name:'进入家长模式'}).click(); await page.getByRole('link',{name:'家长观察',exact:true}).click();
 await page.getByLabel('具体表现和补充说明').fill('主动邀请朋友'); await page.getByRole('button',{name:'保存观察'}).click(); await expect(page.getByLabel('具体表现和补充说明')).toHaveValue(''); await expect(page.getByRole('article').filter({hasText:'主动邀请朋友'})).toBeVisible();
 await page.getByRole('link',{name:'训练历史',exact:true}).click(); await expect(page.getByText('题目 L001')).toBeVisible();
 for(const viewport of [{width:320,height:700},{width:375,height:812},{width:430,height:932},{width:768,height:1024},{width:1024,height:768},{width:1440,height:900}]) {
  await page.setViewportSize(viewport); await page.screenshot({path:`output/qa/${info.project.name}-${viewport.width}x${viewport.height}-parent-history.png`,fullPage:true});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await expect(page.getByText('题目 L001')).toBeVisible();
 }
 await page.getByRole('link',{name:'设置',exact:true}).click(); await page.getByRole('button',{name:'保存设置'}).click(); await expect(page.getByText('设置已保存')).toBeVisible(); const event=page.waitForEvent('download'); await page.getByRole('button',{name:'导出 JSON'}).click(); const download=await event;
 const path=info.outputPath('backup.json'); await download.saveAs(path); const backup=JSON.parse(readFileSync(path,'utf8')) as Record<string,unknown>;
 const tables=await page.evaluate(async()=>new Promise<Record<string,unknown[]>>((resolve,reject)=>{const open=indexedDB.open('language-playground');open.onerror=()=>reject(open.error);open.onsuccess=()=>{const db=open.result;const names=['children','sessions','attempts','observations','rewards','settings'];const tx=db.transaction(names);const result:Record<string,unknown[]>={};for(const name of names){const request=tx.objectStore(name).getAll();request.onsuccess=()=>{result[name]=name==='settings'?request.result.filter((row:{key:string})=>row.key!=='__generation'):request.result;};}tx.oncomplete=()=>{db.close();resolve(result);};tx.onerror=()=>reject(tx.error);};}));
 for(const [name,rows] of Object.entries(tables)) {expect(rows.length,`${name} 应有真实记录`).toBeGreaterThan(0);expect(backup[name]).toEqual(rows);}
 expect(external).toEqual([]);
});
