import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';
import { validateAudio, validateWavStruct } from '../../../scripts/tts/quality';

const exec = promisify(execFile);

/** Builds a small PCM WAV, mirroring the delivered TTS layout (40000 Hz / 2 ch / 16 bit). */
function pcmWav(frames: number, { rate = 40000, channels = 2, bits = 16 } = {}): Buffer {
  const blockAlign = channels * (bits / 8);
  const data = Buffer.alloc(frames * blockAlign);
  for (let index = 0; index < frames * channels; index++) data.writeInt16LE(((index * 37) % 4000) - 2000, index * 2);
  const fmt = Buffer.alloc(16);
  fmt.writeUInt16LE(1, 0); fmt.writeUInt16LE(channels, 2); fmt.writeUInt32LE(rate, 4);
  fmt.writeUInt32LE(rate * blockAlign, 8); fmt.writeUInt16LE(blockAlign, 12); fmt.writeUInt16LE(bits, 14);
  const chunks = [
    Buffer.concat([Buffer.from('fmt '), Buffer.from([16, 0, 0, 0]), fmt]),
    Buffer.concat([Buffer.from('data'), Buffer.from([0, 0, 0, 0]), data]),
  ];
  // Placeholder 0xFFFFFFFF data length: the streaming header the TTS tool returns.
  chunks[1].writeUInt32LE(0xffffffff, 4);
  const body = Buffer.concat(chunks);
  const riff = Buffer.concat([Buffer.from('RIFF'), Buffer.from([0xff, 0xff, 0xff, 0xff]), Buffer.from('WAVE'), body]);
  return riff;
}

describe('dual-format audio validation', () => {
  it('accepts structural WAV and derives its duration without external tools', () => {
    const bytes = pcmWav(4000);
    expect(validateWavStruct({ bytes, contentType: 'audio/wav' })).toEqual({ durationMs: 100 });
  });
  it('rejects truncated WAV PCM', () => {
    const bytes = pcmWav(4000).subarray(0, 60);
    expect(() => validateWavStruct({ bytes, contentType: 'audio/wav' })).toThrow();
  });
  it('rejects a WAV whose declared data length exceeds the file', () => {
    const bytes = pcmWav(4000);
    bytes.writeUInt32LE(bytes.length * 2, 40);
    expect(() => validateWavStruct({ bytes, contentType: 'audio/wav' })).toThrow();
  });
  it('routes MP3 content types to the MP3 validator instead of the WAV parser', async () => {
    await expect(validateAudio({ bytes: pcmWav(400), contentType: 'audio/mpeg' })).rejects.toThrow();
  });
  it('refuses unknown or mismatched content types', async () => {
    await expect(validateAudio({ bytes: pcmWav(400), contentType: 'audio/ogg' })).rejects.toThrow();
  });
});

describe('WAV delivery import', () => {
  it('imports a .wav delivery as a draft and stores a .wav asset that can be reused', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'audio-import-wav-')); const project = process.cwd();
    try {
      await mkdir(join(dir, 'content/question-bank'), { recursive: true });
      for (const name of ['listen', 'speak', 'story']) await cp(join(project, `content/question-bank/${name}.json`), join(dir, `content/question-bank/${name}.json`));
      await cp(join(project, 'content/common-audio.json'), join(dir, 'content/common-audio.json'));
      const original = JSON.stringify({ version: 1, images: {}, audio: {}, animations: {} });
      await writeFile(join(dir, 'content/manifest.json'), original);
      const audio = pcmWav(8000);
      await writeFile(join(dir, 'sample.wav'), audio);
      const receipt = { schemaVersion: 1, source: 'GPT', provider: 'fixture', voiceId: 'test-only', speed: 1, generatedAt: '2026-11-18T00:00:00.000Z', items: [{ audioKey: 'listen.L001.prompt.v1', text: '请找到小猫', file: 'sample.wav', sha256: createHash('sha256').update(audio).digest('hex') }] };
      await writeFile(join(dir, 'receipt.json'), JSON.stringify(receipt));
      const script = resolve(project, 'scripts/tts/import-delivery.ts');
      const command = (...args: string[]) => exec(process.execPath, ['--experimental-strip-types', script, join(dir, 'receipt.json'), ...args], { cwd: dir });

      expect((await command()).stdout).toContain('dry-run');
      expect(await readFile(join(dir, 'content/manifest.json'), 'utf8')).toBe(original);
      expect((await command('--apply')).stdout).toContain('imported draft');

      const entry = JSON.parse(await readFile(join(dir, 'content/manifest.json'), 'utf8')).audio['listen.L001.prompt.v1'];
      expect(entry.status).toBe('draft');
      expect(entry.src).toMatch(/^\/assets\/audio\/zh-CN\/listen\/[a-f0-9]{64}-[a-f0-9]{64}\.wav$/);
      expect(entry.durationMs).toBe(200);
      expect(await readdir(join(dir, 'public/assets/audio/zh-CN/listen'))).toHaveLength(1);
      expect((await command('--apply')).stdout).toContain('reused');
    } finally { await rm(dir, { recursive: true, force: true }); }
  }, 30000);
  it('rejects a WAV delivery whose bytes are not PCM', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'audio-import-wav-bad-')); const project = process.cwd();
    try {
      await mkdir(join(dir, 'content/question-bank'), { recursive: true });
      for (const name of ['listen', 'speak', 'story']) await cp(join(project, `content/question-bank/${name}.json`), join(dir, `content/question-bank/${name}.json`));
      await cp(join(project, 'content/common-audio.json'), join(dir, 'content/common-audio.json'));
      const original = JSON.stringify({ version: 1, images: {}, audio: {}, animations: {} });
      await writeFile(join(dir, 'content/manifest.json'), original);
      const corrupt = Buffer.from('RIFF....WAVEnotpcm');
      await writeFile(join(dir, 'bad.wav'), corrupt);
      const receipt = { schemaVersion: 1, source: 'GPT', provider: 'fixture', voiceId: 'test-only', speed: 1, generatedAt: '2026-11-18T00:00:00.000Z', items: [{ audioKey: 'listen.L001.prompt.v1', text: '请找到小猫', file: 'bad.wav', sha256: createHash('sha256').update(corrupt).digest('hex') }] };
      await writeFile(join(dir, 'receipt.json'), JSON.stringify(receipt));
      const script = resolve(project, 'scripts/tts/import-delivery.ts');
      await expect(exec(process.execPath, ['--experimental-strip-types', script, join(dir, 'receipt.json'), '--apply'], { cwd: dir })).rejects.toThrow();
      expect(await readFile(join(dir, 'content/manifest.json'), 'utf8')).toBe(original);
    } finally { await rm(dir, { recursive: true, force: true }); }
  }, 30000);
});
