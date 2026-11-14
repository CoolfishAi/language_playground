import { z } from 'zod';
import { demoAudioCatalogSchema } from '../../src/lib/content/demo-audio.ts';

const correctionsSchema = z.strictObject({
 version: z.literal(1),
 corrections: z.array(z.strictObject({
  key: z.string().min(1), text: z.string().min(1),
  sourceKey: z.string().min(1), sourceSha256: z.string().regex(/^[a-f0-9]{64}$/),
 })).refine(items => new Set(items.map(item => item.key)).size === items.length, 'Duplicate correction keys'),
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
 return demoAudioCatalogSchema.parse({ ...catalog, items: catalog.items.map(item => replacements.get(item.key) ?? item) });
}
