import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAzureProvider, readAzureConfig, AZURE_VOICE } from '../../../scripts/tts/azure';
import { TransientTtsError } from '../../../scripts/tts/batch';

const env = { TTS_API_KEY: 'test-private-key', AZURE_SPEECH_REGION: 'eastus' };
const request = { text: '小猫 & 小狗 <一起> "玩"', locale: 'zh-CN' as const, voiceId: 'zh-CN-Xiaoxiao:DragonHDFlashLatestNeural', speed: 1, format: 'mp3' as const };
const mp3 = (): Response => new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'audio/mpeg' } });
afterEach(() => vi.useRealTimers());

describe('Azure production-side synthesis', () => {
  it('retains the requested Flash voice, escapes SSML, sends a private header and asks for an MP3 file', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(mp3());
    const provider = createAzureProvider(readAzureConfig(env), { fetch: fetcher });
    const output = await provider.synthesize(request);
    expect(provider.id).toBe('azure');
    expect(output.contentType).toBe('audio/mpeg');
    expect(output.bytes).toEqual(new Uint8Array([1, 2, 3]));
    const [url, options] = fetcher.mock.calls[0];
    expect(url).toBe('https://eastus.tts.speech.microsoft.com/cognitiveservices/v1');
    expect(options?.headers).toMatchObject({ 'Ocp-Apim-Subscription-Key': env.TTS_API_KEY, 'X-Microsoft-OutputFormat': 'audio-24khz-96kbitrate-mono-mp3' });
    expect(options?.body).toContain(`name="${AZURE_VOICE}"`);
    expect(options?.body).toContain('小猫 &amp; 小狗 &lt;一起&gt; &quot;玩&quot;');
    expect(options?.body).not.toContain('<prosody');
    expect(options?.redirect).toBe('error');
    expect(String(options?.body)).not.toContain(env.TTS_API_KEY);
  });

  it.each(['', 'undefined', 'null'])('rejects missing or placeholder credentials without revealing them: %s', value => {
    expect(() => readAzureConfig({ ...env, TTS_API_KEY: value })).toThrow(/TTS_API_KEY/);
    expect(() => readAzureConfig({ ...env, AZURE_SPEECH_REGION: value })).toThrow(/AZURE_SPEECH_REGION/);
  });

  it('rejects malformed endpoints, unselected providers and unsupported Flash speed before requesting', async () => {
    expect(() => readAzureConfig({ ...env, AZURE_SPEECH_REGION: 'eastus.evil.test/path' })).toThrow();
    expect(() => readAzureConfig({ ...env, TTS_PROVIDER: 'other' })).toThrow();
    const fetcher = vi.fn<typeof fetch>();
    const provider = createAzureProvider(readAzureConfig(env), { fetch: fetcher });
    await expect(provider.synthesize({ ...request, speed: 0.9 })).rejects.toThrow(/speed/);
    await expect(provider.synthesize({ ...request, voiceId: 'zh-CN-XiaoxiaoNeural' })).rejects.toThrow(/voice/);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it.each([401, 403, 400])('does not retry or expose Azure response text on HTTP %s', async status => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(env.TTS_API_KEY, { status }));
    const provider = createAzureProvider(readAzureConfig(env), { fetch: fetcher });
    try { await provider.synthesize(request); expect.fail('Expected Azure failure'); }
    catch (error) { expect(error).toBeInstanceOf(Error); expect(error).not.toBeInstanceOf(TransientTtsError); expect(String(error)).toContain(String(status)); expect(String(error)).not.toContain(env.TTS_API_KEY); }
  });

  it.each([429, 502, 503])('marks HTTP %s as a bounded-retry failure', async status => {
    const provider = createAzureProvider(readAzureConfig(env), { fetch: vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status })) });
    await expect(provider.synthesize(request)).rejects.toBeInstanceOf(TransientTtsError);
  });

  it('paces sequential requests for the F0 20/minute quota', async () => {
    let clock = 10000;
    const sleep = vi.fn(async (ms: number) => { clock += ms; });
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async () => mp3());
    const provider = createAzureProvider(readAzureConfig(env), { fetch: fetcher, now: () => clock, sleep });
    await provider.synthesize(request); await provider.synthesize(request);
    expect(sleep).toHaveBeenCalledWith(3100);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('aborts a hung request and redacts network errors', async () => {
    vi.useFakeTimers();
    const fetcher = vi.fn<typeof fetch>().mockImplementation((_url, init) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new Error(env.TTS_API_KEY)), { once: true });
    }));
    const provider = createAzureProvider(readAzureConfig(env), { fetch: fetcher });
    const pending = expect(provider.synthesize(request)).rejects.toThrow('Azure request failed or timed out');
    await vi.advanceTimersByTimeAsync(20000); await pending;
    expect(fetcher.mock.calls[0][1]?.signal?.aborted).toBe(true);
  });

  it.each(['text/html', 'application/json'])('rejects a successful non-audio response (%s)', async contentType => {
    const provider = createAzureProvider(readAzureConfig(env), { fetch: vi.fn<typeof fetch>().mockResolvedValue(new Response('not audio', { headers: { 'content-type': contentType } })) });
    await expect(provider.synthesize(request)).rejects.toThrow(/MP3/);
  });

  it('supports an explicitly configured ordinary voice speed without silently changing the voice', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(mp3());
    const config = readAzureConfig({ ...env, TTS_VOICE_ID: 'zh-CN-XiaoxiaoNeural', TTS_SPEED: '0.9' });
    await createAzureProvider(config, { fetch: fetcher }).synthesize({ ...request, voiceId: config.voiceId, speed: config.speed });
    expect(fetcher.mock.calls[0][1]?.body).toContain('<prosody rate="-10%">');
    expect(fetcher.mock.calls[0][1]?.body).toContain('name="zh-CN-XiaoxiaoNeural"');
  });

  it('rejects an empty MP3 response', async () => {
    const provider = createAzureProvider(readAzureConfig(env), { fetch: vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { headers: { 'content-type': 'audio/mpeg' } })) });
    await expect(provider.synthesize(request)).rejects.toThrow(/empty MP3/);
  });

  it('uses the sovereign endpoint for a China resource without sending its key to the global endpoint', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(mp3());
    const config = readAzureConfig({ ...env, AZURE_SPEECH_REGION: 'chinanorth3' });
    await createAzureProvider(config, { fetch: fetcher }).synthesize(request);
    expect(fetcher.mock.calls[0][0]).toBe('https://chinanorth3.tts.speech.azure.cn/cognitiveservices/v1');
  });
});
