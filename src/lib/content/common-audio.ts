import { z } from 'zod';
import type { Manifest } from './schema.ts';
import type { ResourceKind } from './assets.ts';

export const ENCOURAGEMENT_AUDIO_KEY = 'common.encourage.v1';
export const commonAudioSchema = z.strictObject({
  version: z.literal(1),
  encouragement: z.strictObject({ key: z.literal(ENCOURAGEMENT_AUDIO_KEY), text: z.string().trim().min(1) }),
});
export type CommonAudioCatalog = z.infer<typeof commonAudioSchema>;

export function validateCommonAudio(
  manifest: Manifest,
  fileExists: (src: string, kind: ResourceKind) => boolean,
  expectedText?: string,
): string[] {
  const entry = manifest.audio[ENCOURAGEMENT_AUDIO_KEY];
  if (!entry) return [`audio ${ENCOURAGEMENT_AUDIO_KEY}: missing manifest entry`];
  if (entry.status !== 'published') return [`audio ${ENCOURAGEMENT_AUDIO_KEY}: resource is not published`];
  if (expectedText !== undefined && entry.text !== expectedText) return [`audio ${ENCOURAGEMENT_AUDIO_KEY}: text mismatch`];
  if (!fileExists(entry.src, 'audio')) return [`audio ${ENCOURAGEMENT_AUDIO_KEY}: missing or invalid file`];
  return [];
}
