import { describe, expect, it } from 'vitest';
import { exerciseSchema, validateBank } from '../../src/lib/content/schema';
import listen from '../../content/question-bank/listen.json';
import speak from '../../content/question-bank/speak.json';
import story from '../../content/question-bank/story.json';
import candidates from '../../content/task-delivery/06-exercise-types/exercises.json';

describe('task 06 exercise candidates', () => {
  it('validates unique draft variants alongside the real bank', () => {
    const all = validateBank([...listen, ...speak, ...story]);
    expect(all.filter(q => q.id === 'LA001' || q.id === 'STR001')).toHaveLength(2);
    expect(candidates.every(q => exerciseSchema.safeParse(q).success && q.status === 'draft')).toBe(true);
    for (const candidate of candidates) expect(all.find(q => q.id === candidate.id)).toEqual(exerciseSchema.parse(candidate));
  });
  it('models real action and standalone recall without automatic answers or sorting', () => {
    const action = exerciseSchema.parse(candidates[0]);
    const recall = exerciseSchema.parse(candidates[1]);
    expect(action).toMatchObject({ id: 'LA001', variantOf: 'L015', type: 'instruction_parent_confirm' });
    expect(recall).toMatchObject({ id: 'STR001', variantOf: 'ST012', type: 'story_recall', assessmentMode: 'parent_review' });
    expect(action).not.toHaveProperty('acceptedOptionIds');
    expect(recall).not.toHaveProperty('orderRule');
    expect(recall).not.toHaveProperty('recallPrompt');
  });
});
