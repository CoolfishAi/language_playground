import { describe, expect, it } from 'vitest';
import {
  NUMBER_MAZE_CONFIG, NUMBER_MAZE_LADDER, adaptNumberMazeLevel, buildNumberMazeRound,
  judgeNumberMove, numberMazeAccuracy, numberMazeScore, parseNumberMazeConfig,
} from '@/features/play/number-maze-logic';
import { generateMaze, openNeighbors, shortestPath } from '@/features/play/maze-logic';

describe('数字迷宫按序通路', () => {
  it('从入口开始编号 1..N，最后一个数字就是终点', () => {
    const round = buildNumberMazeRound({ size: 7, numbers: 10 }, 20261202);
    expect(round.path).toHaveLength(10);
    expect(round.numbers[round.path[0]]).toBe(1);
    expect(round.numbers[round.goal]).toBe(10);
    expect(round.goal).toBe(round.path[9]);
  });

  it('相邻数字在迷宫里都有开放通道', () => {
    const round = buildNumberMazeRound({ size: 9, numbers: 16 }, 7);
    for (let index = 1; index < round.path.length; index += 1) {
      expect(openNeighbors(round.maze, round.path[index - 1])).toContain(round.path[index]);
    }
  });

  it('非路径格都放干扰数字，且不在路径上', () => {
    const round = buildNumberMazeRound({ size: 7, numbers: 10 }, 3);
    const onPath = new Set(round.path);
    const decoyCells = Object.keys(round.decoys).map(Number);
    expect(decoyCells.length).toBe(49 - 10);
    expect(decoyCells.every(cell => !onPath.has(cell))).toBe(true);
    for (const value of Object.values(round.decoys)) {
      expect(value).toBeGreaterThanOrEqual(2);
      expect(value).toBeLessThanOrEqual(10);
    }
  });

  it('走对前进一格，走错停在原数字并给出下一个目标', () => {
    const round = buildNumberMazeRound({ size: 7, numbers: 10 }, 11);
    const next = round.path[1];
    expect(judgeNumberMove(round, 1, next)).toEqual({ nextStep: 2, correct: true, expected: 2 });
    const wrong = round.maze.cells.find(cell => cell.index !== next && !round.numbers[cell.index])?.index ?? -1;
    const judged = judgeNumberMove(round, 1, wrong);
    expect(judged.correct).toBe(false);
    expect(judged.nextStep).toBe(1);
    expect(judged.expected).toBe(2);
  });

  it('数字迷宫与 F2 共用生成器：同一尺寸的地图墙结构可复现', () => {
    const first = generateMaze(7, 7, 20261202);
    const second = generateMaze(7, 7, 20261202);
    expect(first.cells.map(cell => cell.walls)).toEqual(second.cells.map(cell => cell.walls));
    expect(shortestPath(first, first.start, first.end)[0]).toBe(first.start);
  });

  it('三档尺寸与数字数递增', () => {
    expect(NUMBER_MAZE_LADDER).toEqual([
      { size: 7, numbers: 10 }, { size: 9, numbers: 16 }, { size: 11, numbers: 24 },
    ]);
    const round = buildNumberMazeRound(NUMBER_MAZE_LADDER[2], 1024);
    expect(round.path.length).toBeLessThanOrEqual(24);
    expect(round.path.length).toBeGreaterThanOrEqual(20);
  });
});

describe('数字迷宫参数与计分', () => {
  it('URL 覆盖尺寸、数字数、种子与限时', () => {
    expect(parseNumberMazeConfig('?level=1&size=7&numbers=12&seed=42&limit=60')).toMatchObject({
      startLevel: 1, timeLimitSec: 60, seed: 42,
    });
    expect(parseNumberMazeConfig('?numbers=12').levels[0].numbers).toBe(12);
    expect(parseNumberMazeConfig('')).toEqual(NUMBER_MAZE_CONFIG);
  });

  it('成绩为用时加回退次数，正确率按前进与回退比例', () => {
    expect(numberMazeScore(40_000, 2)).toBe(42);
    expect(numberMazeAccuracy(9, 0, 10)).toBe(1);
    expect(numberMazeAccuracy(8, 2, 10)).toBeCloseTo(0.8);
  });

  it('自适应升档与降档', () => {
    expect(adaptNumberMazeLevel([0.95, 0.96, 0.97], 0, 3)).toBe(1);
    expect(adaptNumberMazeLevel([0.3, 0.4, 0.5], 2, 3)).toBe(1);
  });
});
