import { z } from 'zod';

const text = z.string().trim().min(1);
const sha256 = z.string().regex(/^[a-f0-9]{64}$/);
const file = text.refine(value => /\.(mp3|wav)$/i.test(value), 'Audio delivery must be a .mp3 or .wav file');
const items = z.array(z.strictObject({ audioKey: z.string().regex(/^(common|listen|speak|story)\.[A-Za-z0-9._-]+\.v[1-9][0-9]*$/), text, file, sha256 })).min(1);
export const audioDeliverySchema = z.discriminatedUnion('schemaVersion', [
 z.strictObject({ schemaVersion: z.literal(1), source: z.literal('GPT'), provider: text, voiceId: text, speed: z.number().finite().positive(), generatedAt: z.iso.datetime(), items }),
 z.strictObject({ schemaVersion: z.literal(2), source: text, provider: text, model: text.nullable(), voiceId: text.nullable(), speed: z.number().finite().positive().nullable(), generatedAt: z.iso.datetime().nullable(), generatedDate: z.iso.date().nullable(), voiceSelection: z.strictObject({ file: text, sha256 }), items }),
]);

export const voiceSelectionSchema = z.strictObject({
 version: z.literal(1), kind: z.literal('voice-selection'), status: z.literal('selected'), decisionDate: z.iso.date(), confirmedBy: z.literal('user'), decisionText: text, scope: text,
 delivery: text, catalog: text, voiceDescription: text, provider: text, model: text.nullable(), providerVoiceId: text.nullable(), speed: z.number().finite().positive().nullable(),
 referenceSamples: z.array(z.strictObject({ key: text, text, src: text, sha256 })).min(1).refine(samples => new Set(samples.map(sample => sample.key)).size === samples.length, 'Duplicate voice samples'),
 individualAudioReviewStatus: z.literal('pending'), deviceReviewStatus: z.literal('pending'), contentPublicationStatus: z.literal('draft'),
});
export type VoiceSelection = z.infer<typeof voiceSelectionSchema>;
