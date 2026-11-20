import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import { z } from 'zod';
import { demoAudioCatalogSchema } from '../../../src/lib/content/demo-audio';
import { manifestSchema, validateBank } from '../../../src/lib/content/schema';
import { collectTasks } from '../../../scripts/tts/core';
import { voiceSelectionSchema } from '../../../scripts/tts/delivery-schema';
import common from '../../../content/common-audio.json';
import listen from '../../../content/question-bank/listen.json';
import speak from '../../../content/question-bank/speak.json';
import story from '../../../content/question-bank/story.json';
import rawManifest from '../../../content/manifest.json';

// Two delivery lineages are registered in content/manifest.json:
// 1. the imported batches that carry per-clip import receipts under /assets/audio/zh-CN/…
// 2. the locally converted batches that point straight at the runtime MP3 in /assets/demo-audio/…
//    and keep the delivered WAV provenance in content/demo/audio.json.
const deliverySchema = z.array(z.object({ audioKey: z.string(), file: z.string(), body: z.string(), sha256: z.string() }));

it('keeps all delivered formal audio as intact drafts with truthful source and selected-voice evidence', () => {
  const manifest = manifestSchema.parse(rawManifest);
  const catalog = demoAudioCatalogSchema.parse(JSON.parse(readFileSync('content/demo/audio.json', 'utf8')));
  const tasks = collectTasks(validateBank([...listen, ...speak, ...story]), [common.encouragement]);
  expect(Object.keys(manifest.audio).sort()).toEqual(tasks.map(task => task.key).sort());
  const provenanceSchema = z.object({ audioKey: z.string(), sha256: z.string(), source: z.enum(['ai-generated-speech', 'User-delivered Doubao WAV; local MP3 conversion 2026-11-15']), provider: z.literal('doubao'), voiceId: z.string(), providerVoiceId: z.null(), model: z.null(), speed: z.null(), generatedAt: z.null(), generatedDate: z.literal('2026-11-13').nullable(), audioReviewStatus: z.literal('pending'), voiceSelection: voiceSelectionSchema });
  const provenance = readdirSync('content/audio-import-receipts').filter(name => name.endsWith('.json')).map(name => provenanceSchema.parse(JSON.parse(readFileSync(`content/audio-import-receipts/${name}`, 'utf8'))));
  const conversions = readdirSync('content/audio-deliveries').flatMap(name => {
    try { return deliverySchema.parse(JSON.parse(readFileSync(`content/audio-deliveries/${name}/delivery-manifest.json`, 'utf8'))); } catch { return []; }
  });
  for (const task of tasks) {
    const item = manifest.audio[task.key];
    expect(item).toMatchObject({ status: 'draft', provider: 'doubao', text: task.text });
    expect(item.voiceId).toMatch(/^sample-set:[a-f0-9]{64}$/);
    expect(item.src).toMatch(/^\/assets\/(audio\/zh-CN\/(common|listen|speak|story)\/[a-f0-9]{64}-[a-f0-9]{64}|demo-audio\/[A-Za-z0-9._-]+-[a-f0-9]{12}-v1)\.mp3$/);
    const bytes = readFileSync(`public${item.src}`);
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(item.contentHash);
    if (item.src.startsWith('/assets/audio/')) {
      const receipt = provenance.find(record => record.audioKey === task.key && record.sha256 === item.contentHash);
      expect(receipt?.voiceId).toBe(item.voiceId);
      expect(receipt?.voiceSelection.referenceSamples).toHaveLength(6);
      continue;
    }
    const entry = catalog.items.find(candidate => candidate.key === task.key)!;
    expect(entry.src).toBe(item.src);
    expect(entry.sha256).toBe(item.contentHash);
    expect(entry.durationMs).toBe(item.durationMs);
    expect(entry.encoding).toMatchObject({ format: 'mp3', sampleRate: 44100, channels: 1 });
    const delivered = conversions.find(row => row.audioKey === task.key)!;
    expect(entry.source).toMatchObject({ file: `/assets/${delivered.file}`, sha256: delivered.sha256, durationMs: expect.any(Number) });
    expect(delivered.body.trim().normalize('NFC')).toBe(task.text.trim().normalize('NFC'));
  }
});
