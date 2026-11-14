import { expect, test } from '../fixtures/child/test';

test('缺少原生 randomUUID 时仍可开始训练、保存观察和清除演示记录', async ({ page }) => {
 await page.addInitScript(() => { Object.defineProperty(Crypto.prototype, 'randomUUID', { value: undefined, configurable: true }); });
 await page.goto('/demo/child/module/listen');
 await page.getByRole('button', { name: '开始新游戏 →', exact: true }).click();
 await expect(page.getByRole('heading', { name: '请找到小猫', exact: true })).toBeVisible();
 await page.goto('/demo/child/exercise/L001?module=listen&new=1&single=1');
 await page.getByRole('button', { name: '小猫', exact: true }).click();
 await page.getByRole('button', { name: '完成', exact: true }).click();
 await expect(page.getByLabel('获得 1 颗星星')).toBeVisible();
 await page.getByRole('button', { name: '下一题', exact: true }).click();
 await expect(page.getByRole('heading', { name: '你完成啦！', exact: true })).toBeVisible();
 await page.goto('/demo/parent/gate');
 await page.getByLabel('3 + 4 = ?').fill('7');
 await page.getByRole('button', { name: '进入家长模式', exact: true }).click();
 await page.getByRole('link', { name: '家长观察', exact: true }).click();
 await page.getByLabel('具体表现和补充说明').fill('小批测试：主动描述小猫');
 await page.getByRole('button', { name: '保存观察', exact: true }).click();
 await expect(page.getByRole('article').filter({ hasText: '小批测试：主动描述小猫' })).toBeVisible();
 await page.getByRole('link', { name: '设置', exact: true }).click();
 await page.getByRole('button', { name: '清除本地数据', exact: true }).click();
 await page.getByRole('button', { name: '确认清除', exact: true }).click();
 await expect(page).toHaveURL(/\/demo\/child$/);
 await expect(page.getByRole('link', { name: /听一听/ })).toBeVisible();
});
