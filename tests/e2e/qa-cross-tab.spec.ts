import { expect, test } from '../fixtures/child/test';
import { solveParentGate } from '../fixtures/parent-gate';
import { installChildFixtures } from '../fixtures/child/bundle';
import type { Page } from '@playwright/test';

async function rows(page: Page, store: string): Promise<unknown[]> {
 return page.evaluate(name => new Promise((resolve, reject) => {
  const request = indexedDB.open('language-playground');
  request.onerror = () => reject(request.error);
  request.onsuccess = () => { const db = request.result; const query = db.transaction(name).objectStore(name).getAll(); query.onsuccess = () => { resolve(query.result); db.close(); }; query.onerror = () => reject(query.error); };
 }), store);
}

test('同场次两个标签页分叉结算只保留首次结果和一次奖励', async ({page, context}) => {
 const other = await context.newPage();
 const errors: string[] = [];
 other.on('pageerror', e => errors.push(e.message));
 other.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
 await installChildFixtures(page, ['L001']); await installChildFixtures(other, ['L001']);
 await page.goto('/child/module/listen'); await page.getByRole('button', {name:'开始新游戏 →'}).click();
 await expect(page).toHaveURL(/session=[^&]+/); await other.goto(page.url());
 await expect(other.getByRole('button', {name:'小猫'})).toBeVisible();
 // Both copies already hold the same attempt before either commits.
 await other.getByRole('button', {name:'小猫'}).click();
 await page.getByRole('button', {name:'跳过'}).click(); await page.getByRole('button', {name:'完成'}).click();
 await expect(page.getByRole('img', {name:'获得 0 颗星星'})).toBeVisible();
 await other.getByRole('button', {name:'完成'}).click();
 await expect(other.getByRole('img', {name:'获得 0 颗星星'})).toBeVisible();
 const attempts = await rows(page, 'attempts') as {result:string; stars:number}[];
 const rewards = await rows(page, 'rewards') as {stars:number}[];
 expect(attempts).toHaveLength(1); expect(attempts[0].result).toBe('not_completed'); expect(attempts[0].stars).toBe(0);
 expect(rewards).toHaveLength(1); expect(rewards[0].stars).toBe(0); expect(errors).toEqual([]);
 await other.close();
});

test('清除后旧标签页不能恢复或重新写入旧场次', async ({page, context}) => {
 const parent = await context.newPage(); const errors: string[] = [];
 parent.on('pageerror', e => errors.push(e.message)); parent.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
 await installChildFixtures(page, ['L001']); await page.goto('/child/module/listen');
 await page.getByRole('button', {name:'开始新游戏 →'}).click(); await expect(page).toHaveURL(/session=[^&]+/); const oldUrl = page.url();
 await parent.goto('/parent/settings'); await solveParentGate(parent); await parent.getByRole('button', {name:'进入家长模式'}).click();
 await parent.getByRole('button', {name:'清除本地数据'}).click(); await parent.getByRole('button', {name:'确认清除'}).click(); await expect(parent).toHaveURL(/\/child/);
 // The pre-clear page still has its old in-memory attempt; exercise its write path.
 await page.getByRole('button', {name:'小猫'}).click();
 await expect(page.getByRole('alert').filter({hasText:'保存未完成'})).toBeVisible();
 expect(await rows(page, 'sessions')).toHaveLength(0); expect(await rows(page, 'attempts')).toHaveLength(0); expect(await rows(page, 'rewards')).toHaveLength(0);
 await page.goto(oldUrl.replace('&new=1','')); // 恢复路径（无 new=1）不得重建
  await expect(page.getByText('当前游戏无法继续，请返回重新开始。')).toBeVisible();
 // H6：不可重试错误主区必须有可操作出口（重新开始 + 返回首页），且不出现网络重试按钮
 await expect(page.getByRole('button', {name:'重新开始'})).toBeVisible();
 await expect(page.getByRole('link', {name:'返回首页'})).toBeVisible();
 await expect(page.getByRole('button', {name:'再试一次'})).toHaveCount(0);
 expect(await rows(page, 'sessions')).toHaveLength(0); expect(errors).toEqual([]); await parent.close();
});
