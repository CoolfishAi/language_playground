import { recordCompletion } from '../fixtures/child/completion';
import { gotoAfterSettling, reloadAfterSettling } from '../fixtures/settled-navigation';
import { expect, test } from '../fixtures/child/test';
import { parseDemoBundle } from '../../src/lib/content/demo-bundle';
import type { Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';

async function observePlayback(page: Page): Promise<void> {
 await page.addInitScript(() => {
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
   this.addEventListener('playing', () => {
    document.documentElement.dataset.playedSrc = this.currentSrc;
   }, { once: true });
   return play.call(this);
  };
 });
}

test('141 条真实候选 MP3 均可浏览器解码且未进入正式发布包', async ({ page }) => {
 test.setTimeout(90000);
 await gotoAfterSettling(page, '/demo');
 const bundle = parseDemoBundle(await (await page.request.get('/content/demo.json')).json());
 const audio = Object.values(bundle.manifest.audio);
 expect(audio).toHaveLength(141);
 expect(audio.every(item => item.status === 'draft' && item.provider === 'doubao')).toBe(true);
 const decoded = await page.evaluate(async entries => {
  const context = new AudioContext();
  try {
   for (const item of entries) {
    const response = await fetch(item.src);
    if (!response.ok || !response.headers.get('content-type')?.includes('audio/mpeg')) throw new Error(`Invalid MP3 response: ${item.src}`);
    const buffer = await context.decodeAudioData(await response.arrayBuffer());
    if (buffer.numberOfChannels !== 1 || Math.abs(buffer.duration * 1000 - item.durationMs) > 150) throw new Error(`Invalid decoded audio: ${item.src}`);
   }
   return entries.length;
  } finally { await context.close(); }
 }, audio);
 expect(decoded).toBe(141);
 expect((await (await page.request.get('/content/published.json')).json()).questions).toEqual([]);
});

test('三个模块真实语音可手动播放、暂停、重听与刷新恢复', async ({ page }) => {
 await observePlayback(page);
 const bundle = parseDemoBundle(await (await page.request.get('/content/demo.json')).json());
 const requests: string[] = [];
 page.on('request', request => { if (request.url().includes('/assets/demo-audio/')) requests.push(request.url()); });
 await gotoAfterSettling(page, '/demo/child/exercise/L001?module=listen&new=1&single=1');
 await expect(page.getByRole('button', { name: '播放音频', exact: true })).toBeVisible();
 expect(requests).toEqual([]);
 await page.getByRole('button', { name: '播放音频', exact: true }).click();
 await expect(page.locator('html')).toHaveAttribute('data-played-src', new RegExp('listen.L001.prompt.v1'));
 await page.getByRole('button', { name: '暂停音频', exact: true }).click();
 await expect(page.getByRole('button', { name: '继续播放音频', exact: true })).toBeVisible();
 await page.getByRole('button', { name: '重听', exact: true }).click();
 await expect(page.getByRole('button', { name: '暂停音频', exact: true })).toBeVisible();
 // Refresh is available while image optimization/media requests are still in flight.
 await page.reload({waitUntil:'domcontentloaded'});
 await expect(page.getByRole('button', { name: '播放音频', exact: true })).toBeVisible();
 await expect(page.locator('html')).not.toHaveAttribute('data-played-src');

 await gotoAfterSettling(page, '/demo/child/exercise/S001?module=speak&new=1&single=1');
 await page.getByRole('button', { name: '下一个问题', exact: true }).click();
 await page.getByRole('button', { name: '播放', exact: true }).click();
 const speak = bundle.questions.find(q => q.id === 'S001');
 if (!speak || !('followUpQuestions' in speak)) throw new Error('Missing follow-up');
 await expect(page.locator('html')).toHaveAttribute('data-played-src', new RegExp(speak.followUpQuestions[0].audioKey));

 const dialogue = bundle.questions.find(q => q.type === 'dialogue' && q.dialogueTurns[0].role !== 'child');
 if (!dialogue || dialogue.type !== 'dialogue' || dialogue.dialogueTurns[0].role === 'child') throw new Error('Missing adult dialogue');
 await gotoAfterSettling(page, `/demo/child/exercise/${dialogue.id}?module=speak&new=1&single=1`);
 await page.getByRole('button', { name: '播放这一句', exact: true }).click();
 await expect(page.locator('html')).toHaveAttribute('data-played-src', new RegExp(dialogue.dialogueTurns[0].audioKey));

 const story = bundle.questions.find(q => q.type === 'story_recall');
 if (!story || story.type !== 'story_recall') throw new Error('Missing story recall');
 await gotoAfterSettling(page, `/demo/child/exercise/${story.id}?module=story&new=1&single=1`);
 await page.getByRole('button', { name: '听示范故事', exact: true }).click();
 await expect(page.locator('html')).toHaveAttribute('data-played-src', new RegExp(story.modelAudioKey));
 await expect(page.getByText(story.modelStory, { exact: true })).toBeVisible();
 // Refresh is available while image optimization/media requests are still in flight.
 await page.reload({waitUntil:'domcontentloaded'});
 await expect(page.getByText(story.modelStory, { exact: true })).toBeVisible();
 await expect(page.locator('html')).not.toHaveAttribute('data-played-src');
 await recordCompletion(page, '独立完成');
 await page.getByRole('button', { name: '完成', exact: true }).click();
 await page.getByRole('button', { name: '下一题', exact: true }).click();
 await expect(page.getByRole('heading', { name: '你完成啦！', exact: true })).toBeVisible();
 await gotoAfterSettling(page, '/demo/parent/gate');
 await page.getByLabel('3 + 4 = ?').fill('7');
 await page.getByRole('button', { name: '进入家长模式', exact: true }).click();
 await page.getByRole('link', { name: '训练历史', exact: true }).click();
 await expect(page.getByText('完成方式：示范后完成', { exact: true })).toHaveCount(1);
});

