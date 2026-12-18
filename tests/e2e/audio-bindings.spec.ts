import { expect, test } from '../fixtures/official-test';
import { bank, question, startAt, configure, ready, sortCards } from '../fixtures/official-course';
import { contentCourses } from '../fixtures/content-coverage';
import { audioTextEntries } from '../../src/lib/content/audio-text';
import { recordCompletion } from '../fixtures/child/completion';
import { createHash } from 'node:crypto';
import type { Locator, Page } from '@playwright/test';

declare global {
 interface Window {
  audioBindingEvents: { src: string; started: boolean }[];
  audioBindingElements: HTMLMediaElement[];
 }
}

test.beforeEach(async ({ page }) => {
 await page.addInitScript(() => {
  window.audioBindingEvents = [];
  window.audioBindingElements = [];
  const original = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
   const event = { src: this.src, started: false };
   window.audioBindingEvents.push(event);
   if (!window.audioBindingElements.includes(this)) window.audioBindingElements.push(this);
   this.addEventListener('playing', () => { event.started = true; }, { once: true });
   return original.call(this);
  };
 });
});

async function plays(page: Page, control: Locator, key: string): Promise<void> {
 const before = await page.evaluate(() => window.audioBindingEvents.length);
 // 按钮进入 error 态后 aria-label 变为「重试播放音频」，按名称定位的 control 会失效。
 // 先给目标按钮打稳定标记，重试时按标记重定位同一个按钮（避免多播放器选错）。
 const token = `play-token-${before}`;
 await control.evaluate((el, value) => el.setAttribute('data-play-token', value), token);
 const retryControl = page.locator(`[data-play-token="${token}"]`);
 let started = false;
 for (let attempt = 0; attempt < 3 && !started; attempt++) {
  await retryControl.click();
  await expect.poll(() => page.evaluate(() => window.audioBindingEvents.length)).toBe(before + attempt + 1);
  try {
   // 覆盖 AudioPlayer 内部 10s 超时（player.ts:95）与网络/解码余量。
   await expect.poll(() => page.evaluate(() => window.audioBindingEvents.at(-1)?.started), { timeout: 15_000 }).toBe(true);
   started = true;
  } catch {
   // 高负载下偶发 timeout/playback 错误使按钮进入 error 态；串行重试，至多 3 次。
  }
 }
 expect(started, `${key}: 音频在 3 次尝试后仍未开始播放`).toBe(true);
 const event = await page.evaluate(() => window.audioBindingEvents.at(-1));
 expect(event && new URL(event.src).pathname).toBe(bank.manifest.audio[key].src);
 expect(await page.evaluate(() => window.audioBindingElements.filter(audio => !audio.paused && !audio.ended).length)).toBeLessThanOrEqual(1);
 const response = await page.request.get(bank.manifest.audio[key].src);
 expect(response.ok()).toBe(true);
 expect(createHash('sha256').update(await response.body()).digest('hex')).toBe(bank.manifest.audio[key].contentHash);
}

test('追问可以独立暂停和继续，题干按钮保持对应题干', async ({ page }) => {
 const q = question('S001');
 if (q.moduleId !== 'speak') throw new Error('Expected speaking question');
 await startAt(page, q);
 await page.getByRole('button', { name: '下一个问题', exact: true }).click();
 await plays(page, page.getByRole('button', { name: '播放', exact: true }), q.followUpQuestions[0].audioKey);
 await expect(page.getByRole('button', { name: '暂停', exact: true })).toBeVisible();
 await page.getByRole('button', { name: '暂停', exact: true }).click();
 expect(await page.evaluate(() => window.audioBindingElements.every(audio => audio.paused))).toBe(true);
 await expect(page.getByRole('button', { name: '播放音频', exact: true })).toBeVisible();
 await plays(page, page.getByRole('button', { name: '继续播放', exact: true }), q.followUpQuestions[0].audioKey);
});

test('示范故事可以独立暂停和继续，不借用题干播放器', async ({ page }) => {
 const q = question('STR001');
 if (!('modelAudioKey' in q)) throw new Error('Expected story model');
 await startAt(page, q);
 await plays(page, page.getByRole('button', { name: '听示范故事', exact: true }), q.modelAudioKey);
 await expect(page.getByRole('button', { name: '暂停示范故事', exact: true })).toBeVisible();
 await page.getByRole('button', { name: '暂停示范故事', exact: true }).click();
 expect(await page.evaluate(() => window.audioBindingElements.every(audio => audio.paused))).toBe(true);
 await plays(page, page.getByRole('button', { name: '继续听示范故事', exact: true }), q.modelAudioKey);
});

