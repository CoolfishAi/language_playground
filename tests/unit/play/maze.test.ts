import { describe, expect, it } from 'vitest';
import {
  collectRoute, dailySeed, deadEnds, generateMaze, isValidRoute,
  openDegree, openNeighbors, placeTreasures, shortestPath,
} from '@/features/play/maze-logic';
import {
  TREASURE_MAZE_CONFIG, adaptTreasureMazeLevel, buildTreasureMazeRound,
  parseTreasureMazeConfig, treasureAccuracy, treasureScore,
} from '@/features/play/treasure-maze-logic';

const countOpenEdges = (maze: ReturnType<typeof generateMaze>): number =>
  maze.cells.reduce((sum, cell) => sum + openNeighbors(maze, cell.index).length, 0) / 2;

describe('迷宫生成器', () => {
  it('8×8 递归回溯迷宫是连通树：63 条通道边，没有环', () => {
    const maze = generateMaze(8, 8, 20261202);
    expect(maze.cells).toHaveLength(64);
    expect(countOpenEdges(maze)).toBe(63);
    expect(shortestPath(maze, maze.start, maze.end).length).toBeGreaterThan(10);
  });

  it('同一个种子生成同一张地图，不同种子会变化', () => {
    const first = generateMaze(8, 8, 42);
    const second = generateMaze(8, 8, 42);
    expect(second.cells.map(cell => cell.walls)).toEqual(first.cells.map(cell => cell.walls));
    const other = generateMaze(8, 8, 43);
    expect(other.cells.map(cell => cell.walls)).not.toEqual(first.cells.map(cell => cell.walls));
  });

  it('每日种子取本地日期 YYYYMMDD', () => {
    expect(dailySeed(new Date(2026, 11, 2))).toBe(20261202);
    expect(dailySeed(new Date(2027, 0, 9))).toBe(20270109);
  });

  it('入口到出口只有一条路线，反走同样唯一', () => {
    const maze = generateMaze(8, 8, 7);
    const forward = shortestPath(maze, maze.start, maze.end);
    const backward = shortestPath(maze, maze.end, maze.start).reverse();
    expect(backward).toEqual(forward);
    expect(isValidRoute(maze, forward)).toBe(true);
  });

  it('死路是只有一个开口的非入口/出口格', () => {
    const maze = generateMaze(8, 8, 11);
    for (const index of deadEnds(maze)) {
      expect(openDegree(maze, index)).toBe(1);
      expect(index).not.toBe(maze.start);
      expect(index).not.toBe(maze.end);
    }
  });
});

describe('宝物位置', () => {
  it('宝物 3-5 个互不重复，且都不在最短路径上', () => {
    const round = buildTreasureMazeRound({ size: 8, treasures: 3 }, 20261202);
    expect(round.treasures).toHaveLength(3);
    expect(new Set(round.treasures).size).toBe(3);
    const onPath = new Set(round.path);
    expect(round.treasures.every(cell => !onPath.has(cell))).toBe(true);
  });

  it('宝物优先落在死路里', () => {
    const maze = generateMaze(12, 12, 5);
    const path = shortestPath(maze, maze.start, maze.end);
    const treasures = placeTreasures(maze, path, 4);
    expect(treasures).toHaveLength(4);
    expect(treasures.every(cell => openDegree(maze, cell) === 1)).toBe(true);
  });

  it('自动寻宝路线先收集全部宝物，再到达出口', () => {
    const round = buildTreasureMazeRound({ size: 8, treasures: 3 }, 99);
    const route = collectRoute(round.maze, round.treasures);
    expect(isValidRoute(round.maze, route)).toBe(true);
    for (const treasure of round.treasures) expect(route).toContain(treasure);
    expect(route[route.length - 1]).toBe(round.maze.end);
  });
});

describe('迷宫寻宝参数与计分', () => {
  it('URL 覆盖尺寸、宝物数、种子与限时', () => {
    expect(parseTreasureMazeConfig('?level=1&size=8&treasures=5&seed=42&limit=60')).toMatchObject({
      startLevel: 1, timeLimitSec: 60, seed: 42,
    });
    expect(parseTreasureMazeConfig('').levels[0]).toEqual({ size: 8, treasures: 3 });
    expect(parseTreasureMazeConfig('')).toEqual(TREASURE_MAZE_CONFIG);
  });

  it('成绩为用时加宝物数，正确率按宝物比例', () => {
    expect(treasureScore(45_000, 3)).toBe(48);
    expect(treasureAccuracy(3, 4)).toBeCloseTo(0.75);
  });

  it('自适应升档与降档', () => {
    expect(adaptTreasureMazeLevel([0.95, 0.96, 0.97], 1, 4)).toBe(2);
    expect(adaptTreasureMazeLevel([0.3, 0.4, 0.5], 2, 4)).toBe(1);
  });
});
