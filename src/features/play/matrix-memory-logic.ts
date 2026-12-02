import {
  adaptLevel, createFocusTelemetry, readBoundedInt,
  type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';

export const MATRIX_GAME_ID = 'C1';
export const MATRIX_TELEMETRY_VERSION = 1;
export const MATRIX_STORAGE_KEY = 'tt_c1';

export interface MatrixLevel {
  /** 3 → 6, one step at a time to avoid a steep difficulty jump. */
  size: number;
  /** Lit cells: 3 → 8. */
  span: number;
  /** Presentation per cell: 800ms → 400ms; total = span × perCellMs. */
  perCellMs: number;
}

/** Small steps first; the grid grows only every other level. */
export const MATRIX_LADDER: MatrixLevel[] = [
  { size: 3, span: 3, perCellMs: 800 },
  { size: 3, span: 4, perCellMs: 700 },
  { size: 4, span: 5, perCellMs: 650 },
  { size: 4, span: 6, perCellMs: 550 },
  { size: 5, span: 7, perCellMs: 450 },
  { size: 6, span: 8, perCellMs: 400 },
];

export interface MatrixConfig {
  levels: MatrixLevel[];
  startLevel: number;
  timeLimitSec: number;
  /** E2E only: click every lit cell automatically. */
  autosolve: boolean;
  /** E2E only: click one wrong cell first to exercise the staircase retreat. */
  wrongFirst: boolean;
}

export const MATRIX_CONFIG: MatrixConfig = {
  levels: MATRIX_LADDER.map(level => ({ ...level })),
  startLevel: 0,
  timeLimitSec: 60,
  autosolve: false,
  wrongFirst: false,
};

export function parseMatrixConfig(search: string): MatrixConfig {
  const params = new URLSearchParams(search);
  const level = readBoundedInt(params, 'level', MATRIX_CONFIG.startLevel, 0, MATRIX_LADDER.length - 1);
  const levels = MATRIX_LADDER.map(item => ({ ...item }));
  const size = params.has('size') ? readBoundedInt(params, 'size', levels[level].size, 3, 8) : null;
  const span = params.has('span') ? readBoundedInt(params, 'span', levels[level].span, 1, 20) : null;
  const perCell = params.has('percell') ? readBoundedInt(params, 'percell', levels[level].perCellMs, 100, 3000) : null;
  // Override every level so E2E stays deterministic after staircase moves.
  for (const item of levels) {
    if (size !== null) item.size = size;
    if (span !== null) item.span = Math.min(span, size !== null ? size * size : item.size * item.size);
    if (perCell !== null) item.perCellMs = perCell;
  }
  return {
    levels,
    startLevel: level,
    timeLimitSec: readBoundedInt(params, 'limit', MATRIX_CONFIG.timeLimitSec, 1, 300),
    autosolve: params.get('autosolve') === '1',
    wrongFirst: params.get('wrongfirst') === '1',
  };
}

export function adaptMatrixLevel(
  accuracies: readonly number[], currentIndex: number, levelCount: number,
): number {
  return adaptLevel(accuracies, currentIndex, Array.from({ length: levelCount }, (_, index) => index));
}

export interface MatrixCell {
  id: string;
  row: number;
  col: number;
}

export function createMatrixBoard(size: number): MatrixCell[] {
  if (!Number.isInteger(size) || size < 2) throw new Error('Grid size must be an integer of at least 2');
  return Array.from({ length: size * size }, (_, index) => ({
    id: `cell-${index}`,
    row: Math.floor(index / size),
    col: index % size,
  }));
}

/** Unique lit cells, shuffled with an injectable random source. */
export function createMemoryPattern(
  board: readonly MatrixCell[], count: number, random: () => number = Math.random,
): string[] {
  const desired = Math.max(1, Math.min(board.length, Math.round(count)));
  const pool = board.map(cell => cell.id);
  for (let index = pool.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [pool[index], pool[swap]] = [pool[swap], pool[index]];
  }
  return pool.slice(0, desired);
}

export function presentationMs(level: MatrixLevel): number {
  return level.span * level.perCellMs;
}

export interface MatrixInputResult {
  complete: boolean;
  success: boolean;
  wrongClick: boolean;
}

/** Any wrong cell fails the layer immediately; otherwise all lit cells must be tapped. */
export function judgeMatrixInput(
  selected: readonly string[], solution: readonly string[],
): MatrixInputResult {
  const expected = new Set(solution);
  const wrongClick = selected.some(id => !expected.has(id));
  const complete = solution.every(id => selected.includes(id));
  return { complete: complete && !wrongClick, success: complete && !wrongClick, wrongClick };
}

export interface MatrixTally {
  /** Layers attempted and passed. */
  attempts: number;
  passed: number;
  /** Input errors (wrong cells) and failed layers respectively. */
  wrongClicks: number;
  failedLayers: number;
  /** Consecutive passed layers; resets on failure. */
  streak: number;
  /** Largest span reached after at least two consecutive passes. */
  breadth: number;
}

export const emptyMatrixTally = (): MatrixTally => ({
  attempts: 0, passed: 0, wrongClicks: 0, failedLayers: 0, streak: 0, breadth: 0,
});

export interface MatrixStep {
  tally: MatrixTally;
  /** Index of the next layer after the staircase update. */
  nextIndex: number;
  promoted: boolean;
  demoted: boolean;
}

/** Correct advances one rung; error ends the layer and retreats one rung. */
export function resolveMatrixLayer(
  tally: MatrixTally, levelIndex: number, levelCount: number,
  success: boolean, span: number, wrongClick: boolean,
): MatrixStep {
  const attempts = tally.attempts + 1;
  if (success) {
    const streak = tally.streak + 1;
    return {
      tally: {
        ...tally, attempts, passed: tally.passed + 1, streak,
        breadth: streak >= 2 ? Math.max(tally.breadth, span) : tally.breadth,
      },
      nextIndex: Math.min(levelCount - 1, levelIndex + 1),
      promoted: levelIndex + 1 < levelCount,
      demoted: false,
    };
  }
  return {
    tally: {
      ...tally, attempts, failedLayers: tally.failedLayers + 1,
      wrongClicks: tally.wrongClicks + (wrongClick ? 1 : 0), streak: 0,
    },
    nextIndex: Math.max(0, levelIndex - 1),
    promoted: false,
    demoted: levelIndex > 0,
  };
}

export function accuracyMatrix(tally: MatrixTally): number {
  return tally.attempts > 0 ? tally.passed / tally.attempts : 0;
}

/** Breadth spans are already small; cap streak contribution so rate stays primary. */
export function scoreMatrix(tally: MatrixTally): number {
  return Math.min(1, accuracyMatrix(tally) + Math.min(tally.breadth, 8) / 8 * 0.2);
}

export function describeMatrix(tally: MatrixTally): string {
  return `广度 ${tally.breadth} 格 · 正确率 ${(accuracyMatrix(tally) * 100).toFixed(0)}%`;
}

export interface MatrixTelemetryEvent extends FocusTelemetryEvent {
  level: number;
  size: number;
  span: number;
  breadth: number;
  attempts: number;
  passed: number;
}

export type MatrixRecord = FocusRecord<MatrixTelemetryEvent>;

export interface MatrixEventInput {
  type: MatrixTelemetryEvent['type'];
  config: MatrixConfig;
  levelIndex: number;
  tally?: MatrixTally;
  elapsedMs?: number;
  accuracy?: number;
}

export function makeMatrixEvent(input: MatrixEventInput): MatrixTelemetryEvent {
  const level = input.config.levels[input.levelIndex] ?? input.config.levels[0];
  const tally = input.tally ?? emptyMatrixTally();
  return {
    type: input.type,
    timestamp: new Date().toISOString(),
    accuracy: input.accuracy ?? accuracyMatrix(tally),
    elapsedMs: input.elapsedMs ?? 0,
    misses: tally.wrongClicks + tally.failedLayers,
    level: input.levelIndex + 1,
    size: level.size,
    span: level.span,
    breadth: tally.breadth,
    attempts: tally.attempts,
    passed: tally.passed,
  };
}

const telemetry = createFocusTelemetry<MatrixTelemetryEvent>(
  MATRIX_GAME_ID, MATRIX_TELEMETRY_VERSION, MATRIX_STORAGE_KEY,
);

export const initMatrixTelemetry = telemetry.init;
export const pushMatrixTelemetry = telemetry.push;
export const readMatrixRecord = telemetry.read;
export const saveMatrixTelemetry = telemetry.save;
