import { readFileSync } from 'node:fs';
import { solveParentGate } from '../fixtures/parent-gate';
import { createHash } from 'node:crypto';
import { expect, test } from '../fixtures/official-test';
import { parsePublishedBundle } from '../../src/lib/content/published-bundle';
import { chooseParentOption } from '../fixtures/parent-select';

const bundle = parsePublishedBundle(JSON.parse(readFileSync('public/content/published.json', 'utf8')));
for (const id of ['L002', 'L003', 'L004', 'L005', 'L006', 'L007']) {
 test(`${id} 正式页面播放校正后的真实文件`, async ({ page }) => {
  const question = bundle.questions.find(q => q.id === id);
  if (!question) throw new Error('Missing corrected question');
  if (question.difficulty !== 1) {
   await page.goto('/parent/gate?next=/parent/plan');
   await solveParentGate(page);
   await page.getByRole('button', { name: '进入家长模式' }).click();
   await chooseParentOption(page, page.locator('#listen-difficulty'), `L${question.difficulty}`);
   await page.getByRole('button', { name: '保存听一听', exact: true }).click();
   await expect(page.getByText('已保存', { exact: true })).toBeVisible();
  }
  await page.goto('/child/module/listen');
  await page.getByRole('button', { name: '开始新游戏 →', exact: true }).click();
  const prior = bundle.questions.filter(q => q.moduleId === 'listen' && q.difficulty === question.difficulty && q.mode === 'teaching');
  for (const q of prior.slice(0, prior.findIndex(q => q.id === id))) {
   await expect(page.getByRole('heading', { level: 1, name: q.prompt.text, exact: true })).toBeVisible();
   await page.getByRole('button', { name: '跳过', exact: true }).click();
   await page.getByRole('button', { name: '完成', exact: true }).click();
   await page.getByRole('button', { name: '下一题', exact: true }).click();
  }
  await expect(page.getByRole('heading', { level: 1, name: question.prompt.text, exact: true })).toBeVisible();
  const expected = bundle.manifest.audio[question.prompt.audioKey];
  const requested = page.waitForRequest(request => new URL(request.url()).pathname === expected.src);
  await page.getByRole('button', { name: '播放音频', exact: true }).click();
  await requested;
  await expect(page.locator('[data-audio-state]')).toHaveAttribute('data-audio-state', /playing|ended/);
  const response = await page.request.get(expected.src);
  expect(response.ok()).toBe(true);
  expect(createHash('sha256').update(await response.body()).digest('hex')).toBe(expected.contentHash);
 });
}
