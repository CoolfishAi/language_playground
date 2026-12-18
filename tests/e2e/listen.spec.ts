import { recordCompletion, openCompletion } from '../fixtures/child/completion';
import { expect, test } from '../fixtures/child/test';
import { installChildFixtures } from '../fixtures/child/bundle';
import { mkdirSync } from 'node:fs';
test('听一听重试、刷新恢复和奖励只保存一次', async ({page}) => {
 await installChildFixtures(page); await page.goto('/child/module/listen');
 await page.getByRole('button',{name:'开始新游戏 →'}).click();
 await expect(page.getByText('小猫',{exact:true})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'小猫',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'小狗'}).click(); await page.getByRole('button',{name:'再试一次'}).click();
 await expect(page.getByRole('button',{name:'小猫'})).toBeEnabled(); await page.reload();
 await page.getByRole('button',{name:'小猫'}).click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible(); await page.reload();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();
 await page.getByRole('button',{name:'下一题'}).click(); await expect(page.getByRole('heading',{name:'你完成啦！'})).toBeVisible();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();
});
test('连续图片选择支持提示后完成', async ({page}) => {
 await installChildFixtures(page,['L019']); await page.goto('/child/exercise/listen');
 await page.getByRole('button',{name:'提示',exact:true}).click(); await page.getByRole('dialog',{name:'芽芽的小提示'}).getByRole('button',{name:'我再试试'}).click();
 await expect(page.getByRole('region',{name:'小提示'})).toBeVisible();
 await expect(page.getByText('正确顺序')).toHaveCount(0);
 await page.getByRole('button',{name:`看一看这张图片，共 2 张连续图片：第1张 拿苹果，第2张 把苹果放进盘子`}).click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();
});
test('L019 展示拿放苹果草稿并可选择对应序列', async ({page}) => {
 await page.setViewportSize({width:320,height:812});
 await installChildFixtures(page,['L019'],true); await page.goto('/child/exercise/listen');
 const correct=page.getByRole('button',{name:`看一看这张图片，共 2 张连续图片：第1张 拿苹果，第2张 把苹果放进盘子`});
 const reverse=page.getByRole('button',{name:`看一看这张图片，共 2 张连续图片：第1张 把苹果放进盘子，第2张 拿苹果`});
 const holding=page.getByRole('button',{name:`看一看这张图片，共 2 张连续图片：第1张 拿苹果，第2张 拿着苹果`});
 for (const button of [correct,reverse,holding]) {
  await expect(button.locator('img')).toHaveCount(2);
  for (const image of await button.locator('img').all()) await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 mkdirSync('output/playwright',{recursive:true});
 await page.screenshot({path:'output/playwright/l019-real-320.png',fullPage:true});
 await correct.click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();
});
test('L024 展示三组倒水草稿并可选择对应顺序', async ({page}) => {
 await page.setViewportSize({width:320,height:812});
 await installChildFixtures(page,['L024'],true); await page.goto('/child/exercise/listen');
 const correct=page.getByRole('button',{name:`看一看这张图片，共 2 张连续图片：第1张 给小猫倒水，第2张 把水碗放在地上`});
 const reverse=page.getByRole('button',{name:`看一看这张图片，共 2 张连续图片：第1张 把水碗放在地上，第2张 给小猫倒水`});
 const holding=page.getByRole('button',{name:`看一看这张图片，共 2 张连续图片：第1张 给小猫倒水，第2张 拿着水碗`});
 for (const button of [correct,reverse,holding]) {
  await expect(button.locator('img')).toHaveCount(2);
  for (const image of await button.locator('img').all()) await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 mkdirSync('output/playwright',{recursive:true});
 await page.screenshot({path:'output/playwright/l024-real-320.png',fullPage:true});
 await correct.click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();
});
test('L020 展示积木顺序草稿并可选择对应序列', async ({page}) => {
 await page.setViewportSize({width:320,height:812});
 await installChildFixtures(page,['L020'],true); await page.goto('/child/exercise/listen');
 const correct=page.getByRole('button',{name:`看一看这张图片，共 2 张连续图片：第1张 拿蓝色积木，第2张 把红色积木放进盒子`});
 const reverse=page.getByRole('button',{name:`看一看这张图片，共 2 张连续图片：第1张 把红色积木放进盒子，第2张 拿蓝色积木`});
 const holding=page.getByRole('button',{name:`看一看这张图片，共 2 张连续图片：第1张 拿红色积木，第2张 拿着红色积木`});
 for (const button of [correct,reverse,holding]) {
  await expect(button.locator('img')).toHaveCount(2);
  for (const image of await button.locator('img').all()) await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 mkdirSync('output/playwright',{recursive:true});
 await page.screenshot({path:'output/playwright/l020-real-320.png',fullPage:true});
 await correct.click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();
});
test('L021 展示放书拿球草稿并可选择对应序列', async ({page}) => {
 await page.setViewportSize({width:320,height:812});
 await installChildFixtures(page,['L021'],true); await page.goto('/child/exercise/listen');
 const correct=page.getByRole('button',{name:`看一看这张图片，共 2 张连续图片：第1张 把书放在桌上，第2张 拿起球`});
 const reverse=page.getByRole('button',{name:`看一看这张图片，共 2 张连续图片：第1张 拿起球，第2张 把书放在桌上`});
 const still=page.getByRole('button',{name:`看一看这张图片，共 2 张连续图片：第1张 把书放在桌上，第2张 书留在桌上`});
 for (const button of [correct,reverse,still]) {
  await expect(button.locator('img')).toHaveCount(2);
  for (const image of await button.locator('img').all()) await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 mkdirSync('output/playwright',{recursive:true});
 await page.screenshot({path:'output/playwright/l021-real-320.png',fullPage:true});
 await correct.click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();
});
test('L022 展示穿鞋出门草稿并保留反序与睡觉选项', async ({page}) => {
 await page.setViewportSize({width:320,height:812});
 await installChildFixtures(page,['L022'],true); await page.goto('/child/exercise/listen');
 const correct=page.getByRole('button',{name:`看一看这张图片，共 2 张连续图片：第1张 穿鞋，第2张 出门`});
 const reverse=page.getByRole('button',{name:`看一看这张图片，共 2 张连续图片：第1张 出门，第2张 穿鞋`});
 const sleeping=page.getByRole('button',{name:`看一看这张图片，共 2 张连续图片：第1张 睡觉，第2张 继续睡觉`});
 for (const button of [correct,reverse,sleeping]) {
  await expect(button.locator('img')).toHaveCount(2);
  for (const image of await button.locator('img').all()) await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 mkdirSync('output/playwright',{recursive:true});
 await page.screenshot({path:'output/playwright/l022-real-320.png',fullPage:true});
 await correct.click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();
});
test('L023 使用单幅擦手干扰图并保留洗手吃点心顺序', async ({page}) => {
 await page.setViewportSize({width:320,height:812});
 await installChildFixtures(page,['L023'],true); await page.goto('/child/exercise/listen');
 const correct=page.getByRole('button',{name:`看一看这张图片，共 2 张连续图片：第1张 洗手，第2张 吃点心`});
 const reverse=page.getByRole('button',{name:`看一看这张图片，共 2 张连续图片：第1张 吃点心，第2张 洗手`});
 const dry=page.getByRole('button',{name:`看一看这张图片，共 2 张连续图片：第1张 洗手，第2张 擦干双手`});
 for (const button of [correct,reverse,dry]) {
  await expect(button.locator('img')).toHaveCount(2);
  for (const image of await button.locator('img').all()) await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
 }
 await expect(correct.locator('img').nth(1)).toHaveAttribute('src',/st005-draft-v2-3/);
 await expect(reverse.locator('img').nth(0)).toHaveAttribute('src',/st005-draft-v2-3/);
 await expect(dry.locator('img').nth(1)).toHaveAttribute('src',/l023-dry-hands-draft-v2/);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 mkdirSync('output/playwright',{recursive:true});
 await page.screenshot({path:'output/playwright/l023-real-320.png',fullPage:true});
 await correct.click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();
});
test('L026 展示游泳草稿并保留既有选项', async ({page}) => {
 await page.setViewportSize({width:320,height:812});
 await installChildFixtures(page,['L026'],true); await page.goto('/child/exercise/listen');
 const swim=page.getByRole('button',{name:'游泳',exact:true});
 await expect(swim.locator('img')).toHaveAttribute('src',/l026-swimming-draft-v2/);
 for (const name of ['吃猫粮','睡觉','游泳']) {
  const image=page.getByRole('button',{name,exact:true}).locator('img');
  await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByText(name,{exact:true})).toHaveCount(0);
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 mkdirSync('output/playwright',{recursive:true});
 await page.screenshot({path:'output/playwright/l026-real-320.png',fullPage:true});
 await page.getByRole('button',{name:'吃猫粮',exact:true}).click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();
});
for (const [id,answer,clue] of [['L025','防止淋湿','用伞挡住了雨'],['L026','吃猫粮','和肚子饿有关系'],['L027','拿抹布擦水','处理桌上的水']] as const) test(`${id} 情境草稿支持分层提示`, async ({page}) => {
 await page.setViewportSize({width:320,height:812});
 await installChildFixtures(page,[id],true); await page.goto('/child/exercise/listen');
 await page.getByRole('button',{name:'提示',exact:true}).click(); await page.getByRole('dialog',{name:'芽芽的小提示'}).getByRole('button',{name:'我再试试'}).click();
 await page.getByRole('button',{name:'提示',exact:true}).click(); await page.getByRole('dialog',{name:'芽芽的小提示'}).getByRole('button',{name:'我再试试'}).click();
 await expect(page.locator('section[aria-label="小提示"]').getByText(new RegExp(clue))).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole('button',{name:answer,exact:true}).click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();
});
for (const [id,answer,clue] of [['L019','看一看这张图片，共 2 张连续图片：第1张 拿苹果，第2张 把苹果放进盘子','苹果和盘子'],['L020','看一看这张图片，共 2 张连续图片：第1张 拿蓝色积木，第2张 把红色积木放进盒子','积木是什么颜色'],['L021','看一看这张图片，共 2 张连续图片：第1张 把书放在桌上，第2张 拿起球','书和球'],['L022','看一看这张图片，共 2 张连续图片：第1张 穿鞋，第2张 出门','左边和右边'],['L023','看一看这张图片，共 2 张连续图片：第1张 洗手，第2张 吃点心','小朋友分别在做什么'],['L024','看一看这张图片，共 2 张连续图片：第1张 给小猫倒水，第2张 把水碗放在地上','分别在做什么']] as const) test(`${id} 两步顺序草稿支持分层提示`, async ({page}) => {
 await page.setViewportSize({width:320,height:812});
 await installChildFixtures(page,[id],true); await page.goto('/child/exercise/listen');
 await page.getByRole('button',{name:'提示',exact:true}).click(); await page.getByRole('dialog',{name:'芽芽的小提示'}).getByRole('button',{name:'我再试试'}).click();
 await page.getByRole('button',{name:'提示',exact:true}).click(); await page.getByRole('dialog',{name:'芽芽的小提示'}).getByRole('button',{name:'我再试试'}).click();
 await expect(page.locator('section[aria-label="小提示"]').getByText(new RegExp(clue))).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole('button',{name:answer,exact:true}).click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();
});
for (const [id,answer,clue] of [['L008','睡觉','小猫的眼睛和身体'],['L011','红球','每个球是什么颜色'],['L014','椅子下','球和旁边的东西']] as const) test(`${id} 训练草稿支持分层提示`, async ({page}) => {
 await page.setViewportSize({width:320,height:812});
 await installChildFixtures(page,[id],true); await page.goto('/child/exercise/listen');
 if (id === 'L008') await expect(page.getByRole('button',{name:'吃饭',exact:true}).locator('img')).toHaveAttribute('src',/l008-eating-draft-v2/);
 await page.getByRole('button',{name:'提示',exact:true}).click(); await page.getByRole('dialog',{name:'芽芽的小提示'}).getByRole('button',{name:'我再试试'}).click();
 await page.getByRole('button',{name:'提示',exact:true}).click(); await page.getByRole('dialog',{name:'芽芽的小提示'}).getByRole('button',{name:'我再试试'}).click();
 await expect(page.locator('section[aria-label="小提示"]').getByText(new RegExp(clue))).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole('button',{name:answer,exact:true}).click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();
});
for (const [id,object,clue] of [['L004','苹果','哪一张是苹果'],['L005','香蕉','弯弯的水果'],['L006','杯子','杯子的把手']] as const) test(`${id} 物品识别草稿支持分层提示`, async ({page}) => {
 await page.setViewportSize({width:320,height:812});
 await installChildFixtures(page,[id],true); await page.goto('/child/exercise/listen');
 await page.getByRole('button',{name:'提示',exact:true}).click(); await page.getByRole('dialog',{name:'芽芽的小提示'}).getByRole('button',{name:'我再试试'}).click();
 await expect(page.locator('section[aria-label="小提示"]').getByText('再听一听，要找什么？')).toBeVisible();
 await page.getByRole('button',{name:'提示',exact:true}).click(); await page.getByRole('dialog',{name:'芽芽的小提示'}).getByRole('button',{name:'我再试试'}).click();
 await expect(page.locator('section[aria-label="小提示"]').getByText(new RegExp(clue))).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole('button',{name:object,exact:true}).click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();
});
for (const [id,animal,clue] of [['L002','小狗','垂耳朵'],['L003','小兔','长长的耳朵']] as const) test(`${id} 动物识别草稿支持分层提示`, async ({page}) => {
 await page.setViewportSize({width:320,height:812});
 await installChildFixtures(page,[id],true); await page.goto('/child/exercise/listen');
 await page.getByRole('button',{name:'提示',exact:true}).click(); await page.getByRole('dialog',{name:'芽芽的小提示'}).getByRole('button',{name:'我再试试'}).click();
 await expect(page.locator('section[aria-label="小提示"]').getByText('听一听，要找哪一种小动物？')).toBeVisible();
 await page.getByRole('button',{name:'提示',exact:true}).click(); await page.getByRole('dialog',{name:'芽芽的小提示'}).getByRole('button',{name:'我再试试'}).click();
 await expect(page.locator('section[aria-label="小提示"]').getByText(new RegExp(clue))).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole('button',{name:animal,exact:true}).click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();
});
test('L027 展示洒水处理动作草稿', async ({page}) => {
 await page.setViewportSize({width:320,height:812});
 await installChildFixtures(page,['L027'],true); await page.goto('/child/exercise/listen');
 for (const [name,index] of [['拿抹布擦水',1],['继续倒水',2],['跑开',3]] as const) {
  const image=page.getByRole('button',{name,exact:true}).locator('img');
  await expect(image).toHaveAttribute('src',new RegExp(`l027-${index}-draft-v2`));
  await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByText(name,{exact:true})).toHaveCount(0);
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 mkdirSync('output/playwright',{recursive:true});
 await page.screenshot({path:'output/playwright/l027-real-320.png',fullPage:true});
 await page.getByRole('button',{name:'拿抹布擦水',exact:true}).click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();
});
test('L025 展示天气草稿并保留既有选项', async ({page}) => {
 await page.setViewportSize({width:320,height:812});
 await installChildFixtures(page,['L025'],true); await page.goto('/child/exercise/listen');
 for (const [name,index] of [['防止淋湿',1],['因为很热',2],['因为太阳大',3]] as const) {
  const image=page.getByRole('button',{name,exact:true}).locator('img');
  await expect(image).toHaveAttribute('src',new RegExp(`l025-${index}-draft-v2`));
  await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByText(name,{exact:true})).toHaveCount(0);
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 mkdirSync('output/playwright',{recursive:true});
 await page.screenshot({path:'output/playwright/l025-real-320.png',fullPage:true});
 await page.getByRole('button',{name:'防止淋湿',exact:true}).click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();
});
for (const width of [320, 375]) test(`大小比较在 ${width}px 并排展示`, async ({page}) => {
 await page.setViewportSize({width,height:812});
 await installChildFixtures(page,['L012'],true); await page.goto('/child/exercise/listen');
 const cards = ['大积木','中积木','小积木'].map(name => page.getByRole('button',{name,exact:true}));
 for (const card of cards) await expect(card.locator('img')).toHaveAttribute('src', /l012-draft-v3-/);
 for (const card of cards) await expect.poll(() => card.locator('img').evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
 await page.getByRole('button',{name:'提示',exact:true}).click(); await page.getByRole('dialog',{name:'芽芽的小提示'}).getByRole('button',{name:'我再试试'}).click();
 await page.getByRole('button',{name:'提示',exact:true}).click(); await page.getByRole('dialog',{name:'芽芽的小提示'}).getByRole('button',{name:'我再试试'}).click();
 await expect(page.getByText('看看这些积木，比较一下它们的大小。')).toBeVisible();
 await expect(page.getByText('大积木',{exact:true})).toHaveCount(0);
 const boxes = await Promise.all(cards.map(card => card.boundingBox()));
 expect(boxes.every(box => box !== null && box.width >= 48 && box.height >= 48)).toBe(true);
 expect(Math.max(...boxes.map(box => box!.y)) - Math.min(...boxes.map(box => box!.y))).toBeLessThan(1);
 expect(Math.max(...boxes.map(box => box!.width)) - Math.min(...boxes.map(box => box!.width))).toBeLessThan(1);
 expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
 mkdirSync('output/playwright',{recursive:true});
 await page.screenshot({path:`output/playwright/l012-real-${width}.png`,fullPage:true});
});
test('真实动作由家长确认，跳过不发星星', async ({page}) => {
 await installChildFixtures(page,['TEST-INSTRUCTION']); await page.goto('/child/exercise/listen');
 await expect(page.getByRole('button',{name:'我做好了'})).toBeVisible();
 await expect(page.getByRole('button',{name:'独立完成'})).toHaveCount(0);
 await page.getByRole('button',{name:'跳过'}).click(); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 0 颗星星'})).toBeVisible();
});
test('真实动作由家长确认完成', async ({page}) => {
 await installChildFixtures(page,['TEST-INSTRUCTION']); await page.goto('/child/exercise/listen');
 await recordCompletion(page, '独立完成'); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();
});
test('LA001 真实动作草稿由家长确认', async ({page}) => {
 await installChildFixtures(page,['LA001']); await page.goto('/child/exercise/listen');
 await expect(page.getByRole('button',{name:'我做好了'})).toBeVisible();
 await expect(page.getByRole('button',{name:'独立完成'})).toHaveCount(0);
 await openCompletion(page); await expect(page.getByText('请家长记录完成情况')).toBeVisible(); await expect(page.getByRole('button',{name:'独立完成'})).toBeVisible();
 await recordCompletion(page, '提示后完成'); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();
});
test('两个标签页新场次刷新各自恢复', async ({page, context}) => {
 const other = await context.newPage(); await installChildFixtures(page); await installChildFixtures(other);
 await page.goto('/child/module/listen'); await page.getByRole('button',{name:'开始新游戏 →'}).click();
 await page.getByRole('button',{name:'提示',exact:true}).click(); await page.getByRole('dialog',{name:'芽芽的小提示'}).getByRole('button',{name:'我再试试'}).click(); await expect(page.getByRole('region',{name:'小提示'})).toBeVisible();
 await expect(page).toHaveURL(/\/child\/exercise\/L001\/?\?module=listen&session=/); const firstUrl = page.url();
 await other.goto('/child/module/listen'); await other.getByRole('button',{name:'开始新游戏 →'}).click();
 await expect(other.getByRole('button',{name:'提示',exact:true})).toBeVisible(); await expect(other).toHaveURL(/\/child\/exercise\/L001\/?\?module=listen&session=/);
 expect(other.url()).not.toBe(firstUrl); await page.reload(); await expect(page.getByRole('region',{name:'小提示'})).toBeVisible();
 await other.reload(); await expect(other.getByRole('region',{name:'小提示'})).toHaveCount(0); await other.close();
});
test('下一题更新题目 URL，刷新保持同场次', async ({page}) => {
 await installChildFixtures(page,['L001','L002']); await page.goto('/child/module/listen');
 await page.getByRole('button',{name:'开始新游戏 →'}).click();
 await page.getByRole('button',{name:'小猫'}).click(); await page.getByRole('button',{name:'完成'}).click();
 await page.getByRole('button',{name:'下一题'}).click();
 await expect(page).toHaveURL(/\/child\/exercise\/L002\/?\?module=listen&session=/); const nextUrl = page.url();
 await expect(page.getByRole('heading',{name:'请找到小狗'})).toBeVisible(); await page.reload();
 await expect(page).toHaveURL(nextUrl); await expect(page.getByRole('heading',{name:'请找到小狗'})).toBeVisible();
});
