import {
  adaptLevel, createFocusTelemetry, readBoundedInt,
  type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';
import { dailySeed, generateMaze, shortestPath, type Maze } from './maze-logic';

export const NUMBER_MAZE_GAME_ID = 'F3';
export const NUMBER_MAZE_TELEMETRY_VERSION = 1;
export const NUMBER_MAZE_STORAGE_KEY = 'tt_f3';

export interface NumberMazeLevel {
  size: number;
  /** Numbers 1..N to walk in order. */
  numbers: number;
}

export const NUMBER_MAZE_LADDER: NumberMazeLevel[] = [
  { size: 7, numbers: 10 },
  { size: 9, numbers: 16 },
  { size: 11, numbers: 24 },
];

export interface NumberMazeConfig {
  levels: NumberMazeLevel[];
  startLevel: number;
  timeLimitSec: number;
  seed: number | null;
  autosolve: boolean;
}

export const NUMBER_MAZE_CONFIG: NumberMazeConfig = {
  levels: NUMBER_MAZE_LADDER.map(level => ({ ...level })),
  startLevel: 0,
  timeLimitSec: 90,
  seed: null,
  autosolve: false,
};

export function parseNumberMazeConfig(search: string): NumberMazeConfig {
  const params = new URLSearchParams(search);
  const level = readBoundedInt(params, 'level', NUMBER_MAZE_CONFIG.startLevel, 0, NUMBER_MAZE_LADDER.length - 1);
  const levels = NUMBER_MAZE_LADDER.map(item => ({ ...item }));
  const size = params.has('size') ? readBoundedInt(params, 'size', levels[level].size, 5, 15) : null;
  const numbers = params.has('numbers') ? readBoundedInt(params, 'numbers', levels[level].numbers, 4, 40) : null;
  for (const item of levels) {
    if (size !== null) item.size = size;
    if (numbers !== null) item.numbers = numbers;
  }
  return {
    levels,
    startLevel: level,
    timeLimitSec: readBoundedInt(params, 'limit', NUMBER_MAZE_CONFIG.timeLimitSec, 1, 300),
    seed: params.has('seed') ? readBoundedInt(params, 'seed', 1, 1, 99999999) : null,
    autosolve: params.get('autosolve') === '1',
  };
}

export function adaptNumberMazeLevel(
  accuracies: readonly number[], currentIndex: number, levelCount: number,
): number {
  return adaptLevel(accuracies, currentIndex, Array.from({ length: levelCount }, (_, index) => index));
}

export interface NumberMazeRound {
  maze: Maze;
  seed: number;
  /** Path segment from entrance to the N-th number. */
  path: number[];
  goal: number;
  /** Cell index → number on the path, 1-based. */
  numbers: Record<number, number>;
  /** Off-path decoys, never on the required route. */
  decoys: Record<number, number>;
}

/**
 * Shared F2 generator plus the ordered-number constraint. The first N cells of
 * the unique entrance→exit route become 1..N; the N-th cell becomes the goal.
 */
export function buildNumberMazeRound(
  level: NumberMazeLevel,
  seed: number = dailySeed(),
): NumberMazeRound {
  let picked: Maze | null = null;
  let pickedSeed = seed;
  let path: number[] = [];
  for (let attempt = 0; attempt < 40; attempt += 1) {
    pickedSeed = seed + attempt * 7919;
    const maze = generateMaze(level.size, level.size, pickedSeed);
    const candidate = shortestPath(maze, maze.start, maze.end);
    if (candidate.length >= level.numbers) { picked = maze; path = candidate; break; }
    if (!picked || candidate.length > path.length) { picked = maze; path = candidate; }
  }
  if (!picked) throw new Error('Cannot build a number maze');
  const count = Math.min(level.numbers, path.length);
  path = path.slice(0, count);
  const goal = path[path.length - 1];
  const numbers: Record<number, number> = {};
  path.forEach((cell, index) => { numbers[cell] = index + 1; });
  const onPath = new Set(path);
  const decoys: Record<number, number> = {};
  const randomSeed = pickedSeed;
  let state = randomSeed >>> 0;
  const random = (): number => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (const cell of picked.cells) {
    if (onPath.has(cell.index)) continue;
    decoys[cell.index] = 2 + Math.floor(random() * Math.max(1, count - 1));
  }
  return { maze: picked, seed: pickedSeed, path, goal, numbers, decoys };
}

/** `step` is the number already reached (1-based); the next target is path[step]. */
export function judgeNumberMove(
  round: NumberMazeRound,
  step: number,
  target: number,
): { nextStep: number; correct: boolean; expected: number } {
  const expectedCell = round.path[step];
  const expected = Math.min(round.path.length, step + 1);
  if (expectedCell === target) return { nextStep: step + 1, correct: true, expected };
  return { nextStep: step, correct: false, expected };
}

export function numberMazeAccuracy(advanced: number, backtracks: number, total: number): number {
  const attempts = Math.max(1, advanced + backtracks);
  if (total <= 1) return 0;
  return Math.min(1, Math.max(0, advanced / attempts));
}

export function numberMazeScore(elapsedMs: number, backtracks: number): number {
  return Math.max(0, Math.round(elapsedMs / 1000)) + backtracks;
}

export interface NumberMazeTelemetryEvent extends FocusTelemetryEvent {
  step: number;
  numbers: number;
  backtracks: number;
  score: number;
}

const telemetry = createFocusTelemetry<NumberMazeTelemetryEvent>(
  NUMBER_MAZE_GAME_ID, NUMBER_MAZE_TELEMETRY_VERSION, NUMBER_MAZE_STORAGE_KEY,
);

export const initNumberMazeTelemetry = telemetry.init;
export const pushNumberMazeTelemetry = telemetry.push;
export const readNumberMazeRecord = (): FocusRecord<NumberMazeTelemetryEvent> => telemetry.read();
export const saveNumberMazeTelemetry = telemetry.save;

export function makeNumberMazeEvent(input: {
  type: NumberMazeTelemetryEvent['type'];
  config: NumberMazeConfig;
  levelIndex: number;
  step: number;
  numbers: number;
  backtracks: number;
  misses: number;
  elapsedMs?: number;
  accuracy?: number;
}): NumberMazeTelemetryEvent {
  const elapsedMs = input.elapsedMs ?? 0;
  const advanced = Math.max(0, input.step - 1);
  return {
    type: input.type,
    timestamp: new Date().toISOString(),
    accuracy: input.accuracy ?? numberMazeAccuracy(advanced, input.backtracks, input.numbers),
    elapsedMs,
    misses: input.misses,
    step: input.step,
    numbers: input.numbers,
    backtracks: input.backtracks,
    score: numberMazeScore(elapsedMs, input.backtracks),
  };
}
