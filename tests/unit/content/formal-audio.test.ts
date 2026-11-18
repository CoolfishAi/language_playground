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
 // L031-L040 and S025-S034 prompt audio (2026-11-16 batch) is registered in the bank but
 // pending TTS delivery (B4, audio path undecided). Remove this filter once
 // their clips are delivered and imported.
 // 2026-11-16 batch (L031-L040, S025-S034, ST013-ST022) is registered in the source bank
 // but not yet delivered: audio generation is deferred to B4. Filter by
 // exercise ID so every prompt/followup/turn key of these questions is exempt.
 // Remove once the batch audio is delivered and imported.
 const pendingIds = new Set<string>([
  'L031', 'L032', 'L033', 'L034', 'L035', 'L036', 'L037', 'L038', 'L039', 'L040',
  'S025', 'S026', 'S027', 'S028', 'S029', 'S030', 'S031', 'S032', 'S033', 'S034',
  'ST013', 'ST014', 'ST015', 'ST016', 'ST017', 'ST018', 'ST019', 'ST020', 'ST021', 'ST022',
  // 2026-11-17 batch (90 exercises), audio deferred to Doubao delivery
  ...Array.from({ length: 30 }, (_, i) => 'L' + String(41 + i).padStart(3, '0')),
  ...Array.from({ length: 30 }, (_, i) => 'S' + String(35 + i).padStart(3, '0')),
  ...Array.from({ length: 30 }, (_, i) => 'ST' + String(23 + i).padStart(3, '0')),
 ]);
 const isPending = (key: string): boolean => [...pendingIds].some(id => key.startsWith(`listen.${id}.`) || key.startsWith(`speak.${id}.`) || key.startsWith(`story.${id}.`));
 const tasks = collectTasks(validateBank([...listen, ...speak, ...story]), [common.encouragement]).filter(task => !isPending(task.key));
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
