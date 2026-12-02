import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

for (const width of [320, 375, 768, 1440]) {
  test(`玩一玩栏目和小游戏页面在 ${width}px 下不横向溢出`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1024 });
    mkdirSync('output/playwright/play', { recursive: true });
    const pages: Record<string, string> = {
      '/child': 'home',
      '/child/play': 'play-hub',
      '/child/play/games': 'play-catalog',
      '/child/play/a1': 'play-a1',
      '/child/play/a2': 'play-a2',
      '/child/play/a3': 'play-a3',
      '/child/play/a4': 'play-a4',
      '/child/play/a5': 'play-a5',
      '/child/play/a6': 'play-a6',
      '/child/play/b1': 'play-b1',
      '/child/play/b2': 'play-b2',
      '/child/play/b3': 'play-b3',
      '/child/play/b4': 'play-b4',
      '/child/play/b5': 'play-b5',
      '/child/play/c1': 'play-c1',
      '/child/play/c2': 'play-c2',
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

test('数字小侦探 5×5 在 320px 仍保持 48px 触摸目标', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/child/play/schulte');
  for (let value = 1; value <= 9; value++) await page.getByRole('button', { name: `数字 ${value}`, exact: true }).click();
  await expect(page.getByRole('status')).toContainText('第 1 关完成');
  for (let value = 1; value <= 16; value++) await page.getByRole('button', { name: `数字 ${value}`, exact: true }).click();
  await expect(page.getByRole('status')).toContainText('第 2 关完成');
  const cells = page.getByRole('group', { name: '数字格子' }).getByRole('button');
  await expect(cells).toHaveCount(25);
  const boxes = await cells.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect()));
  for (const box of boxes) {
    expect(box.width).toBeGreaterThanOrEqual(48);
    expect(box.height).toBeGreaterThanOrEqual(48);
  }
});
