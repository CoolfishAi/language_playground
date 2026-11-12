import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { makeDelivery, makeUnkeyedHintReview, toCsv } from '../../../scripts/tts/export-delivery';
import { collectTasks } from '../../../scripts/tts/core';
import { validateBank } from '../../../src/lib/content/schema';
import common from '../../../content/common-audio.json';
import listen from '../../../content/question-bank/listen.json';
import speak from '../../../content/question-bank/speak.json';
import story from '../../../content/question-bank/story.json';

describe('audio delivery inventory', () => {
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
