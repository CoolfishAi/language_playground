import { describe, expect, it } from 'vitest';
import {
  CLASSROOM_CONFIG, CLASSROOM_GAME_ID, CLASSROOM_LEVELS, CLASSROOM_SIMILARITY_DIGITS,
  CLASSROOM_STORAGE_KEY, CLASSROOM_TELEMETRY_VERSION, SIMILARITIES,
  accuracyClassroom, adaptClassroomLevel, createClassroomBoard, createFloatingDistractors,
  makeClassroomEvent, parseClassroomConfig, scoreClassroom, tallyClassroom,
  type ClassroomLevel,
} from '@/features/play/noisy-classroom-logic';

const fixedRandom = (values: number[]): (() => number) => {
  let index = 0;
  return () => values[index++ % values.length];
};

describe('嘈杂教室参数与题板', () => {
  it('默认配置三档干扰为 2/6/12，噪声默认关闭', () => {
    expect(parseClassroomConfig('')).toEqual(CLASSROOM_CONFIG);
    expect(CLASSROOM_LEVELS.map(level => level.distractors)).toEqual([2, 6, 12]);
    expect(CLASSROOM_LEVELS.map(level => level.similarity)).toEqual(['low', 'medium', 'high']);
    expect(CLASSROOM_CONFIG.noise).toBe(false);
    expect(CLASSROOM_GAME_ID).toBe('B4');
    expect(CLASSROOM_TELEMETRY_VERSION).toBe(1);
    expect(CLASSROOM_STORAGE_KEY).toBe('tt_b4');
  });

  it('URL 覆盖尺寸、比例、限时、档位与干扰强度并钳制', () => {
    const parsed = parseClassroomConfig('?level=2&size=6&ratio=0.4&limit=0&distractors=4&similarity=low&noise=1');
    expect(parsed.startLevel).toBe(2);
    expect(parsed.size).toBe(6);
    expect(parsed.targetRatio).toBe(0.4);
    expect(parsed.timeLimitSec).toBe(0);
    expect(parsed.levels).toHaveLength(3);
    expect(parsed.levels.every(level => level.distractors === 4 && level.similarity === 'low')).toBe(true);
    // Sound is never enabled by a URL: it needs a person and a second confirmation.
    expect(parsed.noise).toBe(false);
    expect(parseClassroomConfig('?level=99&size=1&ratio=9&limit=999&distractors=-3&similarity=bad')).toMatchObject({
      startLevel: 2, size: 6, targetRatio: 0.6, timeLimitSec: 300,
    });
    expect(parseClassroomConfig('?distractors=-3').levels[0].distractors).toBe(0);
  });

  it('题板目标数量随比例变化，干扰数字取自当前相似档', () => {
    const small = createClassroomBoard(CLASSROOM_CONFIG, 0, fixedRandom([0.2, 0.5, 0.8]));
    expect(small).toHaveLength(64);
    expect(small.filter(cell => cell.isTarget)).toHaveLength(16);
    expect(small.filter(cell => cell.isTarget).every(cell => cell.value === 8)).toBe(true);
    expect(small.filter(cell => !cell.isTarget).every(cell => cell.value !== 8)).toBe(true);
    for (const level of CLASSROOM_LEVELS) {
      const config = { ...CLASSROOM_CONFIG, size: 6, targetRatio: 0.5 };
      const board = createClassroomBoard(config, CLASSROOM_LEVELS.indexOf(level), fixedRandom([0.1, 0.4, 0.7, 0.9]));
      expect(board).toHaveLength(36);
      expect(board.filter(cell => cell.isTarget)).toHaveLength(18);
      expect(board.filter(cell => !cell.isTarget).every(cell =>
        CLASSROOM_SIMILARITY_DIGITS[level.similarity].includes(cell.value))).toBe(true);
    }
  });

  it('漂浮干扰物数量准确、数字合法且随机可复现', () => {
    for (const level of CLASSROOM_LEVELS) {
      const a = createFloatingDistractors(level, fixedRandom([0.1, 0.4, 0.7, 0.9, 0.2]));
      const b = createFloatingDistractors(level, fixedRandom([0.1, 0.4, 0.7, 0.9, 0.2]));
      expect(a).toHaveLength(level.distractors);
      expect(a).toEqual(b);
      expect(new Set(a.map(item => item.id)).size).toBe(a.length);
      expect(a.every(item => CLASSROOM_SIMILARITY_DIGITS[level.similarity].includes(item.digit))).toBe(true);
      expect(a.every(item => item.x >= 4 && item.x <= 92 && item.y >= 6 && item.y <= 90)).toBe(true);
      expect(a.every(item => item.durationMs >= 4200 && item.delayMs <= 0)).toBe(true);
    }
    const capped = createFloatingDistractors({ distractors: 99, similarity: 'high' }, () => 0.5);
    expect(capped).toHaveLength(20);
  });

  it('相似度池互不混淆，高相似度覆盖 A4 的形近数字', () => {
    expect(SIMILARITIES).toEqual(['low', 'medium', 'high']);
    expect(CLASSROOM_SIMILARITY_DIGITS.low).not.toContain(8);
    expect(CLASSROOM_SIMILARITY_DIGITS.high).toEqual([6, 9, 0, 3]);
  });
});

describe('嘈杂教室判分与埋点', () => {
  it('漏划和误划都算错误，正确率只统计题板格子', () => {
    const board = [
      { id: 'a', value: 8, isTarget: true },
      { id: 'b', value: 6, isTarget: false },
      { id: 'c', value: 8, isTarget: true },
      { id: 'd', value: 9, isTarget: false },
    ];
    const tally = tallyClassroom(board, ['a', 'd']);
    expect(tally).toEqual({ correct: 1, omissions: 1, falseAlarms: 1 });
    expect(scoreClassroom(tally)).toBe(2);
    expect(accuracyClassroom(tally)).toBeCloseTo(1 / 3, 5);
    expect(accuracyClassroom({ correct: 0, omissions: 0, falseAlarms: 0 })).toBe(0);
  });

  it('自适应沿用最近三局 >90% 升档、<60% 降档', () => {
    expect(adaptClassroomLevel([], 0, 3)).toBe(0);
    expect(adaptClassroomLevel([1, 1, 1], 0, 3)).toBe(1);
    expect(adaptClassroomLevel([0, 0, 0], 2, 3)).toBe(1);
    expect(adaptClassroomLevel([0.7, 0.7, 0.7], 1, 3)).toBe(1);
    expect(adaptClassroomLevel([1, 1, 1], 2, 3)).toBe(2);
  });

  it('埋点事件带档位、干扰强度、噪声状态与两类错误数', () => {
    const config = parseClassroomConfig('?distractors=6&similarity=high');
    const tally = { correct: 4, omissions: 1, falseAlarms: 2 };
    const event = makeClassroomEvent({
      type: 'end', config, levelIndex: 1, elapsedMs: 1200, tally, noise: true,
    });
    expect(event).toMatchObject({
      type: 'end', accuracy: 4 / 7, elapsedMs: 1200,
      misses: 3, size: 8, level: 2, distractors: 6, similarity: 'high',
      omissions: 1, falseAlarms: 2, noise: true,
    });
    expect(event.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('干扰强度 URL 覆盖对所有档位生效，避免自适应后失真', () => {
    const config = parseClassroomConfig('?level=2&distractors=2&similarity=low');
    expect(config.levels.every((level: ClassroomLevel) => level.distractors === 2 && level.similarity === 'low')).toBe(true);
  });
});
