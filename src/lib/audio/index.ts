import type { Manifest } from '../content/schema.ts';
import { parseDemoBundle } from '../content/demo-bundle.ts';
export function audioSources(manifest: Manifest): Record<string, string> {
  return Object.fromEntries(Object.entries(manifest.audio).filter(([, value]) => value.status === 'published').map(([key, value]) => [key, value.src]));
}
/** Explicit demo boundary; published callers continue to reject draft resources. */
export function demoAudioSources(input: unknown): Record<string, string> {
  return Object.fromEntries(Object.entries(parseDemoBundle(input).manifest.audio).map(([key, value]) => [key, value.src]));
}
export { AudioPlayer } from './player.ts';
export type { AudioPort, AudioState, AudioPlayerOptions } from './player.ts';
