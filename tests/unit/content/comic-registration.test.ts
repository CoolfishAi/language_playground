// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { planComicRegistration } from '../../../scripts/illustrations/register-comics';
import { buildDemoBundle } from '../../../src/lib/content/demo-bundle';
import { manifestSchema, validateBank } from '../../../src/lib/content/schema';
import { makeEntry, validateEntry } from '../../../scripts/content-review/review';
import catalog from '../../../content/demo/illustrations.json';
import rawManifest from '../../../content/manifest.json';
import listen from '../../../content/question-bank/listen.json';
import speak from '../../../content/question-bank/speak.json';
import story from '../../../content/question-bank/story.json';

const questions = validateBank([...listen, ...speak, ...story]).filter(q => ['L001', 'S001', 'ST001'].includes(q.id));
// A stable legacy fixture also exercises migration after the real manifest is registered.
const legacy = manifestSchema.parse(rawManifest);
for (const image of catalog.images) {
  if (!image.sourceSvg) continue;
  const { artwork: _artwork, ...original } = legacy.images[image.key]; void _artwork;
  legacy.images[image.key] = { ...original, src: image.sourceSvg, width: 480, height: 360, version: 1 };
}
const fileHash = (src: string) => createHash('sha256').update(readFileSync(`public${src}`)).digest('hex');
const ledger = { formatVersion: 1, entries: questions.map(q => makeEntry(q, legacy, fileHash)) };
const verified: string[] = [];
const verify = (src: string, sha256: string) => {
  expect(fileHash(src)).toBe(sha256);
  verified.push(src);
};

describe('draft comic registration', () => {
  it('registers eight pilot keys with provenance, preserves questions and pending checks, and supports demo rebuilding', () => {
    const before = JSON.stringify({ legacy, ledger, questions });
    const plan = planComicRegistration(questions, legacy, catalog, ledger, fileHash, verify);
    expect(plan.changedKeys).toHaveLength(8);
    for (const key of plan.changedKeys) {
      expect(plan.manifest.images[key]).toMatchObject({ status: 'draft', version: 2, artwork: { generator: 'built-in-image_gen', model: null } });
      expect(plan.manifest.images[key].artwork?.sourceSvg).toBe(legacy.images[key].src);
    }
    expect(plan.manifest.audio).toEqual(legacy.audio);
    expect(plan.ledger.entries.every(e => e.conclusion === 'pending' && e.review === null && Object.values(e.checks).every(c => c.status === 'pending'))).toBe(true);
    for (const q of questions) expect(validateEntry(q, plan.manifest, plan.ledger.entries.find(e => e.id === q.id)!, fileHash)).toEqual([]);
    expect(buildDemoBundle(questions, plan.manifest, catalog, () => true).questions).toEqual(questions);
    expect(planComicRegistration(questions, plan.manifest, catalog, plan.ledger, fileHash, verify).changedKeys).toEqual([]);
    expect(JSON.stringify({ legacy, ledger, questions })).toBe(before);
  });
  it('rejects missing, corrupt or conflicting sources and protects human work before mutation', () => {
    expect(() => planComicRegistration(questions, legacy, { ...catalog, images: [] }, ledger, fileHash, verify)).toThrow();
    expect(() => planComicRegistration(questions, legacy, catalog, ledger, () => null, verify)).toThrow();
    expect(() => planComicRegistration(questions, legacy, catalog, ledger, fileHash, () => { throw new Error('decode failed'); })).toThrow('decode failed');
    const wrong = structuredClone(legacy); wrong.images[catalog.images[0].key].src = '/assets/images/wrong.svg';
    expect(() => planComicRegistration(questions, wrong, catalog, ledger, fileHash, verify)).toThrow();
    const reviewed = structuredClone(ledger); reviewed.entries[0].checks.image = { status: 'passed', evidence: 'human review' };
    expect(() => planComicRegistration(questions, legacy, catalog, reviewed, fileHash, verify)).toThrow(/human/i);
    const published = structuredClone(legacy); published.images[catalog.images[0].key].status = 'published';
    expect(() => planComicRegistration(questions, published, catalog, ledger, fileHash, verify)).toThrow();
  });
  it('rejects registered images with mismatched provenance, dimensions or source', () => {
    const plan = planComicRegistration(questions, legacy, catalog, ledger, fileHash, verify);
    const key = plan.changedKeys[0];
    for (const change of [
      { width: 1 }, { src: '/assets/demo/other.png' }, { artwork: undefined },
      { artwork: { ...plan.manifest.images[key].artwork!, sha256: '0'.repeat(64) } },
      { artwork: { ...plan.manifest.images[key].artwork!, sourceSvg: '/assets/images/wrong.svg' } },
    ]) {
      const wrong = structuredClone(plan.manifest); Object.assign(wrong.images[key], change);
      expect(() => buildDemoBundle(questions, wrong, catalog, () => true)).toThrow();
    }
  });
});
