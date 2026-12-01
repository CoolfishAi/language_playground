import { expect, test } from '../fixtures/official-test';
import { manifestSchema } from '../../src/lib/content/schema';
import { parsePublishedBundle } from '../../src/lib/content/published-bundle';
import { readFileSync } from 'node:fs';

test('正式目录真实 MP3 可解码，正式训练入口可用且保留真实来源', async ({ page }) => {
 const sourceManifest = manifestSchema.parse(JSON.parse(readFileSync('content/manifest.json', 'utf8')));
 const bundle = parsePublishedBundle(await (await page.request.get('/content/published.json')).json());
 const manifest=bundle.manifest;
 // 2026-12-01 去重：S035 已作为重复题退役，改用同批仍在正式包的 S038 保留“11-17 批次”取源覆盖。
 const entries = ['common.encourage.v1', 'listen.L001.prompt.v1', 'speak.S001.prompt.v1', 'story.ST001.model.v1', 'listen.L041.prompt.v1', 'speak.S038.prompt.v1', 'story.ST023.model.v1'].map(key => manifest.audio[key]);
 expect(entries.every(item => item.status === 'published' && item.provider === 'doubao')).toBe(true);
 for(const key of ['common.encourage.v1','listen.L001.prompt.v1','speak.S001.prompt.v1','story.ST001.model.v1'])expect(manifest.audio[key].provider).toBe(sourceManifest.audio[key].provider);
 await page.goto('/child/module/listen');
 await expect(page.getByRole('button', { name: '开始新游戏 →', exact: true })).toBeVisible();
 expect(bundle.questions.some((q: {id:string}) => q.id === 'L001')).toBe(true);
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
 expect(decoded).toBe(7);
});
