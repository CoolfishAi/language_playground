import { z } from 'zod';
import { collectReferences, type ResourceKind } from './assets.ts';
import { exerciseSchema, manifestSchema, validateBank } from './schema.ts';
import { audioTextEntries } from './audio-text.ts';
import { commonAudioSchema, ENCOURAGEMENT_AUDIO_KEY } from './common-audio.ts';
import { demoAudioCatalogSchema } from './demo-audio.ts';

const artworkSchema = z.strictObject({
  version: z.literal(1), generator: z.literal('built-in-image_gen'), model: z.string().nullable(),
  images: z.array(z.strictObject({ key: z.string().min(1), src: z.string().regex(/^\/assets\/demo\/[A-Za-z0-9._-]+\.(png|jpe?g)$/), width: z.number().int().positive(), height: z.number().int().positive(), sourceSvg: z.string().min(1), prompt: z.string().min(1), sha256: z.string().regex(/^[a-f0-9]{64}$/) })),
});
export const demoCourseSelectionSchema = z.strictObject({ version: z.literal(1), exerciseIds: z.array(z.string().min(1)).min(1).refine(ids => new Set(ids).size === ids.length, 'Duplicate demo exercise IDs') });
export const demoBundleSchema = z.strictObject({ version: z.literal(1), kind: z.literal('draft-demo'), questions: z.array(exerciseSchema).min(1), manifest: manifestSchema }).superRefine((bundle, ctx) => {
  const fail = (message: string): void => { ctx.addIssue({ code: 'custom', message }); };
  if (new Set(bundle.questions.map(q => q.id)).size !== bundle.questions.length) fail('Duplicate demo IDs');
  const expected = new Map(bundle.questions.flatMap(audioTextEntries).map(entry => [entry.key, entry.text.trim().normalize('NFC')]));
  if (Object.keys(bundle.manifest.audio).length) {
    if (!bundle.manifest.audio[ENCOURAGEMENT_AUDIO_KEY]) fail('Missing demo encouragement candidate');
    for (const [key, text] of expected) if (bundle.manifest.audio[key]?.text.trim().normalize('NFC') !== text) fail(`Missing or mismatched demo audio: ${key}`);
    for (const [key, audio] of Object.entries(bundle.manifest.audio)) {
      if (audio.status !== 'draft' || !/^\/assets\/demo-audio\/[A-Za-z0-9._-]+\.mp3$/.test(audio.src) || (!expected.has(key) && key !== ENCOURAGEMENT_AUDIO_KEY)) fail(`Invalid demo audio candidate: ${key}`);
    }
  }
  for (const q of bundle.questions) {
    if (q.status !== 'draft' || q.review) fail('Demo questions must remain unreviewed drafts');
    for (const ref of collectReferences(q)) if (ref.kind === 'images') {
      const image = bundle.manifest.images[ref.key];
      if (!image || image.status !== 'draft' || !/^\/assets\/demo\/[A-Za-z0-9._-]+\.(png|jpe?g)$/.test(image.src)) fail(`Missing generated demo image: ${ref.key}`);
    }
  }
});
export type DemoBundle = z.infer<typeof demoBundleSchema>;
export function parseDemoBundle(input: unknown): DemoBundle { return demoBundleSchema.parse(input); }

export function buildDemoBundle(input: unknown, manifestInput: unknown, artworkInput: unknown, fileExists: (src: string, kind: ResourceKind) => boolean, exerciseIds: readonly string[] = ['L001', 'S001', 'ST001'], audio?: { catalog: unknown; common: unknown }): DemoBundle {
  const all = validateBank(input);
  const source = manifestSchema.parse(manifestInput);
  const artwork = artworkSchema.parse(artworkInput);
  if (new Set(artwork.images.map(image => image.key)).size !== artwork.images.length) throw new Error('Duplicate demo image keys');
  const selection = demoCourseSelectionSchema.parse({ version: 1, exerciseIds });
  const questions = selection.exerciseIds.map(id => {
    const question = all.find(q => q.id === id);
    if (!question) throw new Error(`Missing pilot exercise: ${id}`);
    return question;
  });
  const manifest = manifestSchema.parse({ version: 1, images: {}, audio: {}, animations: {} });
  for (const q of questions) for (const ref of collectReferences(q)) if (ref.kind === 'images') {
    const generated = artwork.images.find(image => image.key === ref.key);
    const original = source.images[ref.key];
    if (!generated || !original || generated.sourceSvg !== original.src || !fileExists(generated.src, 'images')) throw new Error(`Missing or invalid generated artwork: ${ref.key}`);
    manifest.images[ref.key] = { ...original, src: generated.src, width: generated.width, height: generated.height, status: 'draft' };
  }
  if (audio) {
    const catalog = demoAudioCatalogSchema.parse(audio.catalog);
    const common = commonAudioSchema.parse(audio.common);
    const expected = new Map<string, string>();
    for (const entry of [common.encouragement, ...questions.flatMap(audioTextEntries)]) {
      const text = entry.text.trim().normalize('NFC');
      if (expected.has(entry.key) && expected.get(entry.key) !== text) throw new Error(`Conflicting audio text: ${entry.key}`);
      expected.set(entry.key, text);
    }
    for (const [key, text] of expected) {
      const candidate = catalog.items.find(item => item.key === key);
      if (!candidate || candidate.text.trim().normalize('NFC') !== text || !fileExists(candidate.src, 'audio')) throw new Error(`Missing or invalid demo audio: ${key}`);
      manifest.audio[key] = { src: candidate.src, version: 1, status: 'draft', text, locale: 'zh-CN', voiceId: catalog.provenance.voiceId ?? 'unconfirmed', provider: catalog.provenance.provider ?? 'unconfirmed-delivery', durationMs: candidate.durationMs, contentHash: candidate.sha256 };
    }
  }
  return parseDemoBundle({ version: 1, kind: 'draft-demo', questions, manifest });
}
