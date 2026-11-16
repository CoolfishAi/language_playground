import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { makeDelivery, makeFirstBatch, makeUnkeyedHintReview, hintReviewCsv, hintReviewMarkdown, toCsv } from '../../../scripts/tts/export-delivery';
import { collectTasks } from '../../../scripts/tts/core';
import { validateBank } from '../../../src/lib/content/schema';
import common from '../../../content/common-audio.json';
import listen from '../../../content/question-bank/listen.json';
import speak from '../../../content/question-bank/speak.json';
import story from '../../../content/question-bank/story.json';

describe('audio delivery inventory', () => {
  it('separates child text cues from parent examples while preserving all original wording and help semantics', () => {
    const exercises = validateBank([...listen, ...speak, ...story]);
    const before = JSON.stringify(exercises);
    const rows = makeUnkeyedHintReview(exercises, collectTasks(exercises, [common.encouragement]));
    expect(rows).toHaveLength(354);
    expect(rows.filter(row => row.category === 'child-text-cue')).toHaveLength(236);
    expect(rows.filter(row => row.category === 'parent-example')).toHaveLength(118);
    expect(rows.filter(row => row.category === 'parent-example').every(row => row.audioRecommendation === 'keep-parent-guidance')).toBe(true);
    const recall = rows.find(row => row.exerciseId === 'STR001' && row.level === 3)!;
    expect(recall.matchingAudioKeys).toEqual(['story.ST012.model.v1']);
    expect(recall.category).toBe('parent-example');
    expect(rows.every(row => row.decision === 'pending' && !('audioKey' in row))).toBe(true);
    expect(JSON.stringify(exercises)).toBe(before);
    expect(hintReviewCsv(rows)).toContain('家长可以示范');
    expect(hintReviewMarkdown(rows)).toContain('236');
    expect(hintReviewMarkdown(rows)).toContain('118');
    const changed = [{ ...exercises[0], hints: [{ ...exercises[0].hints[0], type: 'audio' as const }] }];
    expect(makeUnkeyedHintReview(changed, [])[0].category).toBe('resource-review');
  });
  it('includes every pilot audio reference alongside the six audition samples exactly once', () => {
    const exercises = validateBank([...listen, ...speak, ...story]);
    const tasks = collectTasks(exercises.map(q => ({ ...q, status: 'draft' as const })), [common.encouragement]);
    const batch = makeFirstBatch(exercises, tasks);
    expect(batch.exercises.map(q => q.id)).toEqual(['L001', 'S001', 'ST001']);
    expect(batch.items.map(item => item.audioKey)).toEqual(expect.arrayContaining([
      'listen.L001.prompt.v1', 'listen.L019.prompt.v1', 'speak.S001.prompt.v1',
      'speak.S001.followup1.v1', 'speak.S001.followup2.v1', 'speak.S020.turn3.v1',
      'story.ST001.prompt.v1', 'story.ST001.model.v1', 'story.ST002.model.v1', 'common.encourage.v1',
    ]));
    expect(new Set(batch.items.map(item => item.audioKey)).size).toBe(batch.items.length);
    const model = exercises.find(q => q.id === 'ST001');
    if (!model || !('modelStory' in model)) throw new Error('Expected story model');
    expect(batch.items.find(item => item.audioKey === model.modelAudioKey)?.text).toBe(model.modelStory);
    expect(batch.exercises.find(q => q.id === 'ST001')?.version).toBe(model.version);
    expect(() => makeFirstBatch(exercises, tasks.filter(task => task.key !== model.modelAudioKey))).toThrow(/Missing first batch audio/);
    expect(() => makeFirstBatch(exercises.filter(q => q.id !== 'ST001'), tasks)).toThrow(/ST001/);
  });
  it('lists every unkeyed hint for a voice decision without inventing keys or files', () => {
    const exercises = validateBank([...listen, ...speak, ...story]);
    const tasks = [{key:'story.example.v1', text:exercises[0].hints[0].text}];
    const rows = makeUnkeyedHintReview(exercises, tasks);
    const expected = exercises.flatMap(q => q.hints.filter(h => !h.audioKey).map(h => `${q.id}:${h.level}`));
    expect(rows.map(row => `${row.exerciseId}:${row.level}`)).toEqual(expected);
    expect(rows[0].matchingAudioKeys).toEqual(['story.example.v1']);
    expect(rows.every(row => row.decision === 'pending' && !('audioKey' in row) && !('targetFile' in row))).toBe(true);
    for (const row of rows) {
      const q = exercises.find(item => item.id === row.exerciseId)!;
      expect(row.exerciseVersion).toBe(q.version);
      expect(row.text).toBe(q.hints.find(h => h.level === row.level)!.text);
    }
  });
  it('preserves the historical 73-question hint snapshot against its source questions', () => {
    const historicalIds = new Set(JSON.parse(readFileSync('content/task-delivery/03-audio/unkeyed-hints-review.json', 'utf8')).items.map((item: { exerciseId: string }) => item.exerciseId));
    const exercises = validateBank([...listen, ...speak, ...story]).filter(q => historicalIds.has(q.id));
    expect(exercises).toHaveLength(73);
    const tasks = collectTasks(exercises.map(q => ({...q, status:'draft' as const})), [common.encouragement]);
    const review = JSON.parse(readFileSync('content/task-delivery/03-audio/unkeyed-hints-review.json', 'utf8'));
    expect(review.items).toEqual(makeUnkeyedHintReview(exercises, tasks));
    expect(readFileSync('content/task-delivery/03-audio/unkeyed-hints-review.csv', 'utf8').replace(/\r\n/g, '\n')).toBe(hintReviewCsv(review.items).replace(/\r\n/g, '\n'));
    expect(readFileSync('content/task-delivery/03-audio/UNKEYED_HINTS.md', 'utf8').replace(/\r\n/g, '\n')).toBe(hintReviewMarkdown(review.items).replace(/\r\n/g, '\n'));
  });
  it('preserves text and version and escapes spreadsheet fields', () => {
    const rows = makeDelivery([{ key: 'listen.L001.prompt.v1', text: '你好,"小猫"\n请来。' }]);
    expect(rows[0]).toMatchObject({ audioKey: 'listen.L001.prompt.v1', text: '你好,"小猫"\n请来。', version: 1, targetFile: 'listen/listen.L001.prompt.v1.mp3', status: 'pending' });
    expect(toCsv(rows)).toContain('"你好,""小猫""\n请来。"');
  });
  it('rejects invalid or duplicate keys', () => {
    expect(() => makeDelivery([{ key: '../bad', text: 'x' }])).toThrow();
    expect(() => makeDelivery([{ key: 'common.x.v1', text: 'a' }, { key: 'common.x.v1', text: 'b' }])).toThrow();
  });
});
