import {
  adaptLevel, createFocusTelemetry, readBoundedInt,
  type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';
import { dailySeed, generateMaze, placeTreasures, shortestPath, type Maze } from './maze-logic';

export const TREASURE_MAZE_GAME_ID = 'F2';
export const TREASURE_MAZE_TELEMETRY_VERSION = 1;
export const TREASURE_MAZE_STORAGE_KEY = 'tt_f2';

export interface TreasureMazeLevel {
  /** 8×8 → 24×24. */
  size: number;
  /** 3 → 5 treasures, always off the shortest path. */
  treasures: number;
}

export const TREASURE_MAZE_LADDER: TreasureMazeLevel[] = [
  { size: 8, treasures: 3 },
  { size: 12, treasures: 3 },
  { size: 18, treasures: 4 },
  { size: 24, treasures: 5 },
];

export interface TreasureMazeConfig {
  levels: TreasureMazeLevel[];
  startLevel: number;
  timeLimitSec: number;
  /** null = use the local date, which gives everyone the same maze that day. */
  seed: number | null;
  autosolve: boolean;
}

export const TREASURE_MAZE_CONFIG: TreasureMazeConfig = {
  levels: TREASURE_MAZE_LADDER.map(level => ({ ...level })),
  startLevel: 0,
  timeLimitSec: 90,
  seed: null,
  autosolve: false,
};

export function parseTreasureMazeConfig(search: string): TreasureMazeConfig {
  const params = new URLSearchParams(search);
  const level = readBoundedInt(params, 'level', TREASURE_MAZE_CONFIG.startLevel, 0, TREASURE_MAZE_LADDER.length - 1);
  const levels = TREASURE_MAZE_LADDER.map(item => ({ ...item }));
  const size = params.has('size') ? readBoundedInt(params, 'size', levels[level].size, 5, 24) : null;
  const treasures = params.has('treasures') ? readBoundedInt(params, 'treasures', levels[level].treasures, 1, 6) : null;
  for (const item of levels) {
    if (size !== null) item.size = size;
    if (treasures !== null) item.treasures = treasures;
  }
  return {
    levels,
    startLevel: level,
    timeLimitSec: readBoundedInt(params, 'limit', TREASURE_MAZE_CONFIG.timeLimitSec, 1, 300),
    seed: params.has('seed') ? readBoundedInt(params, 'seed', 1, 1, 99999999) : null,
    autosolve: params.get('autosolve') === '1',
  };
}

export function adaptTreasureMazeLevel(
  accuracies: readonly number[], currentIndex: number, levelCount: number,
): number {
  return adaptLevel(accuracies, currentIndex, Array.from({ length: levelCount }, (_, index) => index));
}

export interface TreasureMazeRound {
  maze: Maze;
  seed: number;
  path: number[];
  treasures: number[];
}

/** One round: perfect maze + unique solution + treasures strictly off that path. */
export function buildTreasureMazeRound(
  level: TreasureMazeLevel,
  seed: number = dailySeed(),
): TreasureMazeRound {
  const maze = generateMaze(level.size, level.size, seed);
  const path = shortestPath(maze, maze.start, maze.end);
  if (path.length < 2) throw new Error('Maze has no entrance-to-exit route');
  const treasures = placeTreasures(maze, path, level.treasures);
  return { maze, seed, path, treasures };
}

export function treasureScore(elapsedMs: number, collected: number): number {
  return Math.max(0, Math.round(elapsedMs / 1000)) + collected;
}

export function treasureAccuracy(collected: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(1, Math.max(0, collected / total));
}

export interface TreasureMazeTelemetryEvent extends FocusTelemetryEvent {
  treasures: number;
  totalTreasures: number;
  moves: number;
  score: number;
}

const telemetry = createFocusTelemetry<TreasureMazeTelemetryEvent>(
  TREASURE_MAZE_GAME_ID, TREASURE_MAZE_TELEMETRY_VERSION, TREASURE_MAZE_STORAGE_KEY,
);

export const initTreasureMazeTelemetry = telemetry.init;
export const pushTreasureMazeTelemetry = telemetry.push;
export const readTreasureMazeRecord = (): FocusRecord<TreasureMazeTelemetryEvent> => telemetry.read();
export const saveTreasureMazeTelemetry = telemetry.save;

export function makeTreasureMazeEvent(input: {
  type: TreasureMazeTelemetryEvent['type'];
  config: TreasureMazeConfig;
  levelIndex: number;
  treasures: number;
  totalTreasures: number;
  moves: number;
  misses: number;
  elapsedMs?: number;
  accuracy?: number;
}): TreasureMazeTelemetryEvent {
  const elapsedMs = input.elapsedMs ?? 0;
  return {
    type: input.type,
    timestamp: new Date().toISOString(),
    accuracy: input.accuracy ?? treasureAccuracy(input.treasures, input.totalTreasures),
    elapsedMs,
    misses: input.misses,
    treasures: input.treasures,
    totalTreasures: input.totalTreasures,
    moves: input.moves,
    score: treasureScore(elapsedMs, input.treasures),
  };
}
