// @vitest-environment node
import { expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, copyFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, relative, isAbsolute } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { validateBank, manifestSchema } from '../../../src/lib/content/schema';
import { collectReferences } from '../../../src/lib/content/assets';
import { makeEntry } from '../../../scripts/content-review/review';
import rawManifest from '../../../content/manifest.json';
import rawCatalog from '../../../content/demo/illustrations.json';
import listen from '../../../content/question-bank/listen.json';
import speak from '../../../content/question-bank/speak.json';
import story from '../../../content/question-bank/story.json';

it('CLI dry run is read only; apply is idempotent; corrupt files and wrong dimensions fail before writing', () => {
  const root = mkdtempSync(join(tmpdir(), 'language-comic-test-'));
  const write = (path: string, value: unknown) => { const file = join(root, path); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, JSON.stringify(value, null, 2) + '\n'); };
  try {
    const bank = validateBank([...listen, ...speak, ...story]).filter(q => ['L001', 'S001', 'ST001'].includes(q.id));
    const keys = new Set(bank.flatMap(collectReferences).filter(r => r.kind === 'images').map(r => r.key));
    // Multiple keys deliberately share one real raster: test deduplication without
    // repeatedly starting external decoders for the same CLI fixture.
    const raster = rawCatalog.images[0];
    const catalog = { ...rawCatalog, images: rawCatalog.images.filter(i => keys.has(i.key)).map(i => ({ ...i, src: raster.src, sha256: raster.sha256, width: raster.width, height: raster.height, prompt: 'Shared raster CLI fixture; no content approval' })) };
    const manifest = manifestSchema.parse({ version: 1, images: {}, audio: {} });
    for (const image of catalog.images) {
      if (!image.sourceSvg) throw new Error('Legacy CLI fixture must retain its SVG source');
      const original = manifestSchema.parse(rawManifest).images[image.key];
      const { artwork: _artwork, ...rest } = original; void _artwork;
      manifest.images[image.key] = { ...rest, src: image.sourceSvg, version: 1 };
      for (const src of [image.src, image.sourceSvg]) {
        const target = join(root, 'public', src); mkdirSync(dirname(target), { recursive: true }); copyFileSync(resolve(`public${src}`), target);
      }
    }
    const fileHash = (src: string) => { try { return createHash('sha256').update(readFileSync(join(root, 'public', src))).digest('hex'); } catch { return null; } };
    for (const name of ['listen', 'speak', 'story']) write(`content/question-bank/${name}.json`, bank.filter(q => q.moduleId === name));
    write('content/manifest.json', manifest);
    write('content/demo/illustrations.json', catalog);
    write('content/reviews/ledger.json', { formatVersion: 1, entries: bank.map(q => makeEntry(q, manifest, fileHash)) });
    const snapshot = () => ['content/manifest.json', 'content/reviews/ledger.json'].map(path => readFileSync(join(root, path), 'utf8'));
    const run = (...args: string[]) => spawnSync(process.execPath, ['--experimental-strip-types', resolve('scripts/illustrations/register-comics.ts'), '--pilot', ...args], { cwd: root, encoding: 'utf8', timeout: 45000, windowsHide: true });
    const before = snapshot();
    expect(run().status).toBe(0); expect(snapshot()).toEqual(before);
    const applied = run('--apply'); expect(applied.stderr).toBe(''); expect(applied.status).toBe(0);
    expect(JSON.parse(applied.stdout).changedKeys).toBe(8);
    const after = snapshot(); expect(after).not.toEqual(before);
    expect(run('--apply').status).toBe(0); expect(snapshot()).toEqual(after);
    // Exercise the actual image decoder/metadata check, not a mocked file-exists result.
    const wrong = structuredClone(catalog); wrong.images[0].width += 1;
    write('content/manifest.json', manifest); write('content/reviews/ledger.json', JSON.parse(before[1])); write('content/demo/illustrations.json', wrong);
    const unchanged = snapshot(); expect(run('--apply').status).toBe(1); expect(snapshot()).toEqual(unchanged);
    write('content/demo/illustrations.json', catalog);
    writeFileSync(join(root, 'public', catalog.images[0].src), 'corrupt image');
    expect(run('--apply').status).toBe(1); expect(snapshot()).toEqual(unchanged);
  } finally {
    const rel = relative(resolve(tmpdir()), resolve(root));
    if (!rel.startsWith('language-comic-test-') || rel.startsWith('..') || isAbsolute(rel)) throw new Error('Unsafe test cleanup path');
    rmSync(root, { recursive: true, force: true });
  }
}, 60000);
