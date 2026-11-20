import { createHash } from 'node:crypto';
import type { Exercise } from '../../src/lib/content/schema.ts';
import { audioTextEntries } from '../../src/lib/content/audio-text.ts';
/** Project voice identifier; sample-set IDs are not provider voice identifiers. */
export interface AudioAssetIdentity { locale: 'zh-CN'; voiceId: string }
export interface TtsRequest extends AudioAssetIdentity { text: string; speed: number; format: 'mp3' | 'wav' }
export interface TtsOutput { bytes: Uint8Array; contentType: string; providerRequestId?: string }
export interface TtsProvider { readonly id: string; synthesize(request: TtsRequest): Promise<TtsOutput> }
export interface Task { key: string; text: string }
export function collectTasks(exercises: Exercise[], common: Task[] = []): Task[] {
  const tasks = new Map<string, string>();
  const add = (key: string, text: string): void => { const normalized = text.trim().normalize('NFC'); if (!key.trim() || !normalized) throw new Error('Empty audio key or text'); const existing = tasks.get(key); if (existing && existing !== normalized) throw new Error(`Audio key conflict: ${key}`); tasks.set(key, normalized); };
  for (const task of common) add(task.key, task.text);
  for (const q of exercises) {
    if (q.status === 'published') continue;
    for (const entry of audioTextEntries(q)) add(entry.key, entry.text);
  }
  return [...tasks].map(([key, text]) => ({ key, text }));
}
export function taskHash(request: TtsRequest & { provider: string }): string {
  return createHash('sha256').update(JSON.stringify([request.text.trim().normalize('NFC'), request.locale, request.provider, request.voiceId, request.speed, request.format, '1'])).digest('hex');
}
