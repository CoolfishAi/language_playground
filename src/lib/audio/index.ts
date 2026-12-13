import type { Manifest } from '../content/schema.ts';
import { parseDemoBundle } from '../content/demo-bundle.ts';
// 静态托管（GitHub Pages）部署在子路径时，manifest 内的绝对 /assets 路径需要加前缀。
const publicBasePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const withBasePath = (src: string): string => publicBasePath && src.startsWith('/') ? `${publicBasePath}${src}` : src;
export function audioSources(manifest: Manifest): Record<string, string> {
  return Object.fromEntries(Object.entries(manifest.audio).filter(([, value]) => value.status === 'published').map(([key, value]) => [key, withBasePath(value.src)]));
}
/** Explicit demo boundary; published callers continue to reject draft resources. */
export function demoAudioSources(input: unknown): Record<string, string> {
  return Object.fromEntries(Object.entries(parseDemoBundle(input).manifest.audio).map(([key, value]) => [key, withBasePath(value.src)]));
}
export { AudioPlayer } from './player.ts';
export type { AudioPort, AudioState, AudioPlayerOptions } from './player.ts';
