import { expect, test } from '@playwright/test';
import { solveParentGate } from '../fixtures/parent-gate';
test('首页展示儿童训练入口', async ({ page }) => {
 const errors: string[] = [];
 page.on('pageerror', error => errors.push(error.message));
 page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
 const response = await page.goto('/');
 expect(response?.status()).toBe(200);
 await expect(page).toHaveTitle('语言小乐园');
 await expect(page.getByRole('heading', { level: 1, name: '今天想玩什么？' })).toBeVisible();
 await expect(page.getByRole('link', { name: /听一听/ })).toHaveAttribute('href', /^\/child\/module\/listen\/?$/);
 expect(errors).toEqual([]);
});

test('首页模块文字遵循设计间距与手机字号', async ({ page }) => {
 await page.setViewportSize({ width: 375, height: 900 });
 await page.goto('/child');
 const listen = page.getByRole('link', { name: /听一听/ });
 const title = listen.locator('strong');
 const description = listen.locator('small');
 await expect(description).toHaveCSS('font-size', '20px');
 const titleBox = await title.boundingBox();
 const descriptionBox = await description.boundingBox();
 expect(Math.round(descriptionBox!.y - titleBox!.y - titleBox!.height)).toBe(16);
});

test('正式家长概览显示设计中的品牌与模块插画', async ({ page }) => {
 await page.setViewportSize({ width: 1024, height: 768 });
 await page.goto('/parent/gate');
 await solveParentGate(page);
 await page.getByRole('button', { name: '进入家长模式' }).click();
 await expect(page.getByRole('heading', { name: '今日概览' })).toBeVisible();
 await expect(page.locator('header img[src*="logo"]')).toBeVisible();
 await expect(page.getByRole('navigation', { name: '家长中心导航' }).locator('img[src*="mascot"]')).toBeVisible();
 await expect(page.locator('main img[src*="listen"]')).toBeVisible();
});

test('家长概览操作在手机竖排并保持主次层级', async ({ page }) => {
 await page.setViewportSize({ width: 375, height: 900 });
 await page.goto('/parent/gate');
 await solveParentGate(page);
 await page.getByRole('button', { name: '进入家长模式' }).click();
 const history = page.getByRole('link', { name: '查看全部记录' });
 const observation = page.getByRole('link', { name: '记录家长观察' });
 await expect(observation).toHaveAttribute('data-variant', 'primary');
 const first = await history.boundingBox();
 const second = await observation.boundingBox();
 expect(first!.width).toBeGreaterThan(300);
 expect(second!.width).toBe(first!.width);
 expect(second!.y).toBeGreaterThanOrEqual(first!.y + first!.height);
});
