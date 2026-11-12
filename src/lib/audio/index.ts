import type { Manifest } from '../content/schema.ts';
export function audioSources(manifest: Manifest): Record<string, string> {
  return Object.fromEntries(Object.entries(manifest.audio).filter(([, value]) => value.status === 'published').map(([key, value]) => [key, value.src]));
}
export { AudioPlayer } from './player.ts';
export type { AudioPort, AudioState, AudioPlayerOptions } from './player.ts';
