import { recordCompletion, openCompletion } from '../fixtures/child/completion';
import { expect, test } from '../fixtures/child/test';
import { installChildFixtures } from '../fixtures/child/bundle';
import { readFileSync } from 'node:fs';
import { exerciseSchema } from '../../src/lib/content/schema';
const story = exerciseSchema.array().parse(JSON.parse(readFileSync('content/question-bank/story.json', 'utf8')));
const question = story[0];
if (question.type !== 'picture_order') throw new Error('Invalid fixture');
test('故事家长引导按需展开且不记录为儿童示范', async ({page}) => {
 await installChildFixtures(page, ['ST011']); await page.goto('/child/exercise/story');
 const details = page.locator('details').filter({has:page.getByText('家长陪伴提示', {exact:true})});
 await expect(details).not.toHaveAttribute('open', '');
 await page.getByText('家长陪伴提示', {exact:true}).click();
 await expect(details).toContainText('书本和水杯可互换先后');
 await page.getByRole('button',{name:'排好了'}).click();
 await recordCompletion(page, '独立完成');
 await recordCompletion(page, '独立完成');
 await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('status').filter({hasText:'你完成了这一题！'})).toBeVisible();
 const attempts = await page.evaluate(() => new Promise<{result:string;modelCount:number}[]>((resolve,reject) => {
  const open = indexedDB.open('language-playground'); open.onerror = () => reject(open.error);
  open.onsuccess = () => { const db = open.result; const request = db.transaction('attempts').objectStore('attempts').getAll(); request.onerror = () => reject(request.error); request.onsuccess = () => { resolve(request.result); db.close(); }; };
 }));
 expect(attempts).toHaveLength(1); expect(attempts[0]).toMatchObject({result:'independent',modelCount:0});
});
test('键盘移动故事卡片到两端时焦点留在该卡片', async ({page}) => {
 await installChildFixtures(page, ['ST001']); await page.goto('/child/exercise/story');
 const items = page.getByRole('listitem');
 const name = await items.nth(1).getByRole('img').getAttribute('alt');
 if (!name) throw new Error('故事卡片缺少可访问名称');
 const up = page.getByRole('button', {name:`将${name}上移`});
 const down = page.getByRole('button', {name:`将${name}下移`});
 await up.focus(); await up.press('Enter');
 await expect(items.first().getByRole('img')).toHaveAttribute('alt', name);
 await expect(down).toBeFocused();
 for (let i = 0; i < 3; i++) {
  await expect(down).toBeEnabled(); await down.press('Enter');
  await expect(items.nth(i + 1).getByRole('img')).toHaveAttribute('alt', name);
 }
 await expect(items.last().getByRole('img')).toHaveAttribute('alt', name);
 await expect(up).toBeFocused();
});
test('故事可通过按钮排序并分别记录复述', async ({page}) => {
 await installChildFixtures(page); await page.goto('/child/module/story'); await page.getByRole('button',{name:'开始新游戏 →'}).click();
 const cards = question.cards;
 await expect(page.getByRole('listitem')).toHaveCount(cards.length);
 for (let i=0;i<cards.length;i++) {
  const card = page.getByRole('listitem').filter({hasText:cards[i].description});
  for (let tries=0;tries<cards.length;tries++) {
   const texts = await page.getByRole('listitem').allTextContents();
   const position = texts.findIndex(text => text.includes(cards[i].description));
   if (position === i) break;
   expect(position).toBeGreaterThan(i);
   await card.getByRole('button',{name:`将${cards[i].description}上移`}).click();
   await expect.poll(async () => (await page.getByRole('listitem').allTextContents()).findIndex(text => text.includes(cards[i].description))).toBe(position - 1);
  }
  await expect(page.getByRole('listitem').nth(i)).toContainText(cards[i].description);
 }
 await page.getByRole('button',{name:'排好了'}).click(); await recordCompletion(page, '独立完成'); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();
});
test('故事图片可拖动调整', async ({page}) => {
 await installChildFixtures(page); await page.goto('/child/exercise/story');
 const items = page.getByRole('listitem'); const before = await items.allTextContents();
 const first = items.nth(0).getByRole('button',{name:/拖动/}); const second = items.nth(1).getByRole('button',{name:/拖动/});
 const a = await first.boundingBox(); const b = await second.boundingBox();
 if (!a || !b) throw new Error('卡片不可见');
 await page.mouse.move(a.x + a.width / 2,a.y + a.height / 2); await page.mouse.down();
 await page.mouse.move(b.x + b.width / 2,b.y + b.height / 2,{steps:12}); await page.mouse.up();
 await expect.poll(async () => (await items.allTextContents())[0]).not.toBe(before[0]);
});
test('允许家长审核其他合理顺序并单独确认复述', async ({page}) => {
 await installChildFixtures(page,['ST008']); await page.goto('/child/exercise/story');
 await page.getByRole('button',{name:'排好了'}).click();
 await expect(page.getByText('结合画面判断合理顺序，允许其他合理安排。')).toBeVisible();
 await recordCompletion(page, '提示后完成');
 await recordCompletion(page, '独立完成'); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();
});
test('故事复述由家长记录', async ({page}) => {
 await installChildFixtures(page,['TEST-RECALL']); await page.goto('/child/exercise/story');
 await recordCompletion(page, '提示后完成'); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();
});
test('STR001 按固定图片讲述，由家长确认', async ({page}) => {
 await installChildFixtures(page,['STR001']); await page.goto('/child/exercise/story');
 await expect(page.getByRole('button',{name:'排好了'})).toHaveCount(0);
 for (const name of ['早上和家长出门','白天和朋友游戏','晚上回家分享']) await expect(page.getByRole('img',{name})).toBeVisible();
 await recordCompletion(page, '提示后完成'); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 1 颗星星'})).toBeVisible();
});
test('示范音频播放失败不记作已听示范', async ({page}) => {
 await page.addInitScript(() => { HTMLMediaElement.prototype.play = () => Promise.reject(new Error('blocked')); });
 await installChildFixtures(page,['TEST-RECALL']); await page.goto('/child/exercise/story');
 await page.getByRole('button',{name:'听示范故事'}).click();
 await expect(page.getByText('可以重试，或请大人读题。')).toBeVisible();
 await expect(page.getByText('保存未完成，请再试一次。')).toHaveCount(0);
 await recordCompletion(page, '独立完成'); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.locator('div[class*="success"]')).toBeVisible();
 const attempts = await page.evaluate(() => new Promise<{result:string;modelCount:number}[]>((resolve,reject) => {
  const open = indexedDB.open('language-playground'); open.onerror = () => reject(open.error);
  open.onsuccess = () => { const db = open.result; const request = db.transaction('attempts').objectStore('attempts').getAll(); request.onerror = () => reject(request.error); request.onsuccess = () => { resolve(request.result); db.close(); }; };
 }));
 expect(attempts).toHaveLength(1); expect(attempts[0]).toMatchObject({result:'independent',modelCount:0});
});
test('成功播放示范后刷新仍保留示范记录', async ({page}) => {
 await installChildFixtures(page,['TEST-RECALL']); await page.goto('/child/exercise/story');
 const model = page.getByRole('button',{name:'听示范故事'});
 await model.click(); await expect(model).toBeEnabled();
 await page.reload(); await openCompletion(page); await expect(page.getByRole('button',{name:'独立完成'})).toBeEnabled();
 await recordCompletion(page, '独立完成'); await page.getByRole('button',{name:'完成'}).click();
 await expect(page.locator('div[class*="success"]')).toBeVisible();
 const attempts = await page.evaluate(() => new Promise<{result:string;modelCount:number}[]>((resolve,reject) => {
  const open = indexedDB.open('language-playground'); open.onerror = () => reject(open.error);
  open.onsuccess = () => { const db = open.result; const request = db.transaction('attempts').objectStore('attempts').getAll(); request.onerror = () => reject(request.error); request.onsuccess = () => { resolve(request.result); db.close(); }; };
 }));
 expect(attempts).toHaveLength(1); expect(attempts[0]).toMatchObject({result:'modeled',modelCount:1});
});
