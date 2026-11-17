import { test, expect } from '@playwright/test';
import { solveParentGate } from '../fixtures/parent-gate';

for (const { width, columns } of [{ width: 375, columns: 1 }, { width: 1024, columns: 3 }]) {
 test(`训练主题在 ${width}px 显示 ${columns} 列并支持保存`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 });
  await page.goto('/parent/plan');
  await solveParentGate(page);
  await page.getByRole('button', { name: '进入家长模式' }).click();
  const nav = page.getByRole('navigation', { name: '家长中心导航' });
  const navBox = await nav.boundingBox();
  const headingBox = await page.getByRole('heading', { name: '训练计划', exact: true }).boundingBox();
  expect(navBox).not.toBeNull();
  expect(headingBox).not.toBeNull();
  if (!navBox || !headingBox) throw new Error('家长导航或内容未显示');
  if (width >= 1024) expect(navBox.x + navBox.width).toBeLessThanOrEqual(headingBox.x);
  else expect(navBox.y + navBox.height).toBeLessThanOrEqual(headingBox.y);
  const navBoxes = await nav.getByRole('link').evaluateAll(nodes => nodes.map(node => {
   const rect = node.getBoundingClientRect();
   return { y: rect.y, height: rect.height };
  }));
  // 2026-11-16 修正为当前导航实态：≤767 网格 2 行（6 项 minmax(72px)），桌面侧栏 6 行
  expect(new Set(navBoxes.map(rect => Math.round(rect.y))).size).toBe(width < 768 ? 2 : 6);
  expect(navBoxes.every(rect => rect.height >= 48)).toBe(true);
  const group = page.getByRole('group', { name: '训练主题（不选表示全部）' }).first();
  const difficulty = await page.locator('#listen-difficulty').boundingBox();
  const mode = await page.locator('#listen-mode').boundingBox();
  expect(difficulty).not.toBeNull();
  expect(mode).not.toBeNull();
  if (!difficulty || !mode) throw new Error('训练计划控件未显示');
  if (columns === 1) expect(mode.y).toBeGreaterThan(difficulty.y);
  else expect(mode.x).toBeGreaterThan(difficulty.x);
  const labels = group.locator('label');
  await expect(labels).toHaveCount(9);
  const rects = await labels.evaluateAll(nodes => nodes.slice(0, 3).map(node => {
   const rect = node.getBoundingClientRect();
   return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
  }));
  expect(new Set(rects.map(rect => Math.round(rect.x))).size).toBe(columns);
  expect(rects.every(rect => rect.height >= 48)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await group.getByLabel('认识动物').check();
  await page.getByRole('button', { name: '保存听一听' }).click();
  await expect(page.getByText('已保存')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('认识动物')).toBeChecked();
 });
}