test('音频失败时仍可作答', async ({ page }) => {
 await observePlayback(page);
 let reject = true;
 await page.route('**/assets/demo-audio/*.mp3', route => {
  if (reject) { reject = false; return route.abort(); }
  return route.continue();
 });
 await gotoAfterSettling(page, '/demo/child/exercise/L001?module=listen&new=1&single=1');
 await page.getByRole('button', { name: '播放音频', exact: true }).click();
 await expect(page.getByText('可以重试，或请大人读题。', { exact: true })).toBeVisible();
 await expect(page.getByRole('button', { name: '小猫', exact: true })).toBeEnabled();
 await page.getByRole('button', { name: '重试播放音频', exact: true }).click();
 await expect(page.locator('html')).toHaveAttribute('data-played-src', /listen.L001.prompt.v1/);
 await page.getByRole('button', { name: '小猫', exact: true }).click();
 await page.getByRole('button', { name: '完成', exact: true }).click();
 await expect(page.getByLabel('获得 1 颗星星')).toBeVisible();
});

async function playAndCheck(page: Page, label: string, key: string): Promise<void> {
 await page.locator('html').evaluate(element => { delete element.dataset.playedSrc; });
 await page.getByRole('button', { name: label, exact: true }).click();
 await expect.poll(() => page.locator('html').getAttribute('data-played-src')).toContain(`/assets/demo-audio/${key}-`);
}

async function finishSingleDemo(page: Page): Promise<void> {
 await page.getByRole('button', { name: '完成', exact: true }).click();
 await expect(page.getByLabel('获得 1 颗星星')).toBeVisible();
 await page.getByRole('button', { name: '下一题', exact: true }).click();
 await expect(page.getByRole('heading', { name: '你完成啦！', exact: true })).toBeVisible();
}

