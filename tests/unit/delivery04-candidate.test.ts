import { describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isValidPublicAsset } from '../../src/lib/content/file-validation';
import { inspectCandidate, publicChecks } from '../../scripts/release/validate-candidate';
import { makeEntry } from '../../scripts/content-review/review';
import { exerciseSchema, manifestSchema } from '../../src/lib/content/schema';
import listen from '../../content/question-bank/listen.json';
import manifest from '../../content/manifest.json';
import common from '../../content/common-audio.json';

const hash = (src: string): string => `fixture-hash:${src}`;
const exists = (): boolean => true;
const imageFormat = (): boolean => true;
const review = { reviewedAt: '2026-01-01T00:00:00Z', reviewer: 'fixture' };
const q = exerciseSchema.parse({ ...listen[0], status: 'published', review });
if (q.type !== 'picture_select') throw new Error('Fixture must be a picture selection exercise');
const image = { src: '/fixture.png', alt: 'fixture', width: 1, height: 1, version: 1, status: 'published' };
const audio = { src: '/fixture.mp3', text: q.prompt.text, locale: 'zh-CN', voiceId: 'fixture', provider: 'fixture', durationMs: 1, contentHash: 'fixture', version: 1, status: 'published' };
const assets = manifestSchema.parse({ version: 1, images: Object.fromEntries(q.options.map(o => [o.imageKey, image])), audio: { [q.prompt.audioKey]: audio, [common.encouragement.key]: { ...audio, text: common.encouragement.text } } });
const original = makeEntry(q, assets, hash);
const entry = { ...original, checks: Object.fromEntries(Object.entries(original.checks).map(([key]) => [key, { status: 'passed', evidence: 'fixture evidence' }])), conclusion: 'approved', review };
const ledger = { formatVersion: 1, entries: [entry] };
const inspect = (questions: unknown, records: unknown = ledger, assetInput: unknown = assets) => inspectCandidate(questions, assetInput, common, exists, records, hash, imageFormat);

describe('candidate release inspection', () => {
  it('accepts a fully approved isolated fixture, not a real release', () => {
    expect(inspect([q]).ready).toBe(true);
  });
  it('checks real fixture signatures and file hashes in an isolated directory', () => {
    const dir = mkdtempSync(join(tmpdir(), 'candidate-'));
    try {
      writeFileSync(join(dir, 'fixture.png'), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
      writeFileSync(join(dir, 'fixture.mp3'), 'ID3fixture');
      const checks = publicChecks(dir);
      const actualEntry = makeEntry(q, assets, checks.fileHash);
      const fixtureLedger = { formatVersion: 1, entries: [{ ...entry, questionHash: actualEntry.questionHash, resources: actualEntry.resources }] };
      const checkFile = (src: string, kind: 'images' | 'audio' | 'animations') => isValidPublicAsset(src, kind, dir);
      expect(inspectCandidate([q], assets, common, checkFile, fixtureLedger, checks.fileHash, checks.imageFormat).ready).toBe(true);
      writeFileSync(join(dir, 'fixture.png'), '<svg></svg>');
      expect(inspectCandidate([q], assets, common, checkFile, fixtureLedger, checks.fileHash, checks.imageFormat).ready).toBe(false);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
  it('rejects an empty candidate and missing ledger', () => {
    expect(inspect([]).ready).toBe(false);
    expect(inspect([q], null).questions[0].blockers.join(' ')).toMatch(/台账/);
  });
  it('rejects stale question or asset snapshots and missing evidence', () => {
    expect(inspect([{ ...q, title: 'changed' }]).ready).toBe(false);
    expect(inspect([q], ledger, { ...assets, images: Object.fromEntries(Object.entries(assets.images).map(([k, v]) => [k, { ...v, version: 2 }])) }).ready).toBe(false);
    expect(inspect([q], { ...ledger, entries: [{ ...entry, checks: { ...entry.checks, image: { status: 'passed', evidence: ' ' } } }] }).ready).toBe(false);
  });
  it('rejects draft, mismatched review, audio text and invalid image format', () => {
    expect(inspect([{ ...q, status: 'draft' }]).ready).toBe(false);
    expect(inspect([q], { ...ledger, entries: [{ ...entry, review: { ...review, reviewer: 'other' } }] }).ready).toBe(false);
    expect(inspect([q], ledger, { ...assets, audio: { ...assets.audio, [q.prompt.audioKey]: { ...audio, text: 'changed' } } }).ready).toBe(false);
    expect(inspectCandidate([q], assets, common, exists, ledger, hash, () => false).ready).toBe(false);
  });
  it('reports the real draft blockers without modifying input', () => {
    const before = JSON.stringify(listen[0]);
    const result = inspectCandidate([listen[0]], manifest, common, () => false, null, () => null, () => false);
    expect(result.questions[0].blockers.join('\n')).toMatch(/draft/);
    expect(result.ready).toBe(false);
    expect(JSON.stringify(listen[0])).toBe(before);
  });
});
