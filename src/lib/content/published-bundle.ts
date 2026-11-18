import { z } from 'zod';
import { exerciseSchema, manifestSchema, validateBank } from './schema.ts';
import { collectReferences, validateAssets } from './assets.ts';
import { commonAudioSchema, ENCOURAGEMENT_AUDIO_KEY, validateCommonAudio } from './common-audio.ts';
import type { ResourceKind } from './assets.ts';
import type { Manifest } from './schema.ts';

export interface PublishedBundleOptions {
  /**
   * Official content follows a "pending audio" policy: exercises ship as soon as
   * text + images are ready, and audio keys are registered as TTS clips arrive.
   * Missing audio falls back to a child-facing "音频暂缺" notice at runtime.
   * Set true to require every referenced audio key to have a published entry.
   * Images, animations, common encouragement audio and all structural checks
   * are always strict regardless of this flag.
   */
  requireFullAudio?: boolean;
}

// Audio completeness is NOT part of the schema: the official bundle intentionally
// ships exercises whose audio is still in production. parsePublishedBundle applies
// the policy via options; structural + image checks are always enforced here.
export const publishedBundleSchema = z.strictObject({ version: z.literal(1), questions: z.array(exerciseSchema), manifest: manifestSchema }).superRefine((bundle, ctx) => {
  const ids = new Set<string>();
  for (const question of bundle.questions) {
    if (question.status !== 'published') ctx.addIssue({ code: 'custom', message: `Unpublished question ${question.id}` });
    if (ids.has(question.id)) ctx.addIssue({ code: 'custom', message: `Duplicate question ${question.id}` });
    ids.add(question.id);
  }
  // Images and animations stay strict; missing audio is allowed at the schema level.
  for (const error of validateAssets(bundle.questions, bundle.manifest, () => true, { allowMissingAudio: true })) ctx.addIssue({ code: 'custom', message: error });
  if (bundle.questions.length) for (const error of validateCommonAudio(bundle.manifest, () => true)) ctx.addIssue({ code: 'custom', message: error });
});
export type PublishedBundle = z.infer<typeof publishedBundleSchema>;
export function parsePublishedBundle(input: unknown, options: PublishedBundleOptions = {}): PublishedBundle {
  const parsed = publishedBundleSchema.parse(input);
  if (options.requireFullAudio) {
    const errors = validateAssets(parsed.questions, parsed.manifest, () => true);
    if (errors.length) throw new z.ZodError(errors.filter(e => e.includes(': audio ')).map(message => ({ code: 'custom' as const, path: [], message })));
  }
  return parsed;
}

export function buildPublishedBundle(input: unknown, manifestInput: unknown, fileExists: (src: string, kind: ResourceKind) => boolean, commonInput: unknown): PublishedBundle {
  const questions = validateBank(input);
  const manifest = manifestSchema.parse(manifestInput);
  const common = commonAudioSchema.parse(commonInput);
  const published = questions.filter(q => q.status === 'published');
  const errors = validateAssets(questions, manifest, fileExists);
  if (published.length) errors.push(...validateCommonAudio(manifest, fileExists, common.encouragement.text));
  if (errors.length) throw new Error(errors.join('\n'));
  const selected: Manifest = { version: manifest.version, images: {}, audio: {}, animations: {} };
  for (const question of published) for (const ref of collectReferences(question)) {
    if (ref.kind === 'images') selected.images[ref.key] = manifest.images[ref.key];
    else if (ref.kind === 'audio') selected.audio[ref.key] = manifest.audio[ref.key];
    else if (manifest.animations && selected.animations) selected.animations[ref.key] = manifest.animations[ref.key];
  }
  if (published.length) selected.audio[ENCOURAGEMENT_AUDIO_KEY] = manifest.audio[ENCOURAGEMENT_AUDIO_KEY];
  return parsePublishedBundle({ version: 1, questions: published, manifest: selected });
}