for (const width of [375, 768]) {
 test(`三题真实语音小批在 ${width}px 完成，追问与故事暂停后继续原音频`, async ({ page },info) => {
  await page.setViewportSize({ width, height: 1024 });
  await observePlayback(page);
  const bundle = parseDemoBundle(await (await page.request.get('/content/demo.json')).json());
  const speak = bundle.questions.find(q => q.id === 'S001');
  const story = bundle.questions.find(q => q.id === 'ST001');
  if (!speak || !('followUpQuestions' in speak) || !story || story.type !== 'picture_order' || story.orderRule.kind !== 'accepted_sequences') throw new Error('Missing small-batch content');
  const captures=`output/qa/small-batch/${info.project.name}`;
  mkdirSync(captures, { recursive: true });
  const capture = async (name: string): Promise<void> => {
   for (const picture of await page.locator('main img').all()) {
    await picture.scrollIntoViewIfNeeded();
    await picture.evaluate(async element => { if (element instanceof HTMLImageElement) await element.decode(); });
   }
   expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
   await page.screenshot({ path: `${captures}/${name}-${width}.png`, fullPage: true });
  };
  await gotoAfterSettling(page, '/demo/child/exercise/L001?module=listen&new=1&single=1');
  await playAndCheck(page, '播放音频', 'listen.L001.prompt.v1');
  await capture('L001');
  await page.getByRole('button', { name: '小猫', exact: true }).click();
  await finishSingleDemo(page);

  await gotoAfterSettling(page, '/demo/child/exercise/S001?module=speak&new=1&single=1');
  await playAndCheck(page, '播放音频', speak.prompt.audioKey);
  await page.getByRole('button', { name: '下一个问题', exact: true }).click();
  await playAndCheck(page, '播放', speak.followUpQuestions[0].audioKey);
  await page.getByRole('button', { name: '暂停音频', exact: true }).click();
  await playAndCheck(page, '继续播放音频', speak.followUpQuestions[0].audioKey);
  await page.getByRole('button', { name: '下一个问题', exact: true }).click();
  await playAndCheck(page, '播放', speak.followUpQuestions[1].audioKey);
  await capture('S001');
  await recordCompletion(page, '独立完成');
  await finishSingleDemo(page);

  await gotoAfterSettling(page, '/demo/child/exercise/ST001?module=story&new=1&single=1');
  await playAndCheck(page, '播放音频', story.prompt.audioKey);
  const cards = page.getByRole('listitem');
  const sequence = story.orderRule.sequences[0];
  for (const [destination, id] of sequence.entries()) {
   let position = (await cards.evaluateAll(elements => elements.map(element => element.getAttribute('data-card-id')))).indexOf(id);
   while (position > destination) {
    await page.locator(`[data-card-id="${id}"] [data-direction="up"]`).click();
    await expect.poll(async () => (await cards.evaluateAll(elements => elements.map(element => element.getAttribute('data-card-id')))).indexOf(id)).toBe(position - 1);
    position--;
   }
  }
  await page.getByRole('button', { name: '排好了', exact: true }).click();
  await playAndCheck(page, '听示范故事', story.modelAudioKey);
  await expect(page.getByText(story.modelStory, { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '暂停音频', exact: true }).click();
  await playAndCheck(page, '继续播放音频', story.modelAudioKey);
  await reloadAfterSettling(page);
  await expect(page.getByText(story.modelStory, { exact: true })).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-played-src');
  await capture('ST001');
  await recordCompletion(page, '独立完成');
  await finishSingleDemo(page);
  await gotoAfterSettling(page, '/demo/child');
  await expect(page.getByText(/今天完成 3 次.*3 颗星星/)).toBeVisible();
  await gotoAfterSettling(page, '/demo/parent/gate');
  await page.getByLabel('3 + 4 = ?').fill('7');
  await page.getByRole('button', { name: '进入家长模式', exact: true }).click();
  await page.getByRole('link', { name: '训练历史', exact: true }).click();
  for (const id of ['L001', 'S001', 'ST001']) await expect(page.getByText(`题目 ${id}`, { exact: true })).toBeVisible();
  await expect(page.getByText('完成方式：独立完成', { exact: true })).toHaveCount(2);
  await expect(page.getByText('完成方式：示范后完成', { exact: true })).toHaveCount(1);
  expect((await page.evaluate(() => indexedDB.databases())).map(db => db.name)).not.toContain('language-playground');
 });
}
