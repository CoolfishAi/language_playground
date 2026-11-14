import { expect, test } from '@playwright/test';

test('正式入口三模块均可开始训练并加载真实资源', async ({ page }) => {
  for (const moduleId of ['listen', 'speak', 'story']) {
    await page.goto(`/child/module/${moduleId}`);
    await page.getByRole('button', { name: /开始新游戏/ }).click();
    await expect(page).toHaveURL(/\/child\/exercise\//);
    await expect(page.getByRole('button', { name: '播放音频' })).toBeVisible();
    const picture = page.locator('main img').last();
    await expect(picture).toBeVisible();
    await expect.poll(() => picture.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await expect(page.getByText('草稿演示')).toHaveCount(0);
  }
});
