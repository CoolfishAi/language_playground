// @vitest-environment node
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { z } from 'zod';
import { normalizeStreamingWav } from '../../../scripts/tts/prepare-demo-audio';
import { demoAudioCatalogSchema } from '@/lib/content/demo-audio';
import { parsePublishedBundle } from '@/lib/content/published-bundle';

const root = 'content/audio-deliveries/2026-11-15';
const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
const hash = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');

it('binds all 31 delivered originals, converted files and measured transcripts to the formal product', () => {
  const delivery = z.array(z.object({ audioKey: z.string(), file: z.string(), body: z.string(), bytes: z.number(), duration_s: z.number(), sha256: z.string(), reuse: z.boolean(), reuseFrom: z.string() })).parse(read(`${root}/delivery-manifest.json`));
  const batch = z.object({ provider: z.literal('doubao'), model: z.null(), providerVoiceId: z.null(), speed: z.null(), generatedAt: z.null(), generatedDate: z.null(), voiceSelection: z.string(), voiceSelectionSha256: z.string(), archive: z.object({ file: z.string(), sha256: z.string() }), deliveryManifests: z.array(z.object({ file: z.string(), sha256: z.string() })).length(2), imported: z.array(z.object({ key: z.string(), sha256: z.string(), voiceId: z.string() })) }).parse(read(`${root}/batch.json`));
  const verification = z.object({ expectedTextPrompted: z.literal(false), items: z.array(z.object({ key: z.string(), text: z.string(), sha256: z.string(), transcript: z.string().min(1), normalizedMatch: z.boolean(), independentNormalizedMatch: z.boolean().optional(), clippedFraction: z.literal(0), peakDbfs: z.number().negative() })) }).parse(read(`${root}/verification.json`));
  const catalog = demoAudioCatalogSchema.parse(read('content/demo/audio.json'));
  const published = parsePublishedBundle(read('public/content/published.json'));
  expect(delivery).toHaveLength(31);
  expect(batch.imported).toHaveLength(31);
  expect(verification.items).toHaveLength(31);
  // 2026-11-18 课程侧补齐 batch90 后，发布包登记全部 430 个音频键（429 个题库键 + common.encourage.v1）
  expect(Object.keys(published.manifest.audio)).toHaveLength(430);
  expect(hash(readFileSync(batch.archive.file))).toBe(batch.archive.sha256);
  expect(hash(readFileSync(batch.voiceSelection))).toBe(batch.voiceSelectionSha256);
  for (const file of batch.deliveryManifests) expect(hash(readFileSync(file.file))).toBe(file.sha256);
  for (const row of delivery) {
    const file = row.file.replaceAll('\\', '/');
    expect(file).toMatch(/^audio\/(listen|speak|story)\/[A-Za-z0-9._-]+\.wav$/);
    const bytes = readFileSync(`public/assets/${file}`);
    expect(bytes.length).toBe(row.bytes);
    expect(hash(bytes)).toBe(row.sha256);
    const source = normalizeStreamingWav(bytes);
    expect(source.durationMs).toBeCloseTo(row.duration_s * 1000, 0);
    expect(source.aigc?.ContentProducer).toBe('doubao');
    const converted = catalog.items.find(item => item.key === row.audioKey)!;
    expect(converted.source).toMatchObject({ sha256: row.sha256, deliveryBatch: '2026-11-15' });
    expect(hash(readFileSync(`public${converted.src}`))).toBe(converted.sha256);
    expect(published.manifest.audio[row.audioKey]).toMatchObject({ text: row.body, src: converted.src, contentHash: converted.sha256, status: 'published' });
    expect(batch.imported.find(item => item.key === row.audioKey)).toMatchObject({ sha256: converted.sha256, voiceId: expect.stringMatching(/^sample-set:[a-f0-9]{64}$/) });
    const evidence = verification.items.find(item => item.key === row.audioKey)!;
    expect(evidence).toMatchObject({ text: row.body, sha256: converted.sha256 });
    expect(evidence.normalizedMatch || evidence.independentNormalizedMatch, row.audioKey).toBe(true);
    if (row.reuse) expect(hash(readFileSync(`public/assets/audio/${row.reuseFrom.split('.')[0]}/${row.reuseFrom}.wav`))).toBe(row.sha256);
  }
  expect(delivery.filter(row => row.reuse).map(row => [row.audioKey, row.reuseFrom])).toEqual([['speak.SG301.turn3.v1', 'speak.S020.turn3.v1']]);
});