test('题干控件始终播放题干，不把追问当作题干继续播放', async ({ page }) => {
 const q = question('S001');
 if (q.moduleId !== 'speak') throw new Error('Expected speaking question');
 await startAt(page, q);
 await plays(page, page.getByRole('button', { name: '播放音频', exact: true }), q.prompt.audioKey);
 await page.getByRole('button', { name: '暂停音频', exact: true }).click();
 await page.getByRole('button', { name: '下一个问题', exact: true }).click();
 await plays(page, page.getByRole('button', { name: '播放', exact: true }), q.followUpQuestions[0].audioKey);
 await expect(page.locator('[data-audio-state]')).toHaveAttribute('data-audio-state', 'idle');
 await plays(page, page.getByRole('button', { name: '播放音频', exact: true }), q.prompt.audioKey);
});

test('刷新后不续播旧追问，重听仍取本题题干', async ({ page }) => {
 const q = question('S001');
 if (q.moduleId !== 'speak') throw new Error('Expected speaking question');
 await startAt(page, q);
 await page.getByRole('button', { name: '下一个问题', exact: true }).click();
 await plays(page, page.getByRole('button', { name: '播放', exact: true }), q.followUpQuestions[0].audioKey);
 await page.reload();
 await ready(page, q);
 expect(await page.evaluate(() => window.audioBindingEvents)).toEqual([]);
 await plays(page, page.getByRole('button', { name: '重听', exact: true }), q.prompt.audioKey);
 await page.getByRole('button', { name: '暂停音频', exact: true }).click();
 await plays(page, page.getByRole('button', { name: '继续播放音频', exact: true }), q.prompt.audioKey);
});

