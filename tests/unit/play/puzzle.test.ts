import { describe, expect, it } from 'vitest';
import {
  PUZZLE_CONFIG, PUZZLE_LADDER, adaptPuzzleLevel, createPuzzlePieces,
  distanceWithinSnap, isPuzzlePlacementCorrect, parsePuzzleConfig,
  puzzleAccuracy, puzzleScore, rotatePuzzlePiece,
} from '@/features/play/puzzle-logic';

describe('限时拼图碎片', () => {
  it('四档从 6 块到 48 块，行列数与块数一致', () => {
    expect(PUZZLE_LADDER.map(level => level.pieces)).toEqual([6, 12, 24, 48]);
    for (const level of PUZZLE_LADDER) {
      expect(level.cols * level.rows).toBe(level.pieces);
    }
    expect(PUZZLE_LADDER[0].rotations).toBe(false);
    expect(PUZZLE_LADDER[3].rotations).toBe(true);
  });

  it('每块只出现一次，顺序被打乱，旋转为 90 的整数倍', () => {
    const level = PUZZLE_LADDER[3];
    const pieces = createPuzzlePieces(level, () => 0.42);
    expect(pieces).toHaveLength(48);
    expect(new Set(pieces.map(piece => piece.slot)).size).toBe(48);
    expect(pieces.every(piece => piece.rotation % 90 === 0)).toBe(true);
  });

  it('只有位置正确且方向转正的碎片才能拼上', () => {
    const piece = { id: 'piece-3', slot: 3, rotation: 0 };
    expect(isPuzzlePlacementCorrect(piece, 3)).toBe(true);
    expect(isPuzzlePlacementCorrect({ ...piece, rotation: 90 }, 3)).toBe(false);
    expect(isPuzzlePlacementCorrect(piece, 4)).toBe(false);
  });

  it('旋转按 90 度循环', () => {
    expect(rotatePuzzlePiece(0)).toBe(90);
    expect(rotatePuzzlePiece(270)).toBe(0);
  });

  it('吸附容差为 12 像素', () => {
    const rect = { left: 100, top: 100, width: 80, height: 80 };
    expect(distanceWithinSnap(94, 140, rect)).toBe(true);
    expect(distanceWithinSnap(88, 140, rect)).toBe(true);
    expect(distanceWithinSnap(86, 140, rect)).toBe(false);
  });

  it('成绩为用时秒数加旋转次数，正确率按拼好块数计算', () => {
    expect(puzzleScore(62_000, 7)).toBe(69);
    expect(puzzleAccuracy(18, 24)).toBeCloseTo(0.75);
    expect(puzzleAccuracy(3, 0)).toBe(0);
  });
});

describe('限时拼图参数与自适应', () => {
  it('URL 覆盖档位、限时、预览与场景', () => {
    expect(parsePuzzleConfig('?level=2&pieces=12&limit=45&preview=0&scene=space')).toMatchObject({
      startLevel: 2, timeLimitSec: 45, previewMs: 0, scene: 'space',
    });
    expect(parsePuzzleConfig('?level=2&pieces=12').levels[2].pieces).toBe(12);
    expect(parsePuzzleConfig('')).toEqual(PUZZLE_CONFIG);
  });

  it('最近三局正确率高于 0.9 升档、低于 0.6 降档', () => {
    expect(adaptPuzzleLevel([0.95, 0.96, 0.97], 1, 4)).toBe(2);
    expect(adaptPuzzleLevel([0.5, 0.55, 0.52], 2, 4)).toBe(1);
    expect(adaptPuzzleLevel([0.8, 0.8, 0.8], 2, 4)).toBe(2);
    expect(adaptPuzzleLevel([0.99], 0, 4)).toBe(0);
  });
});
