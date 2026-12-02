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
      '/child/play/c3': 'play-c3',
      '/child/play/c4': 'play-c4',
      '/child/play/c5': 'play-c5',
      '/child/play/d1': 'play-d1',
      '/child/play/d2': 'play-d2',
      '/child/play/d3': 'play-d3',
      '/child/play/d4': 'play-d4',
      '/child/play/d5': 'play-d5',
      '/child/play/e1': 'play-e1',
      '/child/play/e2': 'play-e2',
      '/child/play/e3': 'play-e3',
      '/child/play/e4': 'play-e4',
      '/child/play/f1': 'play-f1',
      '/child/play/f2': 'play-f2',
      '/child/play/f3': 'play-f3',
      '/child/play/f4': 'play-f4',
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

test('F1–F4 在 320px 仍保持 48px 触摸目标', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 320, height: 800 });

  await page.goto('/child/play/f1?level=0&pieces=6&limit=30&preview=0');
  await page.getByRole('button', { name: '开始拼图' }).click();
  for (const box of await page.locator('[data-slot-index]').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect()))) {
    expect(box.width).toBeGreaterThanOrEqual(48);
    expect(box.height).toBeGreaterThanOrEqual(48);
  }
  for (const box of await page.getByRole('list', { name: '待拼碎片' }).locator('button').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect()))) {
    expect(box.width).toBeGreaterThanOrEqual(48);
    expect(box.height).toBeGreaterThanOrEqual(48);
  }

  await page.goto('/child/play/f2?level=0&size=8&treasures=3&seed=20261202&limit=30');
  await page.getByRole('button', { name: '出发寻宝' }).click();
  for (const box of await page.locator('[data-maze-cell]').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect()))) {
    expect(box.width).toBeGreaterThanOrEqual(48);
    expect(box.height).toBeGreaterThanOrEqual(48);
  }

  await page.goto('/child/play/f3?level=0&size=7&numbers=10&seed=20261202&limit=30');
  await page.getByRole('button', { name: '按顺序出发' }).click();
  for (const box of await page.getByRole('group', { name: /数字迷宫/ }).locator('[data-maze-cell]').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect()))) {
    expect(box.width).toBeGreaterThanOrEqual(48);
    expect(box.height).toBeGreaterThanOrEqual(48);
  }

  await page.goto('/child/play/f4?notify=0');
  for (const box of await page.getByRole('group', { name: '选择专注时长' }).getByRole('button').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect()))) {
    expect(box.width).toBeGreaterThanOrEqual(48);
    expect(box.height).toBeGreaterThanOrEqual(48);
  }
});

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