for (const moduleId of ['listen', 'speak', 'story'] as const) {
 test(`${moduleId} 全部正式页面的题干、追问、对话、示范按文字取源`, async ({ page }, info) => {
  test.setTimeout(600_000);
  const target = bank.questions.filter(q => q.moduleId === moduleId);
  // Audio bindings can only be verified for clips that have actually been delivered.
  // Pending-audio exercises are covered by the formal playthrough + missing-audio
  // fallback tests; here we verify the delivered subset's text-to-source bindings.
  const expected = new Set(target.flatMap(audioTextEntries).map(entry => entry.key).filter(key => Boolean(bank.manifest.audio[key])));
  if (moduleId === 'listen') expected.add('common.encourage.v1');
  const played = new Set<string>();
  const has = (key: string): boolean => Boolean(bank.manifest.audio[key]);
  const verify = async (control: Locator, key: string): Promise<void> => {
   if (!has(key)) return;
   await plays(page, control, key);
   played.add(key);
  };
  for (const course of contentCourses(bank.questions, moduleId)) {
   await configure(page, course.questions[0]);
   for (const q of course.questions) {
    await test.step(q.id, async () => {
    await ready(page, q);
    const hasPrompt = has(q.prompt.audioKey);
    if (hasPrompt) {
     await verify(page.getByRole('button', { name: '播放音频', exact: true }), q.prompt.audioKey);
     await page.getByRole('button', { name: '暂停音频', exact: true }).click();
     await verify(page.getByRole('button', { name: '继续播放音频', exact: true }), q.prompt.audioKey);
    }
    if (q.moduleId === 'speak') {
     if (q.type === 'dialogue') {
      for (const [index, turn] of q.dialogueTurns.entries()) {
       if (index) {
        await page.getByRole('button', { name: '下一回合', exact: true }).click();
        expect(await page.evaluate(() => window.audioBindingElements.every(audio => audio.paused))).toBe(true);
       }
       if (turn.role !== 'child') {
        await expect(page.getByRole('status').filter({ hasText: turn.text })).toBeVisible();
        if (has(turn.audioKey)) {
         await verify(page.getByRole('button', { name: '播放这一句', exact: true }), turn.audioKey);
         await page.getByRole('button', { name: '暂停这一句', exact: true }).click();
         await verify(page.getByRole('button', { name: '继续播放这一句', exact: true }), turn.audioKey);
        }
       }
      }
     }
     for (const followUp of q.followUpQuestions) {
      await page.getByRole('button', { name: '下一个问题', exact: true }).click();
      expect(await page.evaluate(() => window.audioBindingElements.every(audio => audio.paused))).toBe(true);
      await expect(page.getByRole('status').filter({ hasText: followUp.text })).toBeVisible();
      if (has(followUp.audioKey)) {
       await verify(page.getByRole('button', { name: '播放', exact: true }), followUp.audioKey);
       await page.getByRole('button', { name: '暂停', exact: true }).click();
       await verify(page.getByRole('button', { name: '继续播放', exact: true }), followUp.audioKey);
       await expect(page.locator('[data-audio-state]')).toHaveAttribute('data-audio-state', 'idle');
      }
     }
     if (q.followUpQuestions.length > 1) {
      await page.getByRole('button', { name: '上一个问题', exact: true }).click();
      expect(await page.evaluate(() => window.audioBindingElements.every(audio => audio.paused))).toBe(true);
      await verify(page.getByRole('button', { name: '播放', exact: true }), q.followUpQuestions[q.followUpQuestions.length - 2].audioKey);
     }
    }
    if (q.type === 'picture_order') {
     if (q.orderRule.kind === 'accepted_sequences') await sortCards(page, q);
     else {
      await page.getByRole('button', { name: '排好了', exact: true }).click();
      await recordCompletion(page, '独立完成');
     }
    }
    if ('modelAudioKey' in q && has(q.modelAudioKey)) {
     await verify(page.getByRole('button', { name: '听示范故事', exact: true }), q.modelAudioKey);
     await page.getByRole('button', { name: '暂停示范故事', exact: true }).click();
     await verify(page.getByRole('button', { name: '继续听示范故事', exact: true }), q.modelAudioKey);
     await expect(page.locator('[data-audio-state]')).toHaveAttribute('data-audio-state', 'idle');
     if (hasPrompt) await verify(page.getByRole('button', { name: '播放音频', exact: true }), q.prompt.audioKey);
    }
    // Existing content currently has text-only hints. Future keyed hints must also be exercised.
    for (const hint of q.hints) {
     if (!q.hints.some(item => item.audioKey && has(item.audioKey))) break;
     await page.getByRole('button', { name: '提示', exact: true }).click();
     if (hint.audioKey && has(hint.audioKey)) await verify(page.getByRole('dialog').getByRole('button', { name: '播放提示', exact: true }), hint.audioKey);
     await page.getByRole('dialog').getByRole('button', { name: '我再试试', exact: true }).click();
    }
     if (q.id === 'L001' && q.type === 'picture_select') {
      const answer = q.options.find(option => q.acceptedOptionIds.includes(option.id));
      if (!answer) throw new Error('Missing correct choice');
      await page.getByRole('button', { name: answer.label, exact: true }).click();
     } else if (q.moduleId === 'speak' || q.moduleId === 'story' || q.type === 'instruction_parent_confirm') {
      await recordCompletion(page, '本次未完成');
     } else await page.getByRole('button', { name: '跳过', exact: true }).click();
     await page.getByRole('button', { name: '完成', exact: true }).click();
     if (q.id === 'L001') {
      const src = bank.manifest.audio['common.encourage.v1'].src;
      await expect.poll(() => page.evaluate(path => window.audioBindingEvents.some(event => new URL(event.src).pathname === path && event.started), src)).toBe(true);
      played.add('common.encourage.v1');
     }
     await page.getByRole('button', { name: '下一题', exact: true }).click();
     expect(await page.evaluate(() => window.audioBindingElements.every(audio => audio.paused))).toBe(true);
    });
   }
   await expect(page.getByRole('heading', { name: '你完成啦！', exact: true })).toBeVisible();
   await expect(page).toHaveURL(url => url.pathname.replace(/\/$/, '') === '/child/result', { timeout: 15_000 });
   // The heading can render before lazy artwork starts its request. Firefox can
   // report a truncated image if the next hard navigation interrupts that load.
   const resultArtwork = page.locator('main img[src*="celebration"]');
   await expect(resultArtwork).toBeVisible();
   await resultArtwork.scrollIntoViewIfNeeded();
   await expect.poll(() => resultArtwork.evaluate(image => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0), { timeout: 15_000 }).toBe(true);
   await resultArtwork.evaluate(async image => {
    if (!(image instanceof HTMLImageElement)) throw new Error('Expected result image');
    await image.decode();
   });
   // A visible result can precede the end of its RSC request. Let that navigation
   // settle before configure() replaces the document for the next course.
   await page.waitForLoadState('networkidle');
  }
  expect([...played].sort()).toEqual([...expected].sort());
  await info.attach(`${moduleId}-audio-bindings`, { body: JSON.stringify({ moduleId, questions: target.map(q => q.id), played: [...played].sort(), files: Object.fromEntries([...played].map(key => [key, { src: bank.manifest.audio[key].src, sha256: bank.manifest.audio[key].contentHash }])) }), contentType: 'application/json' });
 });
}

test('切换追问后停止上一句，当前播放按钮对应当前文字', async ({ page }) => {
 const q = question('S001');
 if (q.moduleId !== 'speak') throw new Error('Expected speaking question');
 await startAt(page, q);
 await page.getByRole('button', { name: '下一个问题', exact: true }).click();
 await plays(page, page.getByRole('button', { name: '播放', exact: true }), q.followUpQuestions[0].audioKey);
 await page.getByRole('button', { name: '下一个问题', exact: true }).click();
 expect(await page.evaluate(() => window.audioBindingElements.every(audio => audio.paused))).toBe(true);
 await expect(page.getByText(q.followUpQuestions[1].text, { exact: true })).toBeVisible();
 await plays(page, page.getByRole('button', { name: '播放', exact: true }), q.followUpQuestions[1].audioKey);
});
