import { expect, test } from '@playwright/test';
test('首页展示儿童训练入口', async ({ page }) => {
 const errors: string[] = [];
 page.on('pageerror', error => errors.push(error.message));
 page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
 const response = await page.goto('/');
 expect(response?.status()).toBe(200);
 await expect(page).toHaveTitle('语言小乐园');
 await expect(page.getByRole('heading', { level: 1, name: '今天想玩什么？' })).toBeVisible();
 await expect(page.getByRole('link', { name: /听一听/ })).toHaveAttribute('href', '/child/module/listen');
 expect(errors).toEqual([]);
});
