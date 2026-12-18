import {question,startAt,finishRemainder} from '../fixtures/official-course';
import { solveParentGate } from '../fixtures/parent-gate';
import { expect, test } from '../fixtures/official-test';

test('缺少原生 randomUUID 时仍可开始训练、保存观察和清除本地记录', async ({ page }) => {
 test.setTimeout(120000);
 await page.addInitScript(() => { Object.defineProperty(Crypto.prototype, 'randomUUID', { value: undefined, configurable: true }); });
 await page.goto('/child/module/listen');
 await page.getByRole('button', { name: '开始新游戏 →', exact: true }).click();
 await expect(page.getByRole('heading', { name: '请找到小猫', exact: true })).toBeVisible();
 const q=question('L001');const course=await startAt(page,q);
 await page.getByRole('button', { name: '小猫', exact: true }).click();
 await finishRemainder(page,course,q);
 await page.goto('/parent/gate');
 await solveParentGate(page);
 await page.getByRole('button', { name: '进入家长模式', exact: true }).click();
 await page.getByRole('link', { name: '家长观察', exact: true }).click();
 await page.getByLabel('具体表现和补充说明').fill('小批测试：主动描述小猫');
 await page.getByRole('button', { name: '保存观察', exact: true }).click();
 await expect(page.getByRole('article').filter({ hasText: '小批测试：主动描述小猫' })).toBeVisible();
 await page.getByRole('link', { name: '设置', exact: true }).click();
 await page.getByRole('button', { name: '清除本地数据', exact: true }).click();
 await page.getByRole('button', { name: '确认清除', exact: true }).click();
 await expect(page).toHaveURL(/\/child\/?$/);
 await expect(page.getByRole('link', { name: /听一听/ })).toBeVisible();
});
