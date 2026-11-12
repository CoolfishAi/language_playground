import { expect, test } from '../fixtures/child/test';
import { installChildFixtures } from '../fixtures/child/bundle';
import { mkdirSync } from 'node:fs';
test('S004 展示厨房草稿并由家长确认', async ({page}) => {
 await page.setViewportSize({width:320,height:812});
 await installChildFixtures(page,['S004'],true); await page.goto('/child/exercise/speak');
 const image=page.locator('img[src*="s004-scene-draft-v2"]');
 await expect(image).toBeVisible();
 await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 mkdirSync('output/playwright',{recursive:true});
 await page.screenshot({path:'output/playwright/s004-real-320.png',fullPage:true});
 await page.getByRole('button',{name:'独立完成'}).click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByLabel('获得 1 颗星星')).toBeVisible();
});
test('S005 展示小狗追球草稿并由家长确认', async ({page}) => {
 await page.setViewportSize({width:320,height:812});
 await installChildFixtures(page,['S005'],true); await page.goto('/child/exercise/speak');
 const image=page.locator('img[src*="s005-scene-draft-v2"]');
 await expect(image).toBeVisible();
 await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 mkdirSync('output/playwright',{recursive:true});
 await page.screenshot({path:'output/playwright/s005-real-320.png',fullPage:true});
 await page.getByRole('button',{name:'独立完成'}).click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByLabel('获得 1 颗星星')).toBeVisible();
});
test('S003 展示洗手草稿并由家长确认', async ({page}) => {
 await page.setViewportSize({width:320,height:812});
 await installChildFixtures(page,['S003'],true); await page.goto('/child/exercise/speak');
 const image=page.locator('img[src*="s003-scene-draft-v2"]');
 await expect(image).toBeVisible();
 await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 mkdirSync('output/playwright',{recursive:true});
 await page.screenshot({path:'output/playwright/s003-real-320.png',fullPage:true});
 await page.getByRole('button',{name:'独立完成'}).click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByLabel('获得 1 颗星星')).toBeVisible();
});
test('S002 展示跳绳场景草稿并由家长确认', async ({page}) => {
 await page.setViewportSize({width:320,height:812});
 await installChildFixtures(page,['S002'],true); await page.goto('/child/exercise/speak');
 const image=page.locator('img[src*="s002-scene-draft-v2"]');
 await expect(image).toBeVisible();
 await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 mkdirSync('output/playwright',{recursive:true});
 await page.screenshot({path:'output/playwright/s002-real-320.png',fullPage:true});
 await page.getByRole('button',{name:'独立完成'}).click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByLabel('获得 1 颗星星')).toBeVisible();
});
test('说一说由家长确认开放表达', async ({page}) => {
 await installChildFixtures(page); await page.goto('/child/module/speak'); await page.getByRole('button',{name:'开始新游戏 →'}).click();
 await expect(page.getByText('参考表达仅供参考，孩子可以用自己的话回答。')).toBeVisible();
 await expect(page.getByText('小猫在哪里睡觉？')).toHaveCount(0);
 await expect(page.getByText('小猫为什么可能想休息？')).toHaveCount(0);
 await page.getByRole('button',{name:'下一个问题'}).click();
 await expect(page.getByText('小猫在哪里睡觉？')).toBeVisible();
 await expect(page.getByText('小猫为什么可能想休息？')).toHaveCount(0);
 await page.getByRole('button',{name:'下一个问题'}).click();
 await expect(page.getByText('小猫为什么可能想休息？')).toBeVisible();
 await expect(page.getByText('小猫在哪里睡觉？')).toHaveCount(0);
 await page.getByRole('button',{name:'上一个问题'}).click();
 await expect(page.getByText('小猫在哪里睡觉？')).toBeVisible();
 await page.getByRole('button',{name:'提示后完成'}).click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByLabel('获得 1 颗星星')).toBeVisible();
});
test('固定对话按回合进行，最后由家长确认', async ({page}) => {
 await installChildFixtures(page,['S019']); await page.goto('/child/exercise/speak');
 await expect(page.getByRole('button',{name:'独立完成'})).toHaveCount(0);
 for (let i=0;i<3;i++) await page.getByRole('button',{name:'下一回合'}).click();
 await page.getByRole('button',{name:'独立完成'}).click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByLabel('获得 1 颗星星')).toBeVisible();
});
for (const id of ['S007','S013']) test(`${id} 开放表达支持家长确认`, async ({page}) => {
 await installChildFixtures(page,[id]); await page.goto('/child/exercise/speak');
 await page.getByRole('button',{name:'示范后完成'}).click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByLabel('获得 1 颗星星')).toBeVisible();
});
for (const id of ['S019','S021','S022','S023','S024']) test(`${id} 两次儿童回合后由家长确认`, async ({page}) => {
 await installChildFixtures(page,[id]); await page.goto('/child/exercise/speak');
 await expect(page.getByRole('button',{name:'独立完成'})).toHaveCount(0);
 for (let i=0;i<3;i++) await page.getByRole('button',{name:'下一回合'}).click();
 await page.getByRole('button',{name:'独立完成'}).click();
 await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByLabel('获得 1 颗星星')).toBeVisible();
});
