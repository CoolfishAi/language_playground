import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { isValidPublicAsset } from '../../../src/lib/content/file-validation';
import { commonAudioSchema } from '../../../src/lib/content/common-audio';
import { buildPublishedBundle, parsePublishedBundle } from '../../../src/lib/content/published-bundle';
import { exerciseSchema } from '../../../src/lib/content/schema';
import listen from '../../../content/question-bank/listen.json';

const common = { version: 1, encouragement: { key: 'common.encourage.v1', text: '太棒啦！' } };
const empty = { version: 1, images: {}, audio: {}, animations: {} };
const draft = exerciseSchema.parse(listen[0]);
if (draft.type !== 'picture_select') throw new Error('Expected a picture-selection fixture');
const review = { ...draft, id: 'review', status: 'review' };
const published = { ...draft, status: 'published', review: { reviewedAt: '2026-01-01T00:00:00Z', reviewer: 'editor' } };
const image = { src: '/sample.png', alt: '图片', width: 1, height: 1, version: 1, status: 'published' };
const audio = { src: '/sample.mp3', text: '声音', locale: 'zh-CN', voiceId: 'v', provider: 'p', durationMs: 1, contentHash: 'x', version: 1, status: 'published' };
const encouragement = { ...audio, src: '/common.mp3', text: '太棒啦！' };
const images = Object.fromEntries(draft.options.map(o => [o.imageKey, image]));
const manifest = { ...empty, images: { ...images, unused: { ...image, status: 'draft' } }, audio: { [draft.prompt.audioKey]: audio, 'common.encourage.v1': encouragement, unused: { ...audio, status: 'draft' } } };
const build = (questions: unknown, assets: unknown, exists: (src: string) => boolean) => buildPublishedBundle(questions, assets, exists, common);

describe('published bundle', () => {
  it('validates a strict public audio catalog', () => {
    expect(commonAudioSchema.parse(common)).toEqual(common);
    expect(commonAudioSchema.safeParse({ ...common, extra: 1 }).success).toBe(false);
    expect(commonAudioSchema.safeParse({ ...common, encouragement: { ...common.encouragement, key: 'other' } }).success).toBe(false);
  });
  it('exports an empty published pool without requiring common audio', () => {
    expect(build([draft, review], manifest, () => false)).toEqual({ version: 1, questions: [], manifest: empty });
  });
  it('filters draft resources and includes reviewed common audio for published questions', () => {
    const result = build([draft, review, { ...published, id: 'pub' }, { ...published, id: 'other' }], manifest, () => true);
    expect(result.questions.map(q => q.id)).toEqual(['pub', 'other']);
    expect(result.manifest.images).toEqual(images);
    expect(Object.keys(result.manifest.audio)).toEqual([draft.prompt.audioKey, 'common.encourage.v1']);
    expect(parsePublishedBundle(result)).toEqual(result);
  });
  it('blocks missing, draft, missing file or mismatched common audio', () => {
    for (const entry of [undefined, { ...encouragement, status: 'draft' }, { ...encouragement, text: '不同' }]) {
      const input = { ...manifest, audio: { [draft.prompt.audioKey]: audio, ...(entry ? { 'common.encourage.v1': entry } : {}) } };
      expect(() => build([published], input, () => true)).toThrow(/common.encourage.v1/);
    }
    expect(() => build([published], manifest, src => src !== '/common.mp3')).toThrow(/common.encourage.v1/);
    expect(() => parsePublishedBundle({ version: 1, questions: [published], manifest: { ...manifest, audio: { [draft.prompt.audioKey]: audio } } })).toThrow(/common.encourage.v1/);
  });
  it('checks the common asset against the real public directory', () => {
    const tempRoot = realpathSync(tmpdir());
    const dir = realpathSync(mkdtempSync(join(tempRoot, 'common-audio-test-')));
    if (dirname(dir) !== resolve(tempRoot) || !basename(dir).startsWith('common-audio-test-')) throw new Error('Unsafe fixture path');
    try {
      const exists = (src: string): boolean => src === '/common.mp3' ? isValidPublicAsset(src, 'audio', dir) : true;
      expect(() => build([published], manifest, exists)).toThrow(/common.encourage.v1/);
      execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=0.2', '-c:a', 'libmp3lame', '-y', join(dir, 'common.mp3')]);
      expect(build([published], manifest, exists).manifest.audio['common.encourage.v1']).toEqual(encouragement);
    } finally {
      const checked = realpathSync(dir);
      if (checked !== dir || dirname(checked) !== resolve(tempRoot) || !basename(checked).startsWith('common-audio-test-')) throw new Error('Unsafe fixture cleanup');
      rmSync(checked, { recursive: true, force: true });
    }
  }, 20000);
  it('rejects invalid drafts and missing question assets', () => {
    expect(() => build([{ ...draft, rewardStars: 2 }], empty, () => true)).toThrow();
    expect(() => build([published], empty, () => true)).toThrow(/L001/);
    expect(() => parsePublishedBundle({ version: 1, questions: [draft], manifest: empty })).toThrow();
  });
});
