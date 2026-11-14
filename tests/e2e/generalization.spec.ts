import {chooseParentOption} from '../fixtures/parent-select';
import { recordCompletion } from '../fixtures/child/completion';
import { gotoAfterSettling, reloadAfterSettling } from '../fixtures/settled-navigation';
import { expect, test } from '../fixtures/child/test';
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { sessionSchema, settingRecordSchema } from '../../src/types/database';

for(const width of [375,768]) {
 test(`两道泛化草稿可手动播放、刷新恢复与结算，记录模式独立 ${width}px`,async({page},info)=>{
  await page.setViewportSize({width,height:1024});
  for(const [id,moduleId] of [['LG001','listen'],['SG001','speak']]) {
   await gotoAfterSettling(page, `/demo/child/module/${moduleId}`);
   const course=page.locator(`a[data-demo-exercise="${id}"]`); await expect(course).toContainText('换个场景'); await course.click();
   await expect(page.getByRole('button',{name:'播放音频',exact:true})).toBeVisible();
   for(const image of await page.locator('main img').all()) await image.evaluate(async node=>{if(node instanceof HTMLImageElement)await node.decode();});
   await page.getByRole('button',{name:'播放音频',exact:true}).click();
   await expect(page.getByRole('button',{name:'暂停音频',exact:true})).toBeVisible(); await page.getByRole('button',{name:'暂停音频',exact:true}).click();
   await reloadAfterSettling(page); await expect(page.getByRole('button',{name:'播放音频',exact:true})).toBeVisible();
   await page.screenshot({path:info.outputPath(`${id}.png`),fullPage:true});
   if(id==='LG001') await page.getByRole('button',{name:'小猫',exact:true}).click();
   else {
    await page.getByRole('button',{name:'下一个问题',exact:true}).click();
    await expect(page.getByRole('status').filter({hasText:'小狗在做什么？'})).toBeVisible();
    await page.getByRole('button',{name:'播放',exact:true}).click(); await expect(page.getByRole('button',{name:'暂停音频',exact:true})).toBeVisible();
    await page.getByRole('button',{name:'暂停音频',exact:true}).click(); await recordCompletion(page, '独立完成');
   }
   await page.getByRole('button',{name:'完成',exact:true}).click(); await expect(page.getByLabel('获得 1 颗星星')).toBeVisible();
   await page.getByRole('button',{name:'下一题',exact:true}).click(); await expect(page.getByRole('heading',{name:'你完成啦！'})).toBeVisible();
  }
  await gotoAfterSettling(page, '/demo/parent/settings'); await page.getByLabel('3 + 4 = ?').fill('7'); await page.getByRole('button',{name:'进入家长模式'}).click();
  await page.getByRole('button',{name:'保存设置',exact:true}).click(); await expect(page.getByText('设置已保存',{exact:true})).toBeVisible();
  const pending=page.waitForEvent('download'); await page.getByRole('button',{name:'导出 JSON'}).click();
  const file=info.outputPath('backup.json'); await(await pending).saveAs(file);
  const backup=z.object({sessions:z.array(sessionSchema),settings:z.array(settingRecordSchema)}).parse(JSON.parse(readFileSync(file,'utf8')));
  expect(backup.sessions).toHaveLength(2);
  expect(backup.sessions.every(s=>s.mode==='generalization' && s.questionRefs.every(ref=>['LG001','SG001'].includes(ref.id)))).toBe(true);
  expect(backup.settings.find(s=>s.key==='preferences')?.value).toMatchObject({modules:{listen:{mode:'teaching'},speak:{mode:'teaching'}}});
  const formal=await(await page.request.get('/content/published.json')).json(); expect(formal.questions).toEqual([]);
 });
}

test('家长切换泛化模式只启动泛化题；缺语音的种菜故事未进入训练',async({page})=>{
 await gotoAfterSettling(page, '/demo/parent/plan'); await page.getByLabel('3 + 4 = ?').fill('7'); await page.getByRole('button',{name:'进入家长模式'}).click();
 await chooseParentOption(page,page.locator('#listen-mode'),'泛化模式'); await page.getByRole('button',{name:'保存听一听',exact:true}).click(); await expect(page.getByRole('status').filter({hasText:'已保存'})).toBeVisible();
 await gotoAfterSettling(page, '/demo/child/module/listen'); await page.getByRole('button',{name:'开始新游戏 →'}).click();
 await expect(page).toHaveURL(/exercise\/LG001/); await expect(page.getByLabel('训练进度')).toHaveAttribute('aria-valuemax','1');
 const bundle=await(await page.request.get('/content/demo.json')).json(); expect(bundle.questions.some((q:{id:string})=>q.id==='STG001')).toBe(false);
 for(let i=1;i<=4;i++){
  const response=await page.request.get(`/assets/demo/stg001-garden-${i}-comic-v1.jpg`);expect(response.ok()).toBe(true);expect(response.headers()['content-type']).toContain('image/jpeg');
 }
});
