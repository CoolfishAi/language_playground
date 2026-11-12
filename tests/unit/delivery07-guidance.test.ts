import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { exerciseSchema } from '../../src/lib/content/schema';

const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const bank = ['listen', 'speak', 'story'].flatMap(name => read(`content/question-bank/${name}.json`));
const revisions = read('content/task-delivery/07-guidance/revisions.json');

describe('guidance delivery', () => {
  it('covers the original 66 questions once with an exact source version and allowed fields', () => {
    expect(revisions).toHaveLength(66);
    expect(new Set(revisions.map((r: {id: string}) => r.id)).size).toBe(66);
    for (const r of revisions) {
      expect(Object.keys(r).sort()).toEqual(['changes', 'id', 'sourceVersion']);
      expect(Object.keys(r.changes).every(k => ['hints', 'parentGuide', 'objective'].includes(k))).toBe(true);
      const original = bank.find((q: {id: string}) => q.id === r.id);
      expect(original).toBeDefined();
      expect(r.sourceVersion).toBe(original.version);
      expect(exerciseSchema.safeParse({ ...original, ...r.changes }).success).toBe(true);
      expect(r.changes.hints.map((h: {type: string}) => h.type)).toEqual(['text', 'text', 'example']);
      expect(r.changes.hints.every((h: {audioKey?: string}) => !h.audioKey)).toBe(true);
    }
  });
  it('preserves special review and assistance semantics', () => {
    const get = (id: string) => revisions.find((r: {id: string}) => r.id === id).changes.parentGuide;
    expect(get('L001').instruction).toContain('重听');
    expect(get('S007').instruction).toContain('原任务');
    expect(get('S020').observationPoints.join()).toContain('两次');
    expect(get('ST011').instruction).toContain('合理');
    expect(get('ST002').instruction).toContain('一次');
  });
});
