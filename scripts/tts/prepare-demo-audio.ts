import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { copyFile, mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { z } from 'zod';
import { collectTasks, type Task } from './core.ts';
import { validateMp3 } from './quality.ts';
import { commonAudioSchema } from '../../src/lib/content/common-audio.ts';
import { validateBank } from '../../src/lib/content/schema.ts';
import { demoAudioCatalogSchema } from '../../src/lib/content/demo-audio.ts';

const run = promisify(execFile);
const hash = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');
const aigcSchema = z.object({ Label: z.string(), ContentProducer: z.string().min(1), ProduceID: z.string() });
export function normalizeStreamingWav(input: Buffer): { bytes: Buffer; repaired: boolean; durationMs: number; aigc?: z.infer<typeof aigcSchema> } {
 if (input.toString('ascii',0,4) !== 'RIFF' || input.toString('ascii',8,12) !== 'WAVE' || input.length < 44) throw new Error('Invalid WAV container');
 const bytes = Buffer.from(input); let offset = 12; let format = false; let aigc: z.infer<typeof aigcSchema> | undefined;
 while (offset + 8 <= bytes.length) {
  const name = bytes.toString('ascii',offset,offset+4); const size = bytes.readUInt32LE(offset+4); const start = offset+8;
  if (name === 'data') {
   const actual = bytes.length-start;
   if (!format || actual < 4 || actual % 4 || (size !== 0xffffffff && size !== actual)) throw new Error('Truncated or unaligned WAV PCM');
   const riffSize = bytes.readUInt32LE(4);
   if (riffSize !== 0xffffffff && riffSize !== bytes.length-8) throw new Error('Incorrect WAV RIFF length');
   bytes.writeUInt32LE(bytes.length-8,4); bytes.writeUInt32LE(actual,offset+4);
   return { bytes, repaired: size === 0xffffffff || riffSize === 0xffffffff, durationMs: actual/160, aigc };
  }
  if (start+size > bytes.length) throw new Error('Truncated WAV chunk');
  if (name === 'fmt ') {
   if (size < 16 || bytes.readUInt16LE(start) !== 1 || bytes.readUInt16LE(start+2) !== 2 || bytes.readUInt32LE(start+4) !== 40000 || bytes.readUInt32LE(start+8) !== 160000 || bytes.readUInt16LE(start+12) !== 4 || bytes.readUInt16LE(start+14) !== 16) throw new Error('Unsupported WAV PCM format');
   format = true;
  }
  if (name === 'AIGC') aigc = aigcSchema.parse(JSON.parse(bytes.toString('utf8',start,start+size)));
  offset = start+size+(size%2);
 }
 throw new Error('Missing WAV PCM data');
}
const rowSchema = z.strictObject({ audioKey: z.string().regex(/^(common|listen|speak|story)\.[A-Za-z0-9._-]+\.v[1-9][0-9]*$/), file: z.string().regex(/^audio\/(common|listen|speak|story)\/[A-Za-z0-9._-]+\.wav$/), body: z.string().min(1), format: z.literal('wav'), bytes: z.number().int().positive().max(20 * 1024 * 1024), duration_s: z.number().positive(), sampleRate: z.literal(40000), channels: z.literal(2), bits: z.literal(16), sha256: z.string().regex(/^[a-f0-9]{64}$/), sourceUrl: z.url() });
type DeliveryRow = z.infer<typeof rowSchema>;

/** Validates the whole inventory and source bytes before any conversion or public writes. */
export async function preflightDemoAudio(raw: unknown, tasks: Task[], assetRoot: string): Promise<DeliveryRow[]> {
 const rows = z.array(rowSchema).min(1).parse(raw);
 const expected = new Map(tasks.map(task => [task.key, task.text.trim().normalize('NFC')]));
 const seen = new Set<string>();
 for (const row of rows) {
  if (seen.has(row.audioKey)) throw new Error(`Duplicate audio key: ${row.audioKey}`);
  seen.add(row.audioKey);
  if (expected.get(row.audioKey) !== row.body.trim().normalize('NFC')) throw new Error(`Audio text mismatch: ${row.audioKey}`);
 }
 if (seen.size !== expected.size || [...expected.keys()].some(key => !seen.has(key))) throw new Error('Incomplete audio delivery');
 const root = await realpath(assetRoot);
 for (const row of rows) {
  const file = await realpath(join(root, row.file)); const rel = relative(root, file);
  if (!rel || rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) throw new Error(`Unsafe audio path: ${row.audioKey}`);
  const bytes = await readFile(file);
  if (bytes.length !== row.bytes || hash(bytes) !== row.sha256) throw new Error(`Audio checksum mismatch: ${row.audioKey}`);
 }
 return rows;
}

const wavProbeSchema = z.object({ streams: z.array(z.object({ codec_name: z.literal('pcm_s16le'), sample_rate: z.coerce.number(), channels: z.number(), bits_per_sample: z.number() })).length(1), format: z.object({ format_name: z.literal('wav'), duration: z.coerce.number().positive() }) });

async function main(): Promise<void> {
 const read = async (file: string): Promise<unknown> => JSON.parse(await readFile(file, 'utf8'));
 const all: unknown[] = [];
 for (const moduleId of ['listen', 'speak', 'story']) {
  const bank = await read(`content/question-bank/${moduleId}.json`);
  if (!Array.isArray(bank)) throw new Error('Invalid question bank');
  all.push(...bank);
 }
 const common = commonAudioSchema.parse(await read('content/common-audio.json'));
 const tasks = collectTasks(validateBank(all), [common.encouragement]);
 const rows = await preflightDemoAudio(await read('public/assets/audio/delivery-manifest.json'), tasks, 'public/assets');
 const staging = resolve('output/audio-conversion'); await mkdir(staging, { recursive: true });
 await mkdir(join(staging,'normalized'), { recursive: true });
 const converted: Array<z.infer<typeof demoAudioCatalogSchema>['items'][number]> = [];
 for (let offset = 0; offset < rows.length; offset += 4) {
  const batch = await Promise.all(rows.slice(offset, offset + 4).map(async row => {
   const original = join('public/assets', row.file);
   const normalized = normalizeStreamingWav(await readFile(original));
   if (Math.abs(normalized.durationMs-row.duration_s*1000)>1) throw new Error(`PCM duration mismatch: ${row.audioKey}`);
   if (normalized.aigc?.ContentProducer !== 'doubao') throw new Error(`Unexpected or missing source producer: ${row.audioKey}`);
   const source = join(staging,'normalized',`${row.audioKey}.wav`);
   await writeFile(source,normalized.bytes);
   const { stdout } = await run('ffprobe', ['-v','error','-show_entries','stream=codec_name,sample_rate,channels,bits_per_sample:format=format_name,duration','-of','json',source], { timeout: 30000 });
   const probe = wavProbeSchema.parse(JSON.parse(stdout)); const stream = probe.streams[0];
   if (stream.sample_rate !== row.sampleRate || stream.channels !== row.channels || stream.bits_per_sample !== row.bits || Math.abs(probe.format.duration - row.duration_s) > 0.001) throw new Error(`WAV metadata mismatch: ${row.audioKey}`);
   const name = `${row.audioKey}-${row.sha256.slice(0,12)}-v1.mp3`; const target = join(staging, name);
   // Only the ignored conversion cache may be regenerated; delivered WAV files are never overwritten.
   await run('ffmpeg', ['-v','error','-xerror','-y','-i',source,'-map','0:a:0','-vn','-ar','44100','-ac','1','-codec:a','libmp3lame','-b:a','96k','-map_metadata','-1','-metadata','comment=AI-generated speech; source ContentProducer=doubao; candidate, review pending','-id3v2_version','3',target], { timeout: 60000 });
   const bytes = await readFile(target); const quality = await validateMp3({ bytes, contentType: 'audio/mpeg' });
   if (Math.abs(quality.durationMs - row.duration_s * 1000) > 150) throw new Error(`Converted duration mismatch: ${row.audioKey}`);
   return { key: row.audioKey, text: row.body.trim().normalize('NFC'), src: `/assets/demo-audio/${name}`, sha256: hash(bytes), durationMs: quality.durationMs, source: { file: `/assets/${row.file}`, sha256: row.sha256, url: row.sourceUrl, durationMs: Math.round(probe.format.duration * 1000) } };
  }));
  converted.push(...batch); console.log(`Validated and converted ${converted.length}/${rows.length}`);
 }
 const catalog = demoAudioCatalogSchema.parse({ version: 1, kind: 'unreviewed-audio-candidates', provenance: { provider: 'doubao', model: null, voiceId: null, speed: null, generatedDate: '2026-11-13', voiceDescription: '交付说明：温和青年女声；统一音色待人工试听确认', reviewStatus: 'pending' }, encoding: { format: 'mp3', sampleRate: 44100, channels: 1, bitRateKbps: 96 }, items: converted });
 await mkdir('public/assets/demo-audio', { recursive: true });
 for (const item of catalog.items) {
  const path = `public${item.src}`; const cached = join(staging, item.src.split('/').at(-1)!);
  try { await copyFile(cached, path, constants.COPYFILE_EXCL); } catch (error: unknown) {
   if (!(error instanceof Error && 'code' in error && error.code === 'EEXIST') || hash(await readFile(path)) !== item.sha256) throw error;
  }
 }
 await writeFile('content/demo/audio.json', JSON.stringify(catalog, null, 2) + '\n');
 console.log(`Saved ${converted.length} unreviewed demo audio candidates; source WAV files unchanged.`);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((error: unknown) => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; });
