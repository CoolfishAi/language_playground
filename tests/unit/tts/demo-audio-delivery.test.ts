// @vitest-environment node
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { normalizeStreamingWav, preflightDemoAudio } from '../../../scripts/tts/prepare-demo-audio';

it('repairs streaming WAV lengths in a copy without altering PCM and rejects truncated samples', () => {
 const wav = Buffer.alloc(48); wav.write('RIFF'); wav.writeUInt32LE(40,4); wav.write('WAVEfmt ',8); wav.writeUInt32LE(16,16);
 wav.writeUInt16LE(1,20); wav.writeUInt16LE(2,22); wav.writeUInt32LE(40000,24); wav.writeUInt32LE(160000,28); wav.writeUInt16LE(4,32); wav.writeUInt16LE(16,34); wav.write('data',36); wav.writeUInt32LE(0xffffffff,40); wav.writeInt16LE(100,44); wav.writeInt16LE(-100,46);
 const result = normalizeStreamingWav(wav);
 expect(result.repaired).toBe(true);
 expect(result.bytes.readUInt32LE(40)).toBe(4);
 expect(result.bytes.subarray(44)).toEqual(wav.subarray(44));
 expect(wav.readUInt32LE(40)).toBe(0xffffffff);
 expect(() => normalizeStreamingWav(wav.subarray(0,47))).toThrow();
 const truncated = Buffer.from(wav); truncated.writeUInt32LE(100,40);
 expect(() => normalizeStreamingWav(truncated)).toThrow();
});

it('rejects duplicate keys, changed text, traversal and altered bytes before conversion', async () => {
 const root = await mkdtemp(join(tmpdir(), 'language-audio-delivery-test-'));
 try {
  await mkdir(join(root, 'audio/common'), { recursive: true });
  const bytes = Buffer.from('unit fixture, not real audio');
  await writeFile(join(root, 'audio/common/common.encourage.v1.wav'), bytes);
  const item = { audioKey: 'common.encourage.v1', file: 'audio/common/common.encourage.v1.wav', body: '太棒啦！', format: 'wav', bytes: bytes.length, duration_s: 1, sampleRate: 40000, channels: 2, bits: 16, sha256: createHash('sha256').update(bytes).digest('hex'), sourceUrl: 'https://example.com/candidate' };
  const tasks = [{ key: item.audioKey, text: item.body }];
  await expect(preflightDemoAudio([item, item], tasks, root)).rejects.toThrow(/Duplicate/);
  await expect(preflightDemoAudio([{ ...item, body: '改写正文' }], tasks, root)).rejects.toThrow(/text/);
  await expect(preflightDemoAudio([{ ...item, file: '../outside.wav' }], tasks, root)).rejects.toThrow();
  await expect(preflightDemoAudio([{ ...item, sha256: '0'.repeat(64) }], tasks, root)).rejects.toThrow(/checksum/);
  await expect(preflightDemoAudio([], tasks, root)).rejects.toThrow();
 } finally { await rm(root, { recursive: true, force: true }); }
});
