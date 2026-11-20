import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { z } from 'zod';
import { audioTextEntries } from '../../src/lib/content/audio-text.ts';
import { commonAudioSchema } from '../../src/lib/content/common-audio.ts';
import { demoAudioCatalogSchema } from '../../src/lib/content/demo-audio.ts';
import { manifestSchema, validateBank } from '../../src/lib/content/schema.ts';

const run = promisify(execFile);
const COMMENT = 'AI-generated speech; source ContentProducer=doubao; candidate, review pending';
/** Executable names default to PATH; FFMPEG_BIN/FFPROBE_BIN override for pinned installs. */
const FFMPEG = process.env.FFMPEG_BIN ?? 'ffmpeg';
const FFPROBE = process.env.FFPROBE_BIN ?? 'ffprobe';
const hash = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');

/** One row of a delivery manifest: the 15-field record published with each audio batch (extra fields are ignored). */
const rowSchema = z.object({
  audioKey: z.string().regex(/^(common|listen|speak|story)\.[A-Za-z0-9._-]+\.v[1-9][0-9]*$/),
  file: z.string().regex(/^audio\/(common|listen|speak|story)\/[A-Za-z0-9._-]+\.(wav|mp3)$/),
  body: z.string().min(1),
  format: z.enum(['wav', 'mp3']).optional(),
  bytes: z.number().int().positive(),
  duration_s: z.number().positive(),
  sampleRate: z.number().int().positive().optional(),
  channels: z.number().int().min(1).max(2).optional(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
  sourceUrl: z.string().nullable().optional(),
});
type Row = z.infer<typeof rowSchema>;
type CatalogItem = z.infer<typeof demoAudioCatalogSchema>['items'][number];

interface Measurement { codec: string; sampleRate: number; channels: number; durationMs: number; bitRateKbps: number }

async function measure(path: string): Promise<Measurement> {
  const { stdout } = await run(FFPROBE, ['-v', 'error', '-show_entries', 'stream=codec_name,sample_rate,channels:format=format_name,duration,bit_rate', '-of', 'json', path], { timeout: 30000, maxBuffer: 1024 * 1024 });
  const probe = z.object({
    streams: z.array(z.object({ codec_name: z.string(), sample_rate: z.coerce.number(), channels: z.number() })).min(1),
    format: z.object({ format_name: z.string(), duration: z.coerce.number().positive(), bit_rate: z.coerce.number().optional() }),
  }).parse(JSON.parse(stdout));
  if (probe.streams[0].codec_name !== 'mp3' || !probe.format.format_name.split(',').includes('mp3')) throw new Error(`Not an MP3 file: ${path}`);
  return { codec: 'mp3', sampleRate: probe.streams[0].sample_rate, channels: probe.streams[0].channels, durationMs: Math.round(probe.format.duration * 1000), bitRateKbps: Math.round((probe.format.bit_rate ?? 0) / 1000) };
}

/** WAV sources use the project profile; MP3 sources are kept byte-identical instead of re-encoded. */
async function produceMp3(source: string, target: string, isWav: boolean): Promise<void> {
  await mkdir(dirname(target), { recursive: true });
  if (!isWav) { await copyFile(source, target); return; }
  await run(FFMPEG, ['-v', 'error', '-xerror', '-y', '-i', source, '-map', '0:a:0', '-vn', '-ar', '44100', '-ac', '1', '-codec:a', 'libmp3lame', '-b:a', '96k', '-map_metadata', '-1', '-metadata', `comment=${COMMENT}`, '-id3v2_version', '3', target], { timeout: 120000 });
}

export function toCatalogItem(row: Row, mp3: { src: string; sha256: string; durationMs: number; encoding: CatalogItem['encoding'] }, deliveryBatch?: string): CatalogItem {
  return {
    key: row.audioKey,
    text: row.body.trim().normalize('NFC'),
    src: mp3.src,
    sha256: mp3.sha256,
    durationMs: mp3.durationMs,
    encoding: mp3.encoding,
    source: {
      file: `/assets/${row.file}`,
      sha256: row.sha256,
      url: row.sourceUrl ?? '',
      durationMs: Math.round(row.duration_s * 1000),
      ...(deliveryBatch ? { deliveryBatch } : {}),
    },
  };
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const apply = args.includes('--apply');
  const paths = args.filter(arg => arg !== '--apply' && arg !== '--dry-run');
  if (paths.length !== 1 || (apply && args.includes('--dry-run'))) throw new Error('Usage: node --experimental-strip-types scripts/tts/sync-delivery-audio.ts <delivery-manifest.json> [--dry-run|--apply]');

  const root = process.cwd();
  const rows = z.array(rowSchema).min(1).parse(JSON.parse(await readFile(resolve(paths[0]), 'utf8')));
  const batchDir = dirname(resolve(paths[0]));
  const deliveryBatch = /(\d{4}-\d{2}-\d{2})/.exec(batchDir)?.[1];
  const catalog = demoAudioCatalogSchema.parse(JSON.parse(await readFile(join(root, 'content/demo/audio.json'), 'utf8')));
  const manifest = manifestSchema.parse(JSON.parse(await readFile(join(root, 'content/manifest.json'), 'utf8')));

  const all: unknown[] = [];
  for (const name of ['listen', 'speak', 'story']) {
    const bank: unknown = JSON.parse(await readFile(join(root, 'content/question-bank', `${name}.json`), 'utf8'));
    if (!Array.isArray(bank)) throw new Error(`Invalid bank: ${name}`);
    all.push(...bank);
  }
  const common = commonAudioSchema.parse(JSON.parse(await readFile(join(root, 'content/common-audio.json'), 'utf8')));
  const expected = new Map<string, string>();
  for (const question of validateBank(all)) for (const entry of audioTextEntries(question)) expected.set(entry.key, entry.text.trim().normalize('NFC'));
  expected.set(common.encouragement.key, common.encouragement.text.trim().normalize('NFC'));

  const voiceId = Object.values(manifest.audio)[0]?.voiceId ?? catalog.provenance.voiceId ?? 'doubao-tts-unspecified';
  const provider = catalog.provenance.provider ?? 'doubao';
  let created = 0;
  const pending: CatalogItem[] = [];

  for (const row of rows) {
    const text = row.body.trim().normalize('NFC');
    if (expected.get(row.audioKey) !== text) throw new Error(`Audio text or key mismatch: ${row.audioKey}`);
    const source = join(root, 'public/assets', row.file);
    const bytes = await readFile(source);
    if (bytes.length !== row.bytes || hash(bytes) !== row.sha256) throw new Error(`Delivery checksum mismatch: ${row.audioKey}`);
    const isWav = row.file.toLowerCase().endsWith('.wav');
    const name = `${row.audioKey}-${row.sha256.slice(0, 12)}-v1.mp3`;
    const target = join(root, 'public/assets/demo-audio', name);
    let exists = true;
    try { exists = (await stat(target)).size > 0; } catch { exists = false; }
    if (!exists) {
      created += 1;
      if (!apply) continue;
      await produceMp3(source, target, isWav);
    }
    const measured = await measure(target);
    const expectedMs = Math.round(row.duration_s * 1000);
    if (Math.abs(measured.durationMs - expectedMs) > 150) throw new Error(`Runtime duration deviates too far: ${row.audioKey} (${expectedMs} vs ${measured.durationMs} ms)`);
    const item = toCatalogItem(row, {
      src: `/assets/demo-audio/${name}`,
      sha256: hash(await readFile(target)),
      durationMs: measured.durationMs,
      encoding: { format: 'mp3', sampleRate: measured.sampleRate, channels: measured.channels, bitRateKbps: measured.bitRateKbps },
    }, deliveryBatch);
    pending.push(item);
    manifest.audio[item.key] = {
      src: item.src,
      version: manifest.audio[item.key]?.version ?? 1,
      status: 'draft',
      text: item.text,
      locale: 'zh-CN',
      voiceId,
      provider,
      durationMs: item.durationMs,
      contentHash: item.sha256,
    };
  }

  for (const item of pending) {
    const at = catalog.items.findIndex(candidate => candidate.key === item.key);
    if (at >= 0) catalog.items[at] = item; else catalog.items.push(item);
  }
  demoAudioCatalogSchema.parse(catalog);
  manifestSchema.parse(manifest);
  if (!apply) {
    console.log(`Validated ${rows.length} deliveries; ${created} need conversion, ${rows.length - created} already converted. Dry-run, no project files written.`);
    return;
  }
  await writeFile(join(root, 'content/demo/audio.json'), `${JSON.stringify(catalog, null, 2)}\n`);
  await writeFile(join(root, 'content/manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`Synced ${pending.length} deliveries (new conversions: ${created}); catalog ${catalog.items.length} items, manifest ${Object.keys(manifest.audio).length} audio entries. Run "pnpm build:published" to refresh the course bundle.`);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((error: unknown) => { console.error(error instanceof Error ? error.message : 'Audio sync failed'); process.exitCode = 1; });
