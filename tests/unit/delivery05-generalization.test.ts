import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { collectReferences } from '../../src/lib/content/assets';
import { validateBank } from '../../src/lib/content/schema';
import listen from '../../content/task-delivery/05-generalization/listen.json';
import speak from '../../content/task-delivery/05-generalization/speak.json';
import story from '../../content/task-delivery/05-generalization/story.json';
import originals from '../../content/question-bank/listen.json';
import originalsSpeak from '../../content/question-bank/speak.json';
import originalsStory from '../../content/question-bank/story.json';
import manifest from '../../content/manifest.json';

describe('generalization delivery 05', () => {
  const bank = validateBank([...listen, ...speak, ...story]);
  it('keeps the original skill, difficulty and exercise type with unique draft IDs', () => {
    const bases = [...originals, ...originalsSpeak, ...originalsStory];
    expect(bank.map(q => q.id)).toEqual(['LG001', 'SG001', 'STG001']);
    for (const q of bank) {
      const base = bases.find(b => b.id === q.variantOf);
      expect(base).toBeDefined();
      expect([q.skillId, q.difficulty, q.type, q.moduleId]).toEqual([base?.skillId, base?.difficulty, base?.type, base?.moduleId]);
      expect(q.mode).toBe('generalization');
      expect(q.status).toBe('draft');
      expect(bases.some(b => b.id === q.id)).toBe(false);
    }
  });
  it('keeps open expression parent reviewed and story as one ordering plus recall', () => {
    const s = bank[1]; const st = bank[2];
    expect(s.type === 'picture_description' && s.assessmentMode).toBe('parent_review');
    expect(st.type === 'picture_order' && st.assessmentMode).toBe('auto_order_parent_recall');
    expect(st.type === 'picture_order' && st.orderRule.kind).toBe('accepted_sequences');
  });
  it('provides the full story when the third hint records a modeled response', () => {
    const exercise = bank.find(q => q.id === 'STG001');
    expect(exercise?.type).toBe('picture_order');
    if (!exercise || exercise.type !== 'picture_order') throw new Error('STG001 must be a picture-order story');
    expect(exercise.version).toBe(2);
    expect(exercise.hints.find(h => h.level === 3)?.text).toContain(exercise.modelStory);
  });
  it('distinguishes real resources from explicitly pending keys', () => {
    const pending = new Set(['listen.LG001.option1.v1','listen.LG001.option2.v1','listen.LG001.option3.v1','story.STG001.card1.v1','story.STG001.card2.v1','story.STG001.card3.v1','story.STG001.card4.v1','listen.LG001.prompt.v1','speak.SG001.prompt.v1','speak.SG001.followup1.v1','story.STG001.prompt.v1','story.STG001.model.v1']);
    const actualPending = new Set<string>();
    for (const q of bank) for (const ref of collectReferences(q)) {
      const entries: Record<string, { src: string }> = manifest[ref.kind] ?? {};
      const entry = entries[ref.key];
      if (!entry) actualPending.add(ref.key);
      else expect(existsSync(join(process.cwd(), 'public', entry.src.replace(/^\//, '')))).toBe(true);
    }
    expect(actualPending).toEqual(pending);
  });
});
