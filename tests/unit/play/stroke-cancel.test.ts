import { describe, expect, it } from 'vitest';
import {
  accuracyStroke, adaptStrokeLevel, createStrokeBoard, parseStrokeCancelConfig,
  scoreStroke, STROKE_CANCEL_CONFIG, tallyStroke,
} from '@/features/play/stroke-cancel-logic';

const fixedRandom = (values: number[]): (() => number) => {
  let index = 0;
  return () => values[index++ % values.length];
};

describe('数字划消题板', () => {
  it('题板含目标与形似干扰，数量符合目标占比', () => {
    const board = createStrokeBoard(8, 8, [6, 9, 0, 3], 0.25, fixedRandom([0.1, 0.5, 0.9]));
    expect(board).toHaveLength(64);
    expect(board.filter(cell => cell.isTarget)).toHaveLength(16);
    expect(board.every(cell => cell.isTarget ? cell.value === 8 : [6, 9, 0, 3].includes(cell.value))).toBe(true);
    expect(new Set(board.map(cell => cell.id)).size).toBe(64);
  });

  it('非法尺寸直接报错', () => {
    expect(() => createStrokeBoard(1, 8, [6], 0.25)).toThrow();
  });
});

describe('数字划消判分', () => {
  const board = createStrokeBoard(4, 8, [6, 9, 0, 3], 0.25, fixedRandom([0.1, 0.5, 0.9]));

  it('漏划与误划分别统计，成绩为两者之和', () => {
    const targets = board.filter(cell => cell.isTarget);
    const distractors = board.filter(cell => !cell.isTarget);
    const marked = [targets[0].id, distractors[0].id];
    const tally = tallyStroke(board, marked);
    expect(tally.correct).toBe(1);
    expect(tally.omissions).toBe(targets.length - 1);
    expect(tally.falseAlarms).toBe(1);
    expect(scoreStroke(tally)).toBe(tally.omissions + tally.falseAlarms);
  });

  it('全对时无错误且正确率为 1', () => {
    const marked = board.filter(cell => cell.isTarget).map(cell => cell.id);
    const tally = tallyStroke(board, marked);
    expect(tally.omissions).toBe(0);
    expect(tally.falseAlarms).toBe(0);
    expect(accuracyStroke(tally)).toBe(1);
  });
});

describe('数字划消参数与自适应', () => {
  it('默认参数与 URL 覆盖，非法值钳制', () => {
    expect(parseStrokeCancelConfig('')).toEqual(STROKE_CANCEL_CONFIG);
    expect(parseStrokeCancelConfig('?size=6&limit=0&ratio=0.4')).toMatchObject({
      startSize: 6, sizes: [6, 8, 10, 12, 14], timeLimitSec: 0, targetRatio: 0.4,
    });
    expect(parseStrokeCancelConfig('?size=9').startSize).toBe(8);
    expect(parseStrokeCancelConfig('?ratio=9').targetRatio).toBe(0.6);
    expect(parseStrokeCancelConfig('?ratio=0.01').targetRatio).toBe(0.1);
    expect(parseStrokeCancelConfig('?limit=999').timeLimitSec).toBe(300);
  });

  it('自适应难度沿用最近三局正确率规则', () => {
    const sizes = [8, 10, 12, 14];
    expect(adaptStrokeLevel([0.95, 0.92, 0.93], 0, sizes)).toBe(1);
    expect(adaptStrokeLevel([0.4, 0.5, 0.55], 2, sizes)).toBe(1);
    expect(adaptStrokeLevel([0.7, 0.8, 0.7], 1, sizes)).toBe(1);
  });
});
