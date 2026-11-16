import { expect, test } from '@playwright/test';

// P0-2（H6/L5）：异常页面必须有可操作出口，且归因与文案一致。
test('坏会话训练页提供重新开始与返回首页', async ({ page }) => {
 await page.goto('/child/exercise/L001?module=listen&session=does-not-exist');
 await expect(page.getByText('当前游戏无法继续，请返回重新开始。')).toBeVisible();
 await expect(page.getByRole('button', { name: '重新开始' })).toBeVisible();
 await expect(page.getByRole('link', { name: '返回首页' })).toBeVisible();
 await expect(page.getByRole('button', { name: '再试一次' })).toHaveCount(0);
 await page.getByRole('button', { name: '重新开始' }).click();
 await expect(page).toHaveURL(/new=1/);
 await expect(page.getByRole('progressbar', { name: '训练进度' })).toBeVisible();
});

test('结果页读取失败提供重新读取与返回首页', async ({ page }) => {
 await page.goto('/child/result?session=does-not-exist');
 await expect(page.getByText('暂时无法读取结果')).toBeVisible();
 await expect(page.getByRole('button', { name: '重新读取' })).toBeVisible();
 await expect(page.getByRole('link', { name: '返回首页' })).toBeVisible();
});

test('断网训练页保留网络归因与重试出口', async ({ page, context }) => {
 await context.route('**/content/published.json', route => route.abort());
 await page.goto('/child/exercise/L001?module=listen&session=new&new=1');
 await expect(page.getByText('暂时无法加载游戏')).toBeVisible();
 await expect(page.getByRole('button', { name: '再试一次' })).toBeVisible();
 await expect(page.getByRole('link', { name: '返回首页' })).toBeVisible();
});
