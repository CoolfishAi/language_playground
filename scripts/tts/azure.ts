import { z } from 'zod';
import type { TtsOutput, TtsProvider, TtsRequest } from './core.ts';
import { TransientTtsError } from './batch.ts';

export const AZURE_VOICE = 'zh-CN-Xiaoxiao:DragonHDFlashLatestNeural';
const nonPlaceholder = z.string().trim().min(1).refine(value => !/^(undefined|null)$/i.test(value));
const chinaRegions = ['chinaeast2', 'chinanorth2', 'chinanorth3'];
const configSchema = z.object({
  TTS_API_KEY: nonPlaceholder.refine(value => !/[\r\n]/.test(value)),
  TTS_PROVIDER: z.literal('azure').default('azure'),
  TTS_VOICE_ID: z.string().regex(/^zh-CN-[A-Za-z0-9]+(?::[A-Za-z0-9]+)?Neural$/).default(AZURE_VOICE),
  AZURE_SPEECH_REGION: nonPlaceholder.refine(value => /^[a-z][a-z0-9]{1,63}$/.test(value) && (!value.startsWith('china') || chinaRegions.includes(value))),
  TTS_SPEED: z.coerce.number().min(0.5).max(2).default(1),
});
export interface AzureConfig { apiKey: string; region: string; voiceId: string; speed: number }

export function readAzureConfig(env: Record<string, string | undefined>): AzureConfig {
  const parsed = configSchema.safeParse(Object.fromEntries(Object.entries(env).filter(([, value]) => value !== '')));
  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map(issue => issue.path[0]))].join(', ');
    throw new Error(`Invalid Azure configuration: ${fields}. Set private values in .env.local; do not paste keys into chat.`);
  }
  const values = parsed.data;
  if (values.TTS_VOICE_ID.includes(':Dragon') && values.TTS_SPEED !== 1) throw new Error('Dragon voice speed must be 1; no unsupported prosody is sent');
  return { apiKey: values.TTS_API_KEY, region: values.AZURE_SPEECH_REGION, voiceId: values.TTS_VOICE_ID, speed: values.TTS_SPEED };
}

function xml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}
interface AzureDependencies { fetch?: typeof fetch; now?: () => number; sleep?: (ms: number) => Promise<void> }

/** Production-side REST only. This cannot inspect the resource SKU: use an actual F0 resource. */
export function createAzureProvider(config: AzureConfig, dependencies: AzureDependencies = {}): TtsProvider {
  const fetcher = dependencies.fetch ?? fetch;
  const now = dependencies.now ?? Date.now;
  const sleep = dependencies.sleep ?? (ms => new Promise(resolve => setTimeout(resolve, ms)));
  const host = chinaRegions.includes(config.region) ? 'tts.speech.azure.cn' : 'tts.speech.microsoft.com';
  let lastStarted = -Infinity;
  let queue: Promise<void> = Promise.resolve();
  const synthesize = async (request: TtsRequest): Promise<TtsOutput> => {
    if (request.voiceId !== config.voiceId) throw new Error('Azure voice differs from configured voice');
    if (request.speed !== config.speed) throw new Error('Azure speed differs from configured speed');
    if (request.locale !== 'zh-CN' || request.format !== 'mp3' || !request.text.trim() || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(request.text)) throw new Error('Invalid Azure synthesis request');
    const wait = 3100 - (now() - lastStarted);
    if (wait > 0) await sleep(wait);
    lastStarted = now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    const text = xml(request.text);
    const rate = Math.round((request.speed - 1) * 100);
    const spoken = request.speed === 1 ? text : `<prosody rate="${rate > 0 ? '+' : ''}${rate}%">${text}</prosody>`;
    try {
      let response: Response;
      try {
        response = await fetcher(`https://${config.region}.${host}/cognitiveservices/v1`, {
          method: 'POST', redirect: 'error', signal: controller.signal,
          headers: { 'Ocp-Apim-Subscription-Key': config.apiKey, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-96kbitrate-mono-mp3', 'User-Agent': 'language-playground-tts' },
          body: `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="zh-CN"><voice name="${xml(request.voiceId)}">${spoken}</voice></speak>`,
        });
      } catch { throw new TransientTtsError('Azure request failed or timed out'); }
      if (!response.ok) {
        // Never log the response body, headers or underlying network error (may contain credentials).
        await response.body?.cancel().catch(() => {});
        const message = `Azure HTTP ${response.status}; check F0 resource, region, voice availability and quota`;
        if (response.status === 429 || response.status >= 500) throw new TransientTtsError(message);
        throw new Error(message);
      }
      if (response.headers.get('content-type')?.split(';')[0].trim() !== 'audio/mpeg') {
        await response.body?.cancel().catch(() => {});
        throw new Error('Azure did not return MP3 audio');
      }
      let bytes: Uint8Array;
      try { bytes = new Uint8Array(await response.arrayBuffer()); }
      catch { throw new TransientTtsError('Azure audio download failed or timed out'); }
      if (!bytes.length) throw new Error('Azure returned empty MP3 audio');
      return { bytes, contentType: 'audio/mpeg' };
    } finally { clearTimeout(timer); }
  };
  return {
    id: 'azure',
    synthesize(request: TtsRequest): Promise<TtsOutput> {
      const result = queue.then(() => synthesize(request));
      queue = result.then(() => {}, () => {});
      return result;
    },
  };
}
