import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

for (const width of [375, 768, 1440]) {
  test(`玩一玩栏目和小游戏页面在 ${width}px 下不横向溢出`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1024 });
    mkdirSync('output/playwright/play', { recursive: true });
    const pages: Record<string, string> = {
      '/child': 'home',
      '/child/play': 'play-hub',
      '/child/play/schulte': 'play-schulte',
      '/child/play/find': 'play-find',
      '/child/play/memory': 'play-memory',
    };
    for (const [path, name] of Object.entries(pages)) {
      await page.goto(path);
      await expect(page.locator('main h1')).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page.waitForTimeout(300);
      await page.screenshot({ path: `output/playwright/play/${name}-${width}.png`, fullPage: true });
    }
    await page.goto('/child');
    const play = page.getByRole('region', { name: '玩一玩' });
    await expect(play).toBeVisible();
    const cta = play.getByRole('link', { name: '去玩一玩 →' });
    const box = await cta.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(48);
    expect(box!.width).toBeGreaterThanOrEqual(48);
  });
}
