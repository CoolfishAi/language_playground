import type { Task, TtsProvider, TtsRequest, TtsOutput } from './core.ts';
import { taskHash } from './core.ts';
import { audioFormatOf } from './quality.ts';

export interface QualityResult { durationMs: number }
export interface BatchStore {
  isReusable(key: string, hash: string): Promise<boolean>;
  commit(task: Task, hash: string, request: TtsRequest, output: TtsOutput, quality: QualityResult): Promise<void>;
}
export interface BatchOptions {
  provider: TtsProvider;
  voiceId: string;
  speed: number;
  store: BatchStore;
  validate: (output: TtsOutput) => Promise<QualityResult>;
  retries?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
  sleep?: (milliseconds: number) => Promise<void>;
}
export interface BatchResult { key: string; status: 'reused' | 'generated' | 'failed' }

export async function generateBatch(tasks: Task[], options: BatchOptions): Promise<BatchResult[]> {
  const retries = options.retries ?? 2;
  const timeoutMs = options.timeoutMs ?? 30000;
  if (!Number.isSafeInteger(retries) || retries < 0 || retries > 10) {
    throw new Error('Retries must be a safe integer from 0 to 10');
  }
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 2147483647) {
    throw new Error('Timeout must be a safe integer from 1 to 2147483647 milliseconds');
  }
  if (!options.provider.id.trim() || !options.voiceId.trim() || !Number.isFinite(options.speed) || options.speed <= 0) {
    throw new Error('Confirmed provider, voice and speed are required');
  }

  const unique = new Map<string, string>();
  for (const task of tasks) {
    const key = task.key.trim();
    const value = task.text.trim().normalize('NFC');
    if (!key || !value) throw new Error('Empty audio key or text');
    if (unique.has(key) && unique.get(key) !== value) throw new Error(`Audio key conflict: ${key}`);
    unique.set(key, value);
  }

  const results: BatchResult[] = [];
  for (const [key, text] of unique) {
    if (options.signal?.aborted) break;
    const task = { key, text };
    const request: TtsRequest = { text, locale: 'zh-CN', voiceId: options.voiceId, speed: options.speed, format: 'mp3' };
    const hash = taskHash({ ...request, provider: options.provider.id });
    if (await options.store.isReusable(key, hash)) {
      results.push({ key, status: 'reused' });
      continue;
    }

    let success = false;
    for (let attempt = 0; attempt <= retries; attempt++) {
      if (options.signal?.aborted) break;
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const timeout = new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new TransientTtsError('timeout')), timeoutMs);
        });
        const output = await Promise.race([options.provider.synthesize(request), timeout]);
        if (options.signal?.aborted) break;
        if (!output.bytes.length || audioFormatOf(output.contentType) === null) throw new Error('Invalid output');
        const quality = await options.validate(output);
        if (!Number.isSafeInteger(quality.durationMs) || quality.durationMs <= 0) throw new Error('Invalid duration');
        if (options.signal?.aborted) break;
        await options.store.commit(task, hash, request, output, quality);
        success = true;
        break;
      } catch (error) {
        if (!(error instanceof TransientTtsError) || attempt === retries) break;
        const sleep = options.sleep ?? (ms => new Promise(resolve => setTimeout(resolve, ms)));
        await sleep(Math.min(1000 * 2 ** attempt, 4000));
      } finally {
        if (timer) clearTimeout(timer);
      }
    }
    results.push({ key, status: success ? 'generated' : 'failed' });
  }
  return results;
}
export class TransientTtsError extends Error {}
