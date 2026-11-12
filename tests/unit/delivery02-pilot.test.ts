import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { exerciseSchema } from '../../src/lib/content/schema';
import listen from '../../content/question-bank/listen.json';
import speak from '../../content/question-bank/speak.json';
import story from '../../content/question-bank/story.json';

const read = (id: string) => JSON.parse(readFileSync(`content/task-delivery/02-pilot/${id}.json`, 'utf8'));
describe('pilot course candidates', () => {
  it.each(['L001', 'S001', 'ST001'])('%s is a valid draft', id => {
    const q = exerciseSchema.parse(read(id));
    expect(q.id).toBe(id);
    expect(q.status).toBe('draft');
    expect([...listen, ...speak, ...story].find(item => item.id === id)).toEqual(q);
  });
  it('keeps prompts and answers while separating clues from demonstrations', () => {
    const l = read('L001'); const s = read('S001'); const st = read('ST001');
    expect(l.acceptedOptionIds).toEqual(['option1']);
    expect(l.hints.map((h: { type: string }) => h.type)).toEqual(['text', 'text', 'example']);
    expect(s.hints[1].text).not.toContain('睡觉');
    expect(s.assessmentMode).toBe('parent_review');
    expect(st.hints[2].text).toContain(st.modelStory);
    expect(st.orderRule.sequences).toEqual([['card1', 'card2', 'card3', 'card4']]);
    expect(st.assessmentMode).toBe('auto_order_parent_recall');
  });
});
