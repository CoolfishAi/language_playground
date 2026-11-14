import {expect,test} from '../fixtures/child/test';

test('页面等待与快速切换不启动未选择页面的自动预取',async({page})=>{
 const prefetches:string[]=[];
 page.on('request',request=>{const h=request.headers();if(h['next-router-prefetch']==='1')prefetches.push(request.url());});
 await page.goto('/demo/child/module/listen');await expect(page.getByRole('button',{name:'开始新游戏 →'})).toBeVisible();
 await page.waitForTimeout(1000);
 expect(prefetches).toEqual([]);
 for(let i=0;i<3;i++){
  await page.goto('/demo/parent/settings',{waitUntil:'domcontentloaded'});await expect(page.getByLabel('3 + 4 = ?')).toBeVisible();
  await page.goto('/demo/child/module/listen',{waitUntil:'domcontentloaded'});await expect(page.getByRole('button',{name:'开始新游戏 →'})).toBeVisible();
 }
 await page.getByRole('link',{name:'返回正式入口',exact:true}).click();await expect(page).toHaveURL(/\/child$/);
 await expect(page.getByRole('heading',{name:'今天想玩什么？'})).toBeVisible();
 expect(prefetches).toEqual([]);
});
