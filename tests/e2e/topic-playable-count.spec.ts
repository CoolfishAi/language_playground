import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { effectiveLevel, playableCount, playablePool } from '../../src/lib/content/playable-pool';

// P0-1 验收（2026-11-18 口径更新）：24 个主题逐一断言
// 「卡片数字 === 该主题全部难度档题数之和」（cardExpected）。
// 一局仍只玩当前难度档，故 progressbar 最大值 === 当前难度档题数（sessionExpected），
// 两者分开校验，不再要求相等。
const published = JSON.parse(readFileSync('public/content/published.json', 'utf8')) as {
 questions: { id: string; moduleId: 'listen'|'speak'|'story'; skillId: string; difficulty: number; mode: string; version: number }[];
};
const catalog = JSON.parse(readFileSync('content/topic-catalog.json', 'utf8')) as {
 skills: { id: string; moduleId: 'listen'|'speak'|'story'; title: string }[];
};
const DEFAULT_PLAN = { listen: { difficulty: 1, mode: 'teaching' }, speak: { difficulty: 1, mode: 'teaching' }, story: { difficulty: 2, mode: 'teaching' } } as const;

for (const skill of catalog.skills) {
 test(`卡片数字 === 训练进度最大值：${skill.moduleId} · ${skill.title}`, async ({ page }) => {
  const plan = DEFAULT_PLAN[skill.moduleId];
  const pool = playablePool(published.questions, skill.moduleId, { mode: plan.mode, themes: [] });
  const skillPool = pool.filter(question => question.skillId === skill.id);
  const level = effectiveLevel(skillPool, plan.difficulty);
  const cardExpected = skillPool.length;
  const sessionExpected = level === undefined ? 0 : playableCount(skillPool, skill.id, level);
  await page.goto(`/child/module/${skill.moduleId}`);
  const card = page.locator(`[data-topic-id="${skill.id}"]`);
  await expect(card).toBeVisible();
  if (cardExpected === 0) {
   await expect(card).toBeDisabled();
   expect(Number(await card.getAttribute('data-playable-count'))).toBe(0);
   return;
  }
  expect(Number(await card.getAttribute('data-playable-count'))).toBe(cardExpected);
  await card.click();
  await page.getByRole('button', { name: '开始新游戏 →' }).click();
  const progress = page.getByRole('progressbar', { name: '训练进度' });
  await expect(progress).toBeVisible();
  expect(Number(await progress.getAttribute('aria-valuemax'))).toBe(sessionExpected);
 });
}

test('全程跳过的一局不计入完成（H2）', async ({ page }) => {
 await page.goto('/child/module/listen');
 const card = page.locator('[data-topic-id="animal_recognition"]');
 await expect(card).toBeVisible();
 await card.click();
 await page.getByRole('button', { name: '开始新游戏 →' }).click();
 await expect(page.getByRole('progressbar', { name: '训练进度' })).toBeVisible();
 // 逐题跳过直到结算页：跳过 → 完成 → 下一题（若有）
 const done = page.getByRole('heading', { name: '你完成啦！' });
 for (let step = 0; step < 30; step += 1) {
  if (await done.isVisible().catch(() => false)) break;
  const skip = page.getByRole('button', { name: '跳过', exact: true });
  if (await skip.isVisible().catch(() => false)) { await skip.click({ timeout: 5000 }).catch(() => {}); continue; }
  const finish = page.getByRole('button', { name: '完成', exact: true });
  if (await finish.isVisible().catch(() => false)) { await finish.click({ timeout: 5000 }).catch(() => {}); continue; }
  const next = page.getByRole('button', { name: '下一题', exact: true });
  if (await next.isVisible().catch(() => false)) {
   try { await expect(next).toBeEnabled({ timeout: 4000 }); await next.click({ timeout: 4000 }); } catch { /* 结算页已渲染 */ }
   continue;
  }
  await page.waitForTimeout(300);
 }
 await expect(done).toBeVisible({ timeout: 15000 });
 await page.goto('/child/module/listen');
 await page.locator('[data-topic-id="animal_recognition"]').click();
 await expect(page.getByText('还没全部玩过')).toBeVisible();
 await expect(page.getByText('已完成')).toHaveCount(0);
});
