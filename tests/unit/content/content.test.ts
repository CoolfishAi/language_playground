import { describe, expect, it } from 'vitest';
import { exerciseSchema, manifestSchema, validateBank } from '../../../src/lib/content/schema';
import { collectReferences, validateAssets } from '../../../src/lib/content/assets';
import { buildPublishedBundle } from '../../../src/lib/content/published-bundle';
import { ENCOURAGEMENT_AUDIO_KEY } from '../../../src/lib/content/common-audio';
import listen from '../../../content/question-bank/listen.json';
import speak from '../../../content/question-bank/speak.json';
import story from '../../../content/question-bank/story.json';

const empty = { version: 1, images: {}, audio: {}, animations: {} };
const draft = exerciseSchema.parse(listen[0]);
if (draft.type !== 'picture_select') throw new Error('Expected a picture-selection fixture');
const published = { ...draft, status: 'published', review: { reviewedAt: '2026-01-01T00:00:00Z', reviewer: 'editor' } };

describe('content contract', () => {
  it('validates the complete current bank and rejects duplicates', () => {
    const all = [...listen, ...speak, ...story];
    expect(validateBank(all)).toHaveLength(208);
    expect(() => validateBank([...all, draft])).toThrow();
    expect(manifestSchema.parse(empty)).toEqual(empty);
  });
  it('rejects invalid module, stars, option references and hint order', () => {
    for (const invalid of [
      { ...draft, moduleId: 'speak' }, { ...draft, rewardStars: 2 },
      { ...draft, acceptedOptionIds: ['missing'] },
      { ...draft, hints: [draft.hints[1], draft.hints[0]] },
    ]) expect(exerciseSchema.safeParse(invalid).success).toBe(false);
  });
  it('allows official content without review and disallows automated answers on open exercises', () => {
    expect(exerciseSchema.safeParse({ ...draft, status: 'published' }).success).toBe(true);
    expect(exerciseSchema.safeParse({ ...speak[0], correctAnswer: 'x' }).success).toBe(false);
  });
  it('supports real-action confirmation and recall as distinct exercise types', () => {
    const { options: _options, acceptedOptionIds: _accepted, ...base } = draft;
    void _options; void _accepted;
    const action = { ...base, type: 'instruction_parent_confirm', sceneImageKey: 'scene', steps: ['拿起球'] };
    expect(exerciseSchema.safeParse(action).success).toBe(true);
    expect(exerciseSchema.safeParse({ ...action, steps: [] }).success).toBe(false);
    const { orderRule: _rule, recallPrompt: _prompt, ...storyBase } = story[0];
    void _rule; void _prompt;
    expect(exerciseSchema.safeParse({ ...storyBase, type: 'story_recall', assessmentMode: 'parent_review' }).success).toBe(true);
  });
  it('tracks follow-up and adult dialogue audio, never child example answers', () => {
    const dialogue = exerciseSchema.parse(speak[18]);
    const refs = collectReferences(dialogue);
    expect(refs.some(r => r.key === 'speak.S019.followup1.v1' && r.kind === 'audio')).toBe(true);
    expect(refs.some(r => r.key === 'speak.S019.turn1.v1' && r.kind === 'audio')).toBe(true);
    expect(refs.some(r => r.key === 'speak.S019.turn3.v1' && r.kind === 'audio')).toBe(true);
  });
  it('checks complete permutations and allows multiple orderings or parent review', () => {
    const q = story[0];
    const ids = q.cards.map(c => c.id);
    expect(exerciseSchema.safeParse({ ...q, orderRule: { kind: 'accepted_sequences', sequences: [ids, [...ids].reverse()] } }).success).toBe(true);
    expect(exerciseSchema.safeParse({ ...q, orderRule: { kind: 'accepted_sequences', sequences: [[ids[0], ids[0]]] } }).success).toBe(false);
    expect(exerciseSchema.safeParse({ ...q, orderRule: { kind: 'parent_review', guidance: '家长判断' } }).success).toBe(true);
  });
  it('filters drafts and queries published content only after resource checks', () => {
    const common = { version: 1, encouragement: { key: ENCOURAGEMENT_AUDIO_KEY, text: '太棒啦' } };
    expect(buildPublishedBundle([draft], empty, () => false, common).questions).toEqual([]);
    expect(() => buildPublishedBundle([published], empty, () => false, common)).toThrow(/L001/);
    const images = Object.fromEntries(draft.options.map(o => [o.imageKey, { src: '/a.png', alt: '图', width: 1, height: 1, version: 1, status: 'published' }]));
    const audio = { [draft.prompt.audioKey]: { src: '/a.mp3', text: '提示', locale: 'zh-CN', voiceId: 'v', provider: 'p', durationMs: 1, contentHash: 'hash', version: 1, status: 'published' }, [ENCOURAGEMENT_AUDIO_KEY]: { src: '/a.mp3', text: '太棒啦', locale: 'zh-CN', voiceId: 'v', provider: 'p', durationMs: 1, contentHash: 'hash', version: 1, status: 'published' } };
    const loaded = buildPublishedBundle([published], { ...empty, images, audio }, () => true, common);
    expect(loaded.questions).toHaveLength(1);
    expect(loaded.questions[0].id).toBe(draft.id);
    expect(() => buildPublishedBundle([published], { ...empty, images, audio }, () => false, common)).toThrow(/missing or invalid file/);
  });
  it('reports missing published keys and missing files with context', () => {
    const errors = validateAssets(validateBank([published]), manifestSchema.parse(empty), () => false);
    expect(errors.some(e => e.includes('L001') && e.includes(draft.prompt.audioKey) && e.includes('audio'))).toBe(true);
    expect(validateAssets(validateBank([draft]), manifestSchema.parse(empty), () => false)).toEqual([]);
  });
});
