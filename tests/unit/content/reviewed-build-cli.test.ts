import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { makeEntry } from '../../../scripts/content-review/review';
import { exerciseSchema, manifestSchema } from '../../../src/lib/content/schema';
import listen from '../../../content/question-bank/listen.json';

const script = resolve('scripts/build-published-content.ts');
const common = { version: 1, encouragement: { key: 'common.encourage.v1', text: '太棒啦！' } };
const review = { reviewedAt: '2026-01-01T00:00:00Z', reviewer: 'test fixture only' };

function fixture(run: (root: string, writeLedger: () => void) => void): void {
  const parent = realpathSync(tmpdir());
  const root = realpathSync(mkdtempSync(join(parent, 'reviewed-build-')));
  try {
    for (const path of ['content/question-bank', 'content/reviews', 'public']) mkdirSync(join(root, path), { recursive: true });
    const writeJson = (path: string, value: unknown): void => { writeFileSync(join(root, path), JSON.stringify(value)); };
    const question = exerciseSchema.parse({ ...listen[0], status: 'published', review });
    if (question.type !== 'picture_select') throw new Error('Expected a picture selection fixture');
    // Recognizable signatures exercise the build gate; these are not production media.
    writeFileSync(join(root, 'public/image.png'), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    writeFileSync(join(root, 'public/audio.mp3'), 'ID3test fixture');
    const image = { src: '/image.png', alt: 'test fixture', width: 1, height: 1, version: 1, status: 'published' };
    const audio = { src: '/audio.mp3', text: question.prompt.text, locale: 'zh-CN', voiceId: 'fixture', provider: 'fixture', durationMs: 1, contentHash: 'fixture', version: 1, status: 'published' };
    const manifest = manifestSchema.parse({ version: 1, images: Object.fromEntries(question.options.map(o => [o.imageKey, image])), audio: { [question.prompt.audioKey]: audio, [common.encouragement.key]: { ...audio, text: common.encouragement.text } } });
    writeJson('content/question-bank/listen.json', [question]);
    writeJson('content/question-bank/speak.json', []);
    writeJson('content/question-bank/story.json', []);
    writeJson('content/manifest.json', manifest);
    writeJson('content/common-audio.json', common);
    const entry = makeEntry(question, manifest, src => createHash('sha256').update(readFileSync(join(root, 'public', src.slice(1)))).digest('hex'));
    const writeLedger = (): void => writeJson('content/reviews/ledger.json', { formatVersion: 1, entries: [{ ...entry, conclusion: 'approved', review, checks: Object.fromEntries(Object.keys(entry.checks).map(name => [name, { status: 'passed', evidence: 'isolated test fixture, not human approval' }])) }] });
    run(root, writeLedger);
  } finally {
    const checked = realpathSync(root);
    if (checked !== root || dirname(checked) !== parent || !basename(checked).startsWith('reviewed-build-')) throw new Error('Unsafe fixture cleanup');
    rmSync(checked, { recursive: true, force: true });
  }
}

const build = (root: string) => spawnSync(process.execPath, ['--experimental-strip-types', script], { cwd: root, encoding: 'utf8', timeout: 10000 });

describe('actual published build review gate', () => {
  it('blocks published content without its review ledger', () => fixture(root => {
    const result = build(root);
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('审核台账');
  }), 15000);

  it('builds an approved isolated fixture and rejects later file changes', () => fixture((root, writeLedger) => {
    writeLedger();
    const first = build(root);
    expect(first.error).toBeUndefined();
    expect(first.status, first.stderr).toBe(0);
    expect(JSON.parse(readFileSync(join(root, 'public/content/published.json'), 'utf8')).questions).toHaveLength(1);
    writeFileSync(join(root, 'public/audio.mp3'), 'ID3changed fixture');
    const changed = build(root);
    expect(changed.error).toBeUndefined();
    expect(changed.status).toBe(1);
    expect(changed.stderr).toContain('resources changed');
  }), 15000);

  it('keeps an empty development bundle valid without approvals', () => fixture(root => {
    writeFileSync(join(root, 'content/question-bank/listen.json'), JSON.stringify([{ ...listen[0], status: 'draft' }]));
    const result = build(root);
    expect(result.error).toBeUndefined();
    expect(result.status, result.stderr).toBe(0);
    expect(JSON.parse(readFileSync(join(root, 'public/content/published.json'), 'utf8')).questions).toEqual([]);
  }), 15000);
});
