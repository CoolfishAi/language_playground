import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateMp3 } from '../../../scripts/tts/quality';
describe('MP3 validation', () => {
  it('rejects fake bytes even when an MP3 MIME type is claimed', async () => {
    await expect(validateMp3({ bytes: new Uint8Array([73, 68, 51]), contentType: 'audio/mpeg' })).rejects.toThrow();
  });
  it('rejects output when the decoder is unavailable', async () => {
    await expect(validateMp3({ bytes: new Uint8Array([1]), contentType: 'audio/mpeg' }, { ffmpeg: 'missing-tts-ffmpeg-executable' })).rejects.toThrow();
  });
  it('accepts a decodable MP3 and rejects the same MP3 stream in a WAV container', async () => {
    const tempRoot = await realpath(tmpdir());
    const dir = await mkdtemp(join(tempRoot, 'tts-quality-test-'));
    const checked = await realpath(dir);
    if (dirname(checked) !== resolve(tempRoot) || !basename(checked).startsWith('tts-quality-test-')) throw new Error('Unsafe test directory');
    try {
      const mp3 = join(checked, 'valid.mp3');
      const wav = join(checked, 'container.wav');
      execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=0.2', '-c:a', 'libmp3lame', '-y', mp3]);
      execFileSync('ffmpeg', ['-v', 'error', '-i', mp3, '-c:a', 'copy', '-y', wav]);
      const good = await validateMp3({ bytes: await readFile(mp3), contentType: 'audio/mpeg' });
      expect(good.durationMs).toBeGreaterThan(0);
      await expect(validateMp3({ bytes: await readFile(wav), contentType: 'audio/mpeg' })).rejects.toThrow();
      await expect(validateMp3({ bytes: await readFile(mp3), contentType: 'audio/mpeg' }, { ffmpeg: 'missing-tts-ffmpeg-executable' })).rejects.toThrow();
    } finally {
      const cleanupPath = await realpath(dir);
      if (cleanupPath !== checked || dirname(cleanupPath) !== resolve(tempRoot) || !basename(cleanupPath).startsWith('tts-quality-test-')) throw new Error('Unsafe test cleanup');
      await rm(cleanupPath, { recursive: true, force: true });
    }
  }, 20000); // Multiple real encoder/probe processes also run during parallel browser QA.
});
