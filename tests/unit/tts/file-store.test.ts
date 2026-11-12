import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, mkdir, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { FileBatchStore } from '../../../scripts/tts/file-store';
import { generateBatch, TransientTtsError } from '../../../scripts/tts/batch';
let root = '';
let tempRoot = '';
afterEach(async () => { vi.useRealTimers(); if (root) { const checked = await realpath(root); if (checked !== resolve(root) || dirname(checked) !== resolve(tempRoot) || !basename(checked).startsWith('tts-test-')) throw new Error('Unsafe test directory'); await rm(checked, { recursive: true, force: true }); } root = ''; });
async function setup() { tempRoot = await realpath(tmpdir()); root = await mkdtemp(join(tempRoot, 'tts-test-')); await mkdir(join(root, 'content')); await writeFile(join(root, 'content/manifest.json'), JSON.stringify({ version: 1, images: {}, audio: {} })); }
const task = { key: 'listen.a.v1', text: '你好' };
function options() { return { provider: { id: 'fake', synthesize: vi.fn(async () => ({ bytes: new Uint8Array([1, 2]), contentType: 'audio/mpeg' })) }, voiceId: 'voice', speed: 1, store: new FileBatchStore(root, 'fake'), validate: async () => ({ durationMs: 100 }) }; }
describe('file-backed generation', () => {
  it('updates draft manifest only after validation, reuses intact files and regenerates for parameter changes', async () => {
    await setup(); const o = options(); expect((await generateBatch([task], o))[0].status).toBe('generated');
    const manifest = JSON.parse(await readFile(join(root, 'content/manifest.json'), 'utf8')); expect(manifest.audio[task.key].status).toBe('draft');
    expect((await generateBatch([task], o))[0].status).toBe('reused'); expect(o.provider.synthesize).toHaveBeenCalledTimes(1);
    expect((await generateBatch([task], { ...o, voiceId: 'other' }))[0].status).toBe('generated'); expect(o.provider.synthesize).toHaveBeenCalledTimes(2);
  });
  it('preserves previous entry and file when validation fails and resumes only unfinished work', async () => {
    await setup(); const o = options(); const second = { key: 'listen.b.v1', text: '再见' };
    await generateBatch([task], o); const before = await readFile(join(root, 'content/manifest.json'), 'utf8');
    const failed = await generateBatch([task, second], { ...o, validate: async () => { throw new Error('invalid'); } });
    expect(failed.map(x => x.status)).toEqual(['reused', 'failed']); expect(await readFile(join(root, 'content/manifest.json'), 'utf8')).toBe(before);
    const resumed = await generateBatch([task, second], o); expect(resumed.map(x => x.status)).toEqual(['reused', 'generated']);
  });
  it('preserves the old file and entry when a replacement fails validation', async () => {
    await setup(); const o = options(); await generateBatch([task], o);
    const before = await readFile(join(root, 'content/manifest.json'), 'utf8');
    const previous = JSON.parse(before).audio[task.key]; const oldPath = join(root, 'public', previous.src);
    const bytes = await readFile(oldPath);
    const result = await generateBatch([task], { ...o, voiceId: 'new', validate: async () => { throw new Error('bad'); } });
    expect(result[0].status).toBe('failed'); expect(await readFile(join(root, 'content/manifest.json'), 'utf8')).toBe(before); expect(await readFile(oldPath)).toEqual(bytes);
  });
  it('never replaces published entries and detects missing files on resume', async () => {
    await setup(); const o = options(); await generateBatch([task], o);
    const path = join(root, 'content/manifest.json'); const manifest = JSON.parse(await readFile(path, 'utf8'));
    await rm(join(root, 'public', manifest.audio[task.key].src));
    expect((await generateBatch([task], o))[0].status).toBe('generated');
    const updated = JSON.parse(await readFile(path, 'utf8')); updated.audio[task.key].status = 'published'; await writeFile(path, JSON.stringify(updated));
    const before = await readFile(path, 'utf8'); expect((await generateBatch([task], { ...o, voiceId: 'changed' }))[0].status).toBe('failed'); expect(await readFile(path, 'utf8')).toBe(before);
  });
  it('keeps the old manifest and audio when the manifest replacement fails', async () => {
    await setup(); const o = options(); await generateBatch([task], o);
    const path = join(root, 'content/manifest.json'); const before = await readFile(path, 'utf8');
    const entry = JSON.parse(before).audio[task.key]; const bytes = await readFile(join(root, 'public', entry.src));
    const { rename } = await import('node:fs/promises');
    const store = new FileBatchStore(root, 'fake', async (from, to) => { if (to === path) throw new Error('disk failure'); await rename(from, to); });
    const result = await generateBatch([task], { ...o, store, voiceId: 'new' });
    expect(result[0].status).toBe('failed'); expect(await readFile(path, 'utf8')).toBe(before); expect(await readFile(join(root, 'public', entry.src))).toEqual(bytes);
  });
  it('rejects invalid metadata before replacing the manifest', async () => {
    await setup(); const o = options(); await generateBatch([task], o);
    const path = join(root, 'content/manifest.json'); const before = await readFile(path, 'utf8');
    const { taskHash } = await import('../../../scripts/tts/core');
    const request = { text: task.text, locale: 'zh-CN' as const, voiceId: '', speed: 1, format: 'mp3' as const };
    await expect(o.store.commit(task, taskHash({ ...request, provider: 'fake' }), request, { bytes: new Uint8Array([3]), contentType: 'audio/mpeg' }, { durationMs: 1.5 })).rejects.toThrow();
    expect(await readFile(path, 'utf8')).toBe(before);
  });
  it('rejects conflicting keys before generating', async () => {
    await setup(); const o = options(); await expect(generateBatch([task, { ...task, text: '不同' }], o)).rejects.toThrow(/conflict/i); expect(o.provider.synthesize).not.toHaveBeenCalled();
  });
  it('retries transient failures a bounded number and does not retry authentication failures', async () => {
    await setup(); const o = options(); o.provider.synthesize.mockRejectedValue(new TransientTtsError('rate'));
    const p = generateBatch([task], { ...o, retries: 2, sleep: async () => {} }); expect((await p)[0].status).toBe('failed'); expect(o.provider.synthesize).toHaveBeenCalledTimes(3);
    o.provider.synthesize.mockReset().mockRejectedValue(new Error('authentication')); const q = generateBatch([task], o); expect((await q)[0].status).toBe('failed'); expect(o.provider.synthesize).toHaveBeenCalledTimes(1);
  });
});
