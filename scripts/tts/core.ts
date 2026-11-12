import { createHash } from 'node:crypto';
import type { Exercise } from '../../src/lib/content/schema.ts';
export interface TtsRequest { text: string; locale: 'zh-CN'; voiceId: string; speed: number; format: 'mp3' }
export interface TtsOutput { bytes: Uint8Array; contentType: string; providerRequestId?: string }
export interface TtsProvider { readonly id: string; synthesize(request: TtsRequest): Promise<TtsOutput> }
export interface Task { key: string; text: string }
export function collectTasks(exercises: Exercise[], common: Task[] = []): Task[] {
  const tasks = new Map<string, string>();
  const add = (key: string, text: string): void => { const normalized = text.trim().normalize('NFC'); if (!key.trim() || !normalized) throw new Error('Empty audio key or text'); const existing = tasks.get(key); if (existing && existing !== normalized) throw new Error(`Audio key conflict: ${key}`); tasks.set(key, normalized); };
  for (const task of common) add(task.key, task.text);
  for (const q of exercises) {
    if (q.status === 'published') continue;
    add(q.prompt.audioKey, q.prompt.text);
    for (const hint of q.hints) if (hint.audioKey) add(hint.audioKey, hint.text);
    if ('followUpQuestions' in q) for (const item of q.followUpQuestions) add(item.audioKey, item.text);
    if (q.type === 'dialogue') for (const turn of q.dialogueTurns) if (turn.role !== 'child') add(turn.audioKey, turn.text);
    if ('modelAudioKey' in q) add(q.modelAudioKey, q.modelStory);
  }
  return [...tasks].map(([key, text]) => ({ key, text }));
}
export function taskHash(request: TtsRequest & { provider: string }): string {
  return createHash('sha256').update(JSON.stringify([request.text.trim().normalize('NFC'), request.locale, request.provider, request.voiceId, request.speed, request.format, '1'])).digest('hex');
}
