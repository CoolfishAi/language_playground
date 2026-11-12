import { expect, test } from '../fixtures/child/test';
import { installChildFixtures } from '../fixtures/child/bundle';
test('完成场次后模块显示当前关卡及完成标记', async ({page}) => {
 await installChildFixtures(page,['L001']); await page.goto('/child/module/listen');
 await expect(page.getByText('L1 关卡')).toBeVisible(); await expect(page.getByText('还没全部玩过')).toBeVisible();
 await page.getByRole('button',{name:'开始新游戏 →'}).click(); await page.getByRole('button',{name:'小猫'}).click(); await page.getByRole('button',{name:'完成'}).click();
 await page.getByRole('button',{name:'下一题'}).click(); await page.getByRole('link',{name:'再玩一次'}).click();
 await expect(page.getByText('L1 关卡')).toBeVisible(); await expect(page.getByText('已完成',{exact:true})).toBeVisible();
});
test('新用户故事模块显示 L2 关卡', async ({page}) => {
 await installChildFixtures(page,['ST001']); await page.goto('/child/module/story');
 await expect(page.getByText('L2 关卡')).toBeVisible(); await expect(page.getByText('还没全部玩过')).toBeVisible();
});
