import { expect, test } from '../fixtures/child/test';
import { manifestSchema } from '../../src/lib/content/schema';
import { readFileSync } from 'node:fs';

test('正式目录真实 MP3 可解码，未审核内容仍不进入正式训练入口', async ({ page }) => {
 const manifest = manifestSchema.parse(JSON.parse(readFileSync('content/manifest.json', 'utf8')));
 const entries = ['common.encourage.v1', 'listen.L001.prompt.v1', 'speak.S001.prompt.v1', 'story.ST001.model.v1'].map(key => manifest.audio[key]);
 expect(entries.every(item => item.status === 'draft' && item.provider === 'doubao')).toBe(true);
 await page.goto('/child/module/listen');
 await expect(page.getByRole('heading', { name: '这里的游戏还在准备中', exact: true })).toBeVisible();
 expect((await (await page.request.get('/content/published.json')).json()).questions).toEqual([]);
 const decoded = await page.evaluate(async items => {
  const context = new AudioContext();
  try {
   for (const item of items) {
    const response = await fetch(item.src);
    if (!response.ok || !response.headers.get('content-type')?.includes('audio/mpeg')) throw new Error('Invalid formal audio response');
    const buffer = await context.decodeAudioData(await response.arrayBuffer());
    if (buffer.numberOfChannels !== 1 || Math.abs(buffer.duration * 1000 - item.durationMs) > 150) throw new Error('Formal audio duration or channels mismatch');
   }
   return items.length;
  } finally { await context.close(); }
 }, entries);
 expect(decoded).toBe(4);
});
