import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { makeDelivery, makeFirstBatch, makeUnkeyedHintReview, toCsv } from '../../../scripts/tts/export-delivery';
import { collectTasks } from '../../../scripts/tts/core';
import { validateBank } from '../../../src/lib/content/schema';
import common from '../../../content/common-audio.json';
import listen from '../../../content/question-bank/listen.json';
import speak from '../../../content/question-bank/speak.json';
import story from '../../../content/question-bank/story.json';

describe('audio delivery inventory', () => {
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
  it('keeps the committed hint review aligned with the current question bank', () => {
    const exercises = validateBank([...listen, ...speak, ...story]);
    const tasks = collectTasks(exercises.map(q => ({...q, status:'draft' as const})), [common.encouragement]);
    const review = JSON.parse(readFileSync('content/task-delivery/03-audio/unkeyed-hints-review.json', 'utf8'));
    expect(review.items).toEqual(makeUnkeyedHintReview(exercises, tasks));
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
