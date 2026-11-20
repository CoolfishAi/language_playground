import { z } from 'zod';
import { demoAudioCatalogSchema } from '../../src/lib/content/demo-audio.ts';

const correctionsSchema = z.strictObject({
 version: z.literal(1),
 corrections: z.array(z.strictObject({
  key: z.string().min(1), text: z.string().min(1),
  sourceKey: z.string().min(1), sourceSha256: z.string().regex(/^[a-f0-9]{64}$/),
 })).refine(items => new Set(items.map(item => item.key)).size === items.length, 'Duplicate correction keys'),
 textCorrections: z.array(z.strictObject({
  key: z.string().min(1), sourceText: z.string().min(1), sourceSha256: z.string().regex(/^[a-f0-9]{64}$/), text: z.string().min(1),
 })).default([]).refine(items => new Set(items.map(item => item.key)).size === items.length, 'Duplicate text correction keys'),
 edits: z.array(z.strictObject({
  key: z.string().min(1), sourceSha256: z.string().regex(/^[a-f0-9]{64}$/),
  src: z.string().regex(/^\/assets\/(demo-audio|audio)\/[A-Za-z0-9/._-]+\.(mp3|wav)$/),
  sha256: z.string().regex(/^[a-f0-9]{64}$/), durationMs: z.number().int().positive(),
  removedStartMs: z.number().int().nonnegative(), removedEndMs: z.number().int().positive(),
 })).default([]).refine(items => new Set(items.map(item => item.key)).size === items.length, 'Duplicate edited keys'),
});

/** Correct mislabelled deliveries without rewriting the original files or receipts. */
export function correctAudioBindings(input: unknown, correctionsInput: unknown): z.infer<typeof demoAudioCatalogSchema> {
 const catalog = demoAudioCatalogSchema.parse(input);
 const corrections = correctionsSchema.parse(correctionsInput);
 const originals = new Map(catalog.items.map(item => [item.key, item]));
 const replacements = new Map(corrections.corrections.map(correction => {
  const target = originals.get(correction.key);
  const source = originals.get(correction.sourceKey);
  if (!target || target.text !== correction.text || !source || source.sha256 !== correction.sourceSha256) {
   throw new Error(`Audio correction no longer matches source catalog: ${correction.key}`);
  }
  return [correction.key, { ...source, key: target.key, text: target.text }] as const;
 }));
 for (const correction of corrections.textCorrections) {
  const source = originals.get(correction.key);
  if (!source || source.text !== correction.sourceText || source.sha256 !== correction.sourceSha256 || replacements.has(correction.key)) {
   throw new Error(`Audio text correction no longer matches source: ${correction.key}`);
  }
  replacements.set(correction.key, { ...source, text: correction.text });
 }
 for (const edit of corrections.edits) {
  const source = originals.get(edit.key);
  if (!source || source.sha256 !== edit.sourceSha256 || edit.removedEndMs <= edit.removedStartMs || edit.removedEndMs >= source.durationMs || edit.durationMs >= source.durationMs || replacements.has(edit.key)) {
   throw new Error(`Audio edit no longer matches source: ${edit.key}`);
  }
  replacements.set(edit.key, { ...source, src: edit.src, sha256: edit.sha256, durationMs: edit.durationMs });
 }
 return demoAudioCatalogSchema.parse({ ...catalog, items: catalog.items.map(item => replacements.get(item.key) ?? item) });
}
