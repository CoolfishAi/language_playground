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
/** Audio container formats the import chain accepts. */
export const AUDIO_FORMATS = ['mp3', 'wav'] as const;
export type AudioFormat = (typeof AUDIO_FORMATS)[number];
export function audioFormatOf(fileOrContentType: string): AudioFormat | null {
  const value = fileOrContentType.toLowerCase();
  if (value === 'audio/mpeg' || value === 'mp3' || value.endsWith('.mp3')) return 'mp3';
  if (value === 'audio/wav' || value === 'audio/wave' || value === 'audio/x-wav' || value === 'wav' || value.endsWith('.wav')) return 'wav';
  return null;
}
export const contentTypeOf = (format: AudioFormat): string => (format === 'mp3' ? 'audio/mpeg' : 'audio/wav');

/** Structural WAV check: RIFF/WAVE, PCM fmt chunk, whole frames, sane duration; no external tools needed. */
export function validateWavStruct(output: TtsOutput): QualityResult {
  const format = audioFormatOf(output.contentType);
  if (!output.bytes.length || format !== 'wav') throw new Error('Invalid WAV output');
  const bytes = Buffer.from(output.bytes);
  if (bytes.length < 44 || bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WAVE') throw new Error('Not a WAV container');
  let offset = 12;
  let pcm: { blockAlign: number; byteRate: number; sampleRate: number } | null = null;
  let dataLength = -1;
  while (offset + 8 <= bytes.length) {
    const name = bytes.toString('ascii', offset, offset + 4);
    const declared = bytes.readUInt32LE(offset + 4);
    const start = offset + 8;
    if (name === 'data') {
      // Streaming WAVs report 0xFFFFFFFF; the physical remainder is authoritative.
      dataLength = declared === 0xffffffff ? bytes.length - start : declared;
      if (start + dataLength > bytes.length || dataLength < 4) throw new Error('Truncated WAV PCM data');
      offset = start + dataLength + (dataLength % 2);
      break;
    }
    if (start + declared > bytes.length) throw new Error('Truncated WAV chunk');
    if (name === 'fmt ') {
      if (declared < 16) throw new Error('Invalid WAV fmt chunk');
      const audioFormat = bytes.readUInt16LE(start);
      const channels = bytes.readUInt16LE(start + 2);
      const sampleRate = bytes.readUInt32LE(start + 4);
      const bits = bytes.readUInt16LE(start + 14);
      if (audioFormat !== 1) throw new Error('Only PCM WAV is accepted');
      if (channels < 1 || channels > 2) throw new Error('Unsupported WAV channel count');
      if (sampleRate < 8000 || sampleRate > 96000) throw new Error('Unsupported WAV sample rate');
      if (![8, 16, 24, 32].includes(bits)) throw new Error('Unsupported WAV sample width');
      const blockAlign = channels * (bits / 8);
      if (blockAlign * sampleRate !== bytes.readUInt32LE(start + 8) || blockAlign !== bytes.readUInt16LE(start + 12)) throw new Error('Inconsistent WAV byte rate or block align');
      pcm = { blockAlign, byteRate: bytes.readUInt32LE(start + 8), sampleRate };
    }
    offset = start + declared + (declared % 2);
  }
  if (!pcm || dataLength < 0) throw new Error('Missing WAV fmt or data chunk');
  if (dataLength % pcm.blockAlign) throw new Error('WAV PCM size is not a whole number of frames');
  const durationMs = Math.round((dataLength / pcm.byteRate) * 1000);
  if (!Number.isSafeInteger(durationMs) || durationMs < 1) throw new Error('Invalid WAV duration');
  return { durationMs };
}

/** Accepts MP3 (ffprobe + full decode) and WAV (structural check) without guessing by extension. */
export async function validateAudio(output: TtsOutput, tools: { ffmpeg?: string; ffprobe?: string } = {}): Promise<QualityResult> {
  const format = audioFormatOf(output.contentType);
  if (!format) throw new Error('Unsupported audio content type; expected audio/mpeg or audio/wav');
  return format === 'mp3' ? validateMp3(output, tools) : Promise.resolve(validateWavStruct(output));
}

/** Requires an MP3 container, MP3 stream and full decode. */
export async function validateMp3(output: TtsOutput, tools: { ffmpeg?: string; ffprobe?: string } = {}): Promise<QualityResult> {  if (!output.bytes.length || output.contentType !== 'audio/mpeg') throw new Error('Invalid MP3 output');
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
