import { describe, expect, it } from 'vitest';
import {
  MATRIX_CONFIG, MATRIX_GAME_ID, MATRIX_LADDER, MATRIX_STORAGE_KEY,
  MATRIX_TELEMETRY_VERSION, accuracyMatrix, adaptMatrixLevel, createMatrixBoard,
  createMemoryPattern, describeMatrix, emptyMatrixTally, judgeMatrixInput,
  makeMatrixEvent, parseMatrixConfig, presentationMs, resolveMatrixLayer, scoreMatrix,
} from '@/features/play/matrix-memory-logic';

const fixedRandom = (values: number[]): (() => number) => {
  let index = 0;
  return () => values[index++ % values.length];
};

describe('记忆矩阵参数与题板', () => {
  it('默认阶梯 3×3/3 格到 6×6/8 格，单次只加一格', () => {
    expect(parseMatrixConfig('')).toEqual(MATRIX_CONFIG);
    expect(MATRIX_LADDER.map(level => level.span)).toEqual([3, 4, 5, 6, 7, 8]);
    expect(MATRIX_LADDER.map(level => level.size)).toEqual([3, 3, 4, 4, 5, 6]);
    expect(MATRIX_LADDER.map(level => level.perCellMs)).toEqual([800, 700, 650, 550, 450, 400]);
    expect(MATRIX_GAME_ID).toBe('C1');
    expect(MATRIX_STORAGE_KEY).toBe('tt_c1');
    expect(MATRIX_TELEMETRY_VERSION).toBe(1);
  });

  it('URL 覆盖所有档位并钳制，E2E 开关仅显式开启', () => {
    const parsed = parseMatrixConfig('?level=3&limit=1&size=3&span=9&percell=100&autosolve=1&wrongfirst=1');
    expect(parsed.startLevel).toBe(3);
    expect(parsed.timeLimitSec).toBe(1);
    expect(parsed.levels.every(level =>
      level.size === 3 && level.span === 9 && level.perCellMs === 100)).toBe(true);
    expect(parsed.autosolve).toBe(true);
    expect(parsed.wrongFirst).toBe(true);
    expect(parseMatrixConfig('?level=99&limit=999&size=1&span=0&percell=1')).toMatchObject({
      startLevel: 5, timeLimitSec: 300,
    });
    expect(parseMatrixConfig('?size=3&span=99').levels[0].span).toBe(9);
  });

  it('题板坐标唯一，亮格不重复且随机可复现', () => {
    const board = createMatrixBoard(3);
    expect(board).toHaveLength(9);
    expect(new Set(board.map(cell => cell.id)).size).toBe(9);
    expect(board[4]).toMatchObject({ row: 1, col: 1 });
    const a = createMemoryPattern(board, 4, fixedRandom([0.1, 0.5, 0.9]));
    const b = createMemoryPattern(board, 4, fixedRandom([0.1, 0.5, 0.9]));
    expect(a).toEqual(b);
    expect(a).toHaveLength(4);
    expect(new Set(a).size).toBe(4);
    expect(createMemoryPattern(board, 99, () => 0.5)).toHaveLength(9);
  });

  it('呈现时长随格子数和每格时长变化', () => {
    expect(presentationMs(MATRIX_LADDER[0])).toBe(2400);
    expect(presentationMs(MATRIX_LADDER[5])).toBe(3200);
  });
});

describe('记忆矩阵阶梯判分', () => {
  it('按亮格点完算成功，点错任一格立即失败', () => {
    expect(judgeMatrixInput(['cell-1', 'cell-3'], ['cell-1', 'cell-3'])).toMatchObject({
      complete: true, success: true, wrongClick: false,
    });
    expect(judgeMatrixInput(['cell-2'], ['cell-1'])).toMatchObject({
      complete: false, success: false, wrongClick: true,
    });
    expect(judgeMatrixInput(['cell-1'], ['cell-1', 'cell-3'])).toMatchObject({
      complete: false, success: false, wrongClick: false,
    });
  });

  it('成功升一档，失败回退一档，连续两层正确才记广度', () => {
    const first = resolveMatrixLayer(emptyMatrixTally(), 0, 6, true, 3, false);
    expect(first.nextIndex).toBe(1);
    expect(first.tally.breadth).toBe(0);
    const second = resolveMatrixLayer(first.tally, 1, 6, true, 4, false);
    expect(second.nextIndex).toBe(2);
    expect(second.tally.breadth).toBe(4);
    const failed = resolveMatrixLayer(second.tally, 2, 6, false, 5, true);
    expect(failed.nextIndex).toBe(1);
    expect(failed.demoted).toBe(true);
    expect(failed.tally).toMatchObject({ streak: 0, wrongClicks: 1, failedLayers: 1, breadth: 4 });
    const floor = resolveMatrixLayer(emptyMatrixTally(), 0, 6, false, 3, false);
    expect(floor.nextIndex).toBe(0);
    expect(floor.demoted).toBe(false);
  });

  it('正确率按层数计算，成绩含广度加成且不超 1', () => {
    const tally = { ...emptyMatrixTally(), attempts: 4, passed: 3, breadth: 8 };
    expect(accuracyMatrix(tally)).toBeCloseTo(0.75, 5);
    expect(scoreMatrix(tally)).toBeCloseTo(0.95, 5);
    expect(describeMatrix(tally)).toContain('广度 8 格');
    expect(accuracyMatrix(emptyMatrixTally())).toBe(0);
  });

  it('自适应沿用最近三局 >90% 升档、<60% 降档', () => {
    expect(adaptMatrixLevel([], 0, 6)).toBe(0);
    expect(adaptMatrixLevel([1, 1, 1], 0, 6)).toBe(1);
    expect(adaptMatrixLevel([0, 0, 0], 3, 6)).toBe(2);
    expect(adaptMatrixLevel([1, 1, 1], 5, 6)).toBe(5);
  });

  it('埋点事件含档位、网格、广度和两类错误数', () => {
    const config = parseMatrixConfig('?level=2&span=6');
    const tally = { ...emptyMatrixTally(), attempts: 5, passed: 4, breadth: 5, wrongClicks: 1, failedLayers: 1 };
    const event = makeMatrixEvent({
      type: 'end', config, levelIndex: 2, tally, elapsedMs: 3200,
    });
    expect(event).toMatchObject({
      type: 'end', accuracy: 0.8, elapsedMs: 3200, misses: 2,
      level: 3, size: 4, span: 6, breadth: 5, attempts: 5, passed: 4,
    });
    expect(event.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});
