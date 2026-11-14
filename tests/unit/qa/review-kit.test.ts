// @vitest-environment node
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { prepareReviewKit, writeReviewKit } from '../../../scripts/qa/prepare-review-kit';

describe('人工验收包', () => {
 it('固定真实资源版本，完整提供音频、题目和人工空表而不审批', () => {
  const kit = prepareReviewKit(resolve('.'), 'http://127.0.0.1:3100');
  expect(kit.snapshot.audio).toHaveLength(141);
  expect(kit.snapshot.questions).toHaveLength(70);
  expect(kit.files['content-checks.csv'].split('\n')).toHaveLength(422);
  expect(kit.snapshot.questions.every(q => q.checks.every(c => c.status === 'pending'))).toBe(true);
  expect(kit.snapshot.audio.every(a => /^[a-f0-9]{64}$/.test(a.sha256))).toBe(true);
  expect(kit.files['index.html']).toContain('ST001');
  expect(kit.files['index.html']).toContain('<audio controls preload="none"');
  expect(kit.files['index.html']).not.toContain('autoplay');
  expect(kit.files['audio-checks.csv']).toContain('pending');
  expect(prepareReviewKit(resolve('.'), 'http://127.0.0.1:3100').snapshot.fingerprint).toBe(kit.snapshot.fingerprint);
  const lan = prepareReviewKit(resolve('.'), 'http://192.168.110.199:3300');
  expect(lan.snapshot.fingerprint).not.toBe(kit.snapshot.fingerprint);
  expect(lan.files['index.html']).toContain('http://192.168.110.199:3300/demo/child/exercise/L001');
 }, 60_000); // Full on-disk corpus contract, including several hundred SHA-256 reads.
 it('拒绝非本机明文远程地址、带路径的地址和覆盖已有人工结果', () => {
  expect(() => prepareReviewKit(resolve('.'), 'http://example.com')).toThrow();
  expect(() => prepareReviewKit(resolve('.'), 'http://127.0.0.1:3100/path')).toThrow();
  const kit = prepareReviewKit(resolve('.'), 'http://127.0.0.1:3100');
  const folder = mkdtempSync(join(tmpdir(), 'language-review-'));
  try {
   const directory = writeReviewKit(kit, folder);
   const file = join(directory, 'audio-checks.csv');
   writeFileSync(file, '人工记录，保留');
   expect(() => writeReviewKit(kit, folder)).toThrow(/已存在/);
   expect(readFileSync(file, 'utf8')).toBe('人工记录，保留');
  } finally { rmSync(folder, { recursive: true, force: true }); }
 });
});
