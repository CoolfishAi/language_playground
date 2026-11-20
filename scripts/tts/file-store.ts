import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { manifestSchema } from '../../src/lib/content/schema.ts';
import type { BatchStore, QualityResult } from './batch.ts';
import type { AudioAssetIdentity, Task, TtsOutput } from './core.ts';
import { audioFormatOf } from './quality.ts';
/** Writes immutable hash-named files before atomically replacing the manifest. */
export class FileBatchStore implements BatchStore {
  private root: string;
  private providerId: string;
  private replace: (from: string, to: string) => Promise<void>;
  constructor(root: string, providerId: string, replace: (from: string, to: string) => Promise<void> = rename) {
    this.root = root;
    this.providerId = providerId;
    this.replace = replace;
  }
  async isReusable(key: string, hash: string): Promise<boolean> {
    try {
      const manifest = manifestSchema.parse(JSON.parse(await readFile(join(this.root, 'content', 'manifest.json'), 'utf8')));
      const entry = manifest.audio[key];
      if (!entry) return false;
      const stored = /\/([a-f0-9]{64})-([a-f0-9]{64})\.(mp3|wav)$/.exec(entry.src);
      if (!stored || stored[1] !== hash || stored[2] !== entry.contentHash) return false;
      const folder = key.split('.')[0];
      if (!/^(common|listen|speak|story)$/.test(folder) || !/^[a-f0-9]{64}$/.test(entry.contentHash) || !/^[a-f0-9]{64}$/.test(hash)) return false;
      const bytes = await readFile(join(this.root, 'public', 'assets', 'audio', 'zh-CN', folder, `${hash}-${entry.contentHash}.${stored[3]}`));
      return createHash('sha256').update(bytes).digest('hex') === entry.contentHash;
    } catch { return false; }
  }
  async commit(task: Task, hash: string, request: AudioAssetIdentity, output: TtsOutput, quality: QualityResult): Promise<void> {
    if (!/^(common|listen|speak|story)\.[A-Za-z0-9._-]+$/.test(task.key) || !/^[a-f0-9]{64}$/.test(hash)) throw new Error('Invalid audio key');
    const format = audioFormatOf(output.contentType);
    if (!format) throw new Error('Unsupported audio content type');
    const manifestPath = join(this.root, 'content', 'manifest.json');
    const manifest = manifestSchema.parse(JSON.parse(await readFile(manifestPath, 'utf8')));
    if (manifest.audio[task.key]?.status === 'published') throw new Error('Published audio cannot be replaced');
    const contentHash = createHash('sha256').update(output.bytes).digest('hex');
    const folder = task.key.split('.')[0];
    const relative = `/assets/audio/zh-CN/${folder}/${hash}-${contentHash}.${format}`;
    manifest.audio[task.key] = {
      src: relative,
      version: (manifest.audio[task.key]?.version ?? 0) + 1,
      status: 'draft',
      text: task.text,
      locale: request.locale,
      voiceId: request.voiceId,
      provider: this.providerId,
      durationMs: quality.durationMs,
      contentHash,
    };
    manifestSchema.parse(manifest);
    const dir = join(this.root, 'public', 'assets', 'audio', 'zh-CN', folder); await mkdir(dir, { recursive: true });
    const finalPath = join(dir, `${hash}-${contentHash}.${format}`); const temp = `${finalPath}.${randomUUID()}.tmp`;
    try { await writeFile(temp, output.bytes, { flag: 'wx' }); await this.replace(temp, finalPath); } finally { await rm(temp, { force: true }); }


    const manifestTemp = `${manifestPath}.${randomUUID()}.tmp`;
    try { await writeFile(manifestTemp, `${JSON.stringify(manifest, null, 2)}\n`, { flag: 'wx' }); await this.replace(manifestTemp, manifestPath); } finally { await rm(manifestTemp, { force: true }); }
  }
}
