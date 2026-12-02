import { describe, expect, it } from 'vitest';
import {
  accuracyDiff, adaptDiffLevel, createDiffPuzzle, DIFF_DETECT_CONFIG,
  parseDiffDetectConfig, scoreDiff,
} from '@/features/play/diff-detect-logic';

const fixedRandom = (values: number[]): (() => number) => {
  let index = 0;
  return () => values[index++ % values.length];
};

const signature = (cell: { shape: string; color: string; flip: boolean; empty: boolean }): string =>
  `${cell.empty ? 'empty' : cell.shape}|${cell.color}|${cell.flip}`;

describe('找不同题板', () => {
  it('差异点确实不同，非差异点完全一致', () => {
    const puzzle = createDiffPuzzle({ rows: 5, cols: 6, diffs: 3, shapeScale: 0.85 }, fixedRandom([0.1, 0.4, 0.7, 0.9, 0.2, 0.55]));
    expect(puzzle.left).toHaveLength(30);
    expect(puzzle.right).toHaveLength(30);
    expect(puzzle.diffs).toHaveLength(3);
    expect(new Set(puzzle.diffs).size).toBe(3);
    for (let index = 0; index < 30; index++) {
      const differs = signature(puzzle.left[index]) !== signature(puzzle.right[index]);
      expect(differs).toBe(puzzle.diffs.includes(index));
    }
  });

  it('4 种差异类型都会产生可见变化', () => {
    for (const seed of [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.15]) {
      const puzzle = createDiffPuzzle({ rows: 4, cols: 4, diffs: 4, shapeScale: 0.8 }, fixedRandom([seed, 0.35, 0.65, 0.85]));
      expect(puzzle.diffs).toHaveLength(4);
      for (const index of puzzle.diffs) {
        expect(signature(puzzle.left[index])).not.toBe(signature(puzzle.right[index]));
      }
    }
  });

  it('非法配置直接报错', () => {
    expect(() => createDiffPuzzle({ rows: 1, cols: 6, diffs: 3, shapeScale: 0.8 })).toThrow();
    expect(() => createDiffPuzzle({ rows: 2, cols: 2, diffs: 5, shapeScale: 0.8 })).toThrow();
  });
});

describe('找不同参数与计分', () => {
  it('默认参数与 URL 覆盖、diff 覆盖与钳制', () => {
    expect(parseDiffDetectConfig('')).toEqual(DIFF_DETECT_CONFIG);
    const parsed = parseDiffDetectConfig('?level=1&diff=4&limit=0&shake=0');
    expect(parsed.startLevel).toBe(1);
    expect(parsed.levels[1].diffs).toBe(4);
    expect(parsed.timeLimitSec).toBe(0);
    expect(parsed.shakeMs).toBe(0);
    expect(parseDiffDetectConfig('?level=99').startLevel).toBe(3);
    expect(parseDiffDetectConfig('?diff=99').levels[0].diffs).toBe(10);
  });

  it('成绩为找出数/总数，正确率按找出数计算', () => {
    const tally = { found: 4, total: 5, misses: 2 };
    expect(scoreDiff(tally)).toBe('4/5');
    expect(accuracyDiff(tally)).toBeCloseTo(0.8);
    expect(accuracyDiff({ found: 0, total: 0, misses: 0 })).toBe(0);
  });

  it('自适应难度沿用最近三局正确率规则', () => {
    expect(adaptDiffLevel([0.95, 0.92, 0.93], 0, 4)).toBe(1);
    expect(adaptDiffLevel([0.4, 0.5, 0.55], 2, 4)).toBe(1);
  });
});
