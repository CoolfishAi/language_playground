import { z } from 'zod';

export const demoAudioCatalogSchema = z.strictObject({
 version: z.literal(1), kind: z.literal('unreviewed-audio-candidates'),
 provenance: z.strictObject({ provider: z.string().nullable(), model: z.string().nullable(), voiceId: z.string().nullable(), speed: z.number().positive().nullable(), generatedDate: z.string(), voiceDescription: z.string(), reviewStatus: z.literal('pending') }),
 encoding: z.strictObject({ format: z.literal('mp3'), sampleRate: z.literal(44100), channels: z.literal(1), bitRateKbps: z.literal(96) }),
 items: z.array(z.strictObject({ key: z.string().min(1), text: z.string().min(1), src: z.string().regex(/^\/assets\/demo-audio\/[A-Za-z0-9._-]+\.mp3$/), sha256: z.string().regex(/^[a-f0-9]{64}$/), durationMs: z.number().int().positive(),
  source: z.strictObject({ file: z.string().regex(/^\/assets\/audio\/(common|listen|speak|story)\/[A-Za-z0-9._-]+\.wav$/), sha256: z.string().regex(/^[a-f0-9]{64}$/), url: z.url(), durationMs: z.number().int().positive(), deliveryBatch: z.iso.date().optional() }),
 })).min(1),
}).refine(catalog => new Set(catalog.items.map(item => item.key)).size === catalog.items.length, 'Duplicate candidate audio keys');
