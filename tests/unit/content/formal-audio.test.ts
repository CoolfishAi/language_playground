import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import { z } from 'zod';
import { manifestSchema, validateBank } from '../../../src/lib/content/schema';
import { collectTasks } from '../../../scripts/tts/core';
import { voiceSelectionSchema } from '../../../scripts/tts/delivery-schema';
import common from '../../../content/common-audio.json';
import listen from '../../../content/question-bank/listen.json';
import speak from '../../../content/question-bank/speak.json';
import story from '../../../content/question-bank/story.json';
import rawManifest from '../../../content/manifest.json';

it('keeps all delivered formal audio as intact drafts with truthful source and selected-voice evidence', () => {
 const manifest = manifestSchema.parse(rawManifest);
 // L031-L040 prompt audio (2026-11-16 batch) is registered in the bank but
 // pending TTS delivery (B4, audio path undecided). Remove this filter once
 // their clips are delivered and imported.
 const pendingKeys = new Set([
  'listen.L031.prompt.v1', 'listen.L032.prompt.v1', 'listen.L033.prompt.v1', 'listen.L034.prompt.v1', 'listen.L035.prompt.v1',
  'listen.L036.prompt.v1', 'listen.L037.prompt.v1', 'listen.L038.prompt.v1', 'listen.L039.prompt.v1', 'listen.L040.prompt.v1',
 ]);
 const tasks = collectTasks(validateBank([...listen, ...speak, ...story]), [common.encouragement]).filter(task => !pendingKeys.has(task.key));
 expect(Object.keys(manifest.audio).sort()).toEqual(tasks.map(task => task.key).sort());
 const provenanceSchema = z.object({ audioKey: z.string(), sha256: z.string(), source: z.enum(['ai-generated-speech', 'User-delivered Doubao WAV; local MP3 conversion 2026-11-15']), provider: z.literal('doubao'), voiceId: z.string(), providerVoiceId: z.null(), model: z.null(), speed: z.null(), generatedAt: z.null(), generatedDate: z.literal('2026-11-13').nullable(), audioReviewStatus: z.literal('pending'), voiceSelection: voiceSelectionSchema });
 const provenance = readdirSync('content/audio-import-receipts').filter(name => name.endsWith('.json')).map(name => provenanceSchema.parse(JSON.parse(readFileSync(`content/audio-import-receipts/${name}`, 'utf8'))));
 for (const task of tasks) {
  const item = manifest.audio[task.key];
  expect(item).toMatchObject({ status: 'draft', provider: 'doubao', text: task.text });
  expect(item.voiceId).toMatch(/^sample-set:[a-f0-9]{64}$/);
  expect(item.src).toMatch(/^\/assets\/audio\/zh-CN\/(common|listen|speak|story)\/[a-f0-9]{64}-[a-f0-9]{64}\.mp3$/);
  const bytes = readFileSync(`public${item.src}`);
  expect(createHash('sha256').update(bytes).digest('hex')).toBe(item.contentHash);
  const receipt = provenance.find(record => record.audioKey === task.key && record.sha256 === item.contentHash);
  expect(receipt?.voiceId).toBe(item.voiceId);
  expect(receipt?.voiceSelection.referenceSamples).toHaveLength(6);
 }
});
