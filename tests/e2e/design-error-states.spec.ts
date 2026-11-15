import { test, expect } from '@playwright/test';
import { installChildFixtures } from '../fixtures/child/bundle';
import { test as childTest } from '../fixtures/child/test';
import { mkdirSync } from 'node:fs';
for(const width of [375,1024]) {
 test(`记录读取失败设计状态 ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:1024});
  await page.addInitScript(()=>{
   sessionStorage.setItem('parent-confirmed','yes');
   const transaction=IDBDatabase.prototype.transaction;
   Object.defineProperty(IDBDatabase.prototype,'transaction',{configurable:true,value:function(this:IDBDatabase,stores:string|string[],mode?:IDBTransactionMode,options?:IDBTransactionOptions){if((typeof stores==='string'?[stores]:stores).includes('sessions'))throw new DOMException('fixture read failure','UnknownError');return transaction.call(this,stores,mode,options);}});
  });
  await page.goto('/parent/history');await expect(page.getByRole('heading',{name:'无法读取训练记录'})).toBeVisible();await expect(page.getByRole('button',{name:'重新读取'})).toBeVisible();
  if(width<768){const retryButton=page.getByRole('button',{name:'重新读取'});const retry=await retryButton.boundingBox();const group=await retryButton.locator('..').boundingBox();const back=await page.getByRole('link',{name:'返回概览'}).boundingBox();expect(retry!.width).toBeCloseTo(group!.width,1);expect(back!.y).toBeGreaterThanOrEqual(retry!.y+retry!.height);}
  mkdirSync(`output/qa/figma/${width}`,{recursive:true});await page.screenshot({path:`output/qa/figma/${width}/history-read-failure.png`,fullPage:true});
 });
 childTest(`保存失败弹窗保留选择并允许重试 ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:1024});
  await page.addInitScript(()=>{
   const transaction=IDBDatabase.prototype.transaction;
   Object.defineProperty(IDBDatabase.prototype,'transaction',{configurable:true,value:function(this:IDBDatabase,stores:string|string[],mode?:IDBTransactionMode,options?:IDBTransactionOptions){if(document.documentElement.dataset.failSessionWrites==='yes' && mode==='readwrite' && (typeof stores==='string'?[stores]:stores).includes('sessions'))throw new DOMException('fixture write failure','UnknownError');return transaction.call(this,stores,mode,options);}});
  });
  await installChildFixtures(page,['L001']);await page.goto('/child/exercise/listen');await expect(page.getByRole('button',{name:'小猫'})).toBeEnabled();
  await page.evaluate(()=>{document.documentElement.dataset.failSessionWrites='yes';});await page.getByRole('button',{name:'小猫'}).click();
  const dialog=page.getByRole('dialog',{name:'保存未完成，答案已保留'});await expect(dialog).toBeVisible();expect(await dialog.evaluate(el=>(el as HTMLDialogElement).matches(':modal'))).toBe(true);
  mkdirSync(`output/qa/figma/${width}`,{recursive:true});await page.screenshot({path:`output/qa/figma/${width}/save-failure.png`,fullPage:true});
  await page.evaluate(()=>{delete document.documentElement.dataset.failSessionWrites;});await dialog.getByRole('button',{name:'重试保存'}).click();await expect(dialog).toBeHidden();await expect(page.getByRole('button',{name:'小猫'})).toHaveAttribute('aria-pressed','true');await expect(page.getByRole('button',{name:'完成',exact:true})).toBeEnabled();
 });
}
