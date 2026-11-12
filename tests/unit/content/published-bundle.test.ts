import { describe, expect, it } from 'vitest';
import { buildPublishedBundle, parsePublishedBundle } from '../../../src/lib/content/published-bundle';
import listen from '../../../content/question-bank/listen.json';

const empty = { version: 1, images: {}, audio: {}, animations: {} };
const draft = listen[0];
const review = { ...draft, id: 'review', status: 'review' };
const published = { ...draft, status: 'published', review: { reviewedAt: '2026-01-01T00:00:00Z', reviewer: 'editor' } };
const image = { src: '/sample.png', alt: '图片', width: 1, height: 1, version: 1, status: 'published' };
const audio = { src: '/sample.mp3', text: '声音', locale: 'zh-CN', voiceId: 'v', provider: 'p', durationMs: 1, contentHash: 'x', version: 1, status: 'published' };
const images = Object.fromEntries(draft.options.map(o => ['imageKey' in o ? o.imageKey : o.frames[0].imageKey, image]));
const manifest = { ...empty, images: { ...images, unused: { ...image, status: 'draft' } }, audio: { [draft.prompt.audioKey]: audio, unused: { ...audio, status: 'draft' } } };

describe('published bundle', () => {
  it('exports an empty published pool even if drafts and unused resources exist', () => {
    expect(buildPublishedBundle([draft, review], manifest, () => false)).toEqual({ version: 1, questions: [], manifest: empty });
  });
  it('filters draft and review, retaining only referenced published resources and deduplicating shared references', () => {
    const other = { ...published, id: 'other' };
    const result = buildPublishedBundle([draft, review, { ...published, id: 'pub' }, other], manifest, () => true);
    expect(result.questions.map(q => q.id)).toEqual(['pub', 'other']);
    expect(result.manifest.images).toEqual(images);
    expect(Object.keys(result.manifest.audio)).toEqual([draft.prompt.audioKey]);
    expect(parsePublishedBundle(result)).toEqual(result);
  });
  it('fails with question, key and resource category when entry is missing or file invalid', () => {
    expect(() => buildPublishedBundle([published], empty, () => true)).toThrow(/L001: audio listen.L001.prompt.v1: missing manifest entry/);
    expect(() => buildPublishedBundle([published], manifest, () => false)).toThrow(/L001: audio listen.L001.prompt.v1: missing or invalid file/);
  });
  it('rejects invalid drafts and malformed or unpublished browser payloads', () => {
    expect(() => buildPublishedBundle([{ ...draft, rewardStars: 2 }], empty, () => true)).toThrow();
    expect(() => parsePublishedBundle({ version: 1, questions: [draft], manifest: empty })).toThrow();
    expect(() => parsePublishedBundle({ version: 1, questions: [published], manifest: empty })).toThrow();
  });
});
