import { execFile } from 'node:child_process';
import { mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { z } from 'zod';
import type { TtsOutput } from './core.ts';
import type { QualityResult } from './batch.ts';

const run = promisify(execFile);
const probeSchema = z.object({
  streams: z.array(z.object({ codec_name: z.string() })),
  format: z.object({ format_name: z.string(), duration: z.coerce.number().positive() }),
});

/** Requires an MP3 container, MP3 stream and full decode. */
export async function validateMp3(output: TtsOutput, tools: { ffmpeg?: string; ffprobe?: string } = {}): Promise<QualityResult> {
  if (!output.bytes.length || output.contentType !== 'audio/mpeg') throw new Error('Invalid MP3 output');
  const tempRoot = await realpath(tmpdir());
  const dir = await mkdtemp(join(tempRoot, 'language-tts-'));
  const checked = await realpath(dir);
  if (dirname(checked) !== resolve(tempRoot) || !basename(checked).startsWith('language-tts-')) {
    throw new Error('Unsafe temporary directory');
  }
  const path = join(checked, 'audio.mp3');
  try {
    await writeFile(path, output.bytes);
    const { stdout } = await run(tools.ffprobe ?? 'ffprobe', [
      '-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=codec_name:format=duration,format_name', '-of', 'json', path,
    ], { timeout: 30000, maxBuffer: 1024 * 1024 });
    const probe = probeSchema.parse(JSON.parse(stdout));
    if (probe.streams.length !== 1 || probe.streams[0].codec_name !== 'mp3' || probe.format.format_name !== 'mp3') {
      throw new Error('Not an MP3 container and stream');
    }
    await run(tools.ffmpeg ?? 'ffmpeg', ['-v', 'error', '-xerror', '-i', path, '-f', 'null', '-'], { timeout: 60000, maxBuffer: 1024 * 1024 });
    return { durationMs: Math.max(1, Math.round(probe.format.duration * 1000)) };
  } catch {
    throw new Error('MP3 probe or full decode failed; check audio and ffmpeg/ffprobe availability');
  } finally {
    const cleanupPath = await realpath(checked);
    if (cleanupPath !== checked || dirname(cleanupPath) !== resolve(tempRoot) || !basename(cleanupPath).startsWith('language-tts-')) {
      throw new Error('Unsafe temporary directory cleanup');
    }
    await rm(cleanupPath, { recursive: true, force: true });
  }
}
