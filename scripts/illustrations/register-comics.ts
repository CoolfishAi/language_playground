import { readFileSync, writeFileSync, renameSync, unlinkSync, openSync, closeSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { z } from 'zod';
import { artworkCatalogSchema, artworkProvenance, matchesRegisteredArtwork } from '../../src/lib/content/artwork.ts';
import { manifestSchema, validateBank, type Manifest } from '../../src/lib/content/schema.ts';
import { collectReferences } from '../../src/lib/content/assets.ts';
import { ledgerSchema, makeEntry, validateEntry } from '../content-review/review.ts';
import { publicChecks } from '../release/validate-candidate.ts';

type FileHash = (src: string) => string | null;
type VerifyImage = (src: string, sha256: string, width: number, height: number) => void;

/** Preflight is pure: no changes to inputs, files, approval or question wording. */
export function planComicRegistration(bankInput: unknown, manifestInput: unknown, catalogInput: unknown, ledgerInput: unknown, fileHash: FileHash, verifyImage: VerifyImage): { manifest: Manifest; ledger: z.infer<typeof ledgerSchema>; changedKeys: string[] } {
  const questions = validateBank(bankInput);
  const manifest = manifestSchema.parse(manifestInput);
  const originalManifest = manifestSchema.parse(manifestInput);
  const catalog = artworkCatalogSchema.parse(catalogInput);
  const ledger = ledgerSchema.parse(ledgerInput);
  if (new Set(ledger.entries.map(e => e.id)).size !== ledger.entries.length) throw new Error('Duplicate ledger IDs');
  const keys = [...new Set(questions.flatMap(collectReferences).filter(ref => ref.kind === 'images').map(ref => ref.key))];
  const changedKeys: string[] = [];
  const verified = new Map<string, string>();
  for (const key of keys) {
    const original = manifest.images[key];
    const image = catalog.images.find(item => item.key === key);
    if (!original || !image || (image.sourceSvg && !fileHash(image.sourceSvg)) || image.referenceImages?.some(src => !fileHash(src))) throw new Error(`Missing artwork/source: ${key}`);
    const registered = matchesRegisteredArtwork(original, image, catalog);
    if (!registered && (original.status !== 'draft' || original.artwork || original.src !== image.sourceSvg)) throw new Error(`Conflicting or protected artwork: ${key}`);
    const signature = `${image.sha256}:${image.width}:${image.height}`;
    if (verified.has(image.src) && verified.get(image.src) !== signature) throw new Error(`Conflicting shared image: ${key}`);
    if (!verified.has(image.src)) {
      if (fileHash(image.src) !== image.sha256) throw new Error(`Image hash mismatch: ${key}`);
      verifyImage(image.src, image.sha256, image.width, image.height);
      verified.set(image.src, signature);
    }
    if (!registered) {
      manifest.images[key] = { ...original, src: image.src, width: image.width, height: image.height, version: original.version + 1, artwork: artworkProvenance(catalog, image) };
      changedKeys.push(key);
    }
  }
  for (const q of questions) {
    if (!collectReferences(q).some(ref => ref.kind === 'images' && changedKeys.includes(ref.key))) continue;
    const index = ledger.entries.findIndex(entry => entry.id === q.id);
    const entry = ledger.entries[index];
    if (!entry || q.status !== 'draft' || q.review || entry.conclusion !== 'pending' || entry.review || Object.values(entry.checks).some(c => c.status !== 'pending' || c.evidence.trim())) throw new Error(`Protect human review: ${q.id}`);
    if (validateEntry(q, originalManifest, entry, fileHash).length) throw new Error(`Stale review snapshot: ${q.id}`);
    const fresh = makeEntry(q, manifest, fileHash);
    if (fresh.version !== entry.version || fresh.questionHash !== entry.questionHash) throw new Error(`Question snapshot changed: ${q.id}`);
    ledger.entries[index] = { ...entry, resources: fresh.resources, changeReason: '登记已有漫画草稿，刷新资源快照；人工审核仍待完成' };
  }
  return { manifest, ledger, changedKeys };
}

function verifyPublicImage(src: string, _sha256: string, width: number, height: number): void {
  const file = resolve(`public${src}`);
  const probe = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=codec_name,width,height', '-of', 'json', file], { encoding: 'utf8', timeout: 15000, windowsHide: true });
  if (probe.status !== 0) throw new Error(`Image probe failed: ${src}: ${probe.error?.message ?? probe.stderr}`);
  const result = z.object({ streams: z.array(z.object({ codec_name: z.enum(['png', 'mjpeg']), width: z.number(), height: z.number() })).length(1) }).parse(JSON.parse(probe.stdout));
  if (result.streams[0].width !== width || result.streams[0].height !== height || (src.endsWith('.png') ? result.streams[0].codec_name !== 'png' : result.streams[0].codec_name !== 'mjpeg')) throw new Error(`Image dimensions/format mismatch: ${src}`);
  const decode = spawnSync('ffmpeg', ['-v', 'error', '-xerror', '-i', file, '-frames:v', '1', '-f', 'null', '-'], { encoding: 'utf8', timeout: 15000, windowsHide: true });
  if (decode.status !== 0) throw new Error(`Image decode failed: ${src}: ${decode.error?.message ?? decode.stderr}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  let lock: number | undefined;
  const lockPath = 'content/.comic-registration.lock';
  const targets = ['content/manifest.json', 'content/reviews/ledger.json'];
  const staged: string[] = [];
  try {
    const args = process.argv.slice(2);
    if (args.some(arg => !['--apply', '--pilot'].includes(arg)) || new Set(args).size !== args.length) throw new Error('Usage: register-comics.ts [--pilot] [--apply] (default: dry run)');
    const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
    const bank = validateBank(['listen', 'speak', 'story'].flatMap(name => z.array(z.unknown()).parse(read(`content/question-bank/${name}.json`))));
    const selected = args.includes('--pilot') ? bank.filter(q => ['L001', 'S001', 'ST001'].includes(q.id)) : bank;
    if (args.includes('--pilot') && selected.length !== 3) throw new Error('Missing pilot questions');
    const originals = targets.map(path => readFileSync(path, 'utf8'));
    const checks = publicChecks('public');
    const result = planComicRegistration(selected, JSON.parse(originals[0]), read('content/demo/illustrations.json'), JSON.parse(originals[1]), checks.fileHash, (src, hash, width, height) => {
      if (!checks.imageFormat(src)) throw new Error(`Image signature mismatch: ${src}`);
      verifyPublicImage(src, hash, width, height);
    });
    if (args.includes('--apply') && result.changedKeys.length) {
      lock = openSync(lockPath, 'wx');
      if (targets.some((path, i) => readFileSync(path, 'utf8') !== originals[i])) throw new Error('Content changed during preflight; rerun');
      // Preserve the existing field order and untouched historical entries.
      const persisted = JSON.parse(originals[0]) as Manifest;
      for (const key of result.changedKeys) persisted.images[key] = { ...persisted.images[key], ...result.manifest.images[key] };
      const values = [persisted, result.ledger];
      for (const [i, path] of targets.entries()) {
        const temp = `${path}.comic-${process.pid}.tmp`; staged.push(temp);
        writeFileSync(temp, JSON.stringify(values[i], null, 2) + '\n', { flag: 'wx' });
      }
      try { targets.forEach((path, i) => renameSync(staged[i], path)); }
      catch (error) { targets.forEach((path, i) => writeFileSync(path, originals[i])); throw error; }
    }
    console.log(JSON.stringify({ mode: args.includes('--apply') ? 'apply' : 'dry-run', questions: selected.length, changedKeys: result.changedKeys.length, approval: 'unchanged; no publication' }));
  } catch (error) { console.error(error); process.exitCode = 1; }
  finally {
    for (const path of staged) if (existsSync(path)) unlinkSync(path);
    if (lock !== undefined) { closeSync(lock); unlinkSync(lockPath); }
  }
}
