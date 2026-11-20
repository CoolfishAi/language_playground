import { z } from 'zod';

/** Candidate encoding. MP3 candidates state a bit rate; WAV candidates state a sample width. */
export const demoAudioEncodingSchema = z.strictObject({
 format: z.enum(['mp3', 'wav']), sampleRate: z.number().int().positive(), channels: z.number().int().min(1).max(2),
 bits: z.number().int().positive().optional(), bitRateKbps: z.number().positive().optional(),
});
export const demoAudioSrcSchema = z.string().regex(/^\/assets\/(demo-audio|audio)\/[A-Za-z0-9/._-]+\.(mp3|wav)$/);

export const demoAudioCatalogSchema = z.strictObject({
 version: z.literal(1), kind: z.literal('unreviewed-audio-candidates'),
 provenance: z.strictObject({ provider: z.string().nullable(), model: z.string().nullable(), voiceId: z.string().nullable(), speed: z.number().positive().nullable(), generatedDate: z.string(), voiceDescription: z.string(), reviewStatus: z.literal('pending') }),
 encoding: demoAudioEncodingSchema,
 items: z.array(z.strictObject({ key: z.string().min(1), text: z.string().min(1), src: demoAudioSrcSchema, sha256: z.string().regex(/^[a-f0-9]{64}$/), durationMs: z.number().int().positive(),
  /** Per-candidate override; defaults to the catalog encoding for historical MP3 candidates. */
  encoding: demoAudioEncodingSchema.optional(),
  source: z.strictObject({ file: z.string().regex(/^\/assets\/audio\/(common|listen|speak|story)\/[A-Za-z0-9._-]+\.(wav|mp3)$/), sha256: z.string().regex(/^[a-f0-9]{64}$/), url: z.url(), durationMs: z.number().int().positive(), deliveryBatch: z.iso.date().optional() }),
 })).min(1),
}).refine(catalog => new Set(catalog.items.map(item => item.key)).size === catalog.items.length, 'Duplicate candidate audio keys');
