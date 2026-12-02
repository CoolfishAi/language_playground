import {
  adaptLevel, createFocusTelemetry, readBoundedInt, readFlag,
  type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';

export const FLASH_GAME_ID = 'C4';
export const FLASH_TELEMETRY_VERSION = 1;
export const FLASH_STORAGE_KEY = 'tt_c4';
/** Prompt floor: below 120ms the array becomes a guess. */
export const FLASH_MIN_MS = 120;

export interface FlashLevel {
  /** 4×4 → 6×6. */
  size: number;
  /** Whole-array flash: 400ms → 150ms. */
  flashMs: number;
}

export const FLASH_LADDER: FlashLevel[] = [
  { size: 4, flashMs: 400 },
  { size: 4, flashMs: 320 },
  { size: 5, flashMs: 300 },
  { size: 5, flashMs: 250 },
  { size: 6, flashMs: 200 },
  { size: 6, flashMs: 150 },
];

export interface FlashConfig {
  levels: FlashLevel[];
  startLevel: number;
  timeLimitSec: number;
  /** E2E only: tap every number in order. */
  autosolve: boolean;
  /** E2E only: tap a wrong cell first. */
  wrongFirst: boolean;
}

export const FLASH_CONFIG: FlashConfig = {
  levels: FLASH_LADDER.map(level => ({ ...level })),
  startLevel: 0,
  timeLimitSec: 90,
  autosolve: false,
  wrongFirst: false,
};

export function parseFlashConfig(search: string): FlashConfig {
  const params = new URLSearchParams(search);
  const level = readBoundedInt(params, 'level', FLASH_CONFIG.startLevel, 0, FLASH_LADDER.length - 1);
  const levels = FLASH_LADDER.map(item => ({ ...item }));
  const size = params.has('size') ? readBoundedInt(params, 'size', levels[level].size, 3, 8) : null;
  const flash = params.has('flash')
    ? readBoundedInt(params, 'flash', levels[level].flashMs, FLASH_MIN_MS, 1200)
    : null;
  for (const item of levels) {
    if (size !== null) item.size = size;
    if (flash !== null) item.flashMs = flash;
  }
  return {
    levels,
    startLevel: level,
    timeLimitSec: readBoundedInt(params, 'limit', FLASH_CONFIG.timeLimitSec, 1, 300),
    autosolve: readFlag(params, 'autosolve'),
    wrongFirst: readFlag(params, 'wrongfirst'),
  };
}

export function adaptFlashLevel(
  accuracies: readonly number[], currentIndex: number, levelCount: number,
): number {
  return adaptLevel(accuracies, currentIndex, Array.from({ length: levelCount }, (_, index) => index));
}

export interface FlashCell {
  id: string;
  row: number;
  col: number;
  value: number;
}

/** One cell per grid slot, numbers 1..size² shuffled so every value appears once. */
export function createFlashBoard(size: number, random: () => number = Math.random): FlashCell[] {
  if (!Number.isInteger(size) || size < 2) throw new Error('Grid size must be an integer of at least 2');
  const values = Array.from({ length: size * size }, (_, index) => index + 1);
  for (let index = values.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [values[index], values[swap]] = [values[swap], values[index]];
  }
  return values.map((value, index) => ({
    id: `cell-${index}`,
    row: Math.floor(index / size),
    col: index % size,
    value,
  }));
}

export interface FlashClickResult {
  correct: boolean;
  /** All numbers have been found this round. */
  completed: boolean;
}

/** Numbers must be tapped 1 → N; a wrong tap never removes an existing mark. */
export function judgeFlashClick(
  foundValues: readonly number[], cellValue: number, total: number,
): FlashClickResult {
  const expected = foundValues.length + 1;
  if (cellValue !== expected) return { correct: false, completed: false };
  return { correct: true, completed: foundValues.length + 1 >= total };
}

/** Per-round accuracy: proportion of taps that were correct, floored at zero. */
export function roundAccuracy(total: number, errors: number): number {
  if (total <= 0) return 0;
  return total / (total + Math.max(0, errors));
}

export interface FlashTally {
  roundsStarted: number;
  roundsCompleted: number;
  errors: number;
  accuracies: number[];
}

export const emptyFlashTally = (): FlashTally => ({
  roundsStarted: 0, roundsCompleted: 0, errors: 0, accuracies: [],
});

export function startFlashRound(tally: FlashTally): FlashTally {
  return { ...tally, roundsStarted: tally.roundsStarted + 1 };
}

export function settleFlashRound(
  tally: FlashTally, total: number, errors: number, completed: boolean,
): FlashTally {
  return {
    ...tally,
    roundsCompleted: tally.roundsCompleted + (completed ? 1 : 0),
    errors: tally.errors + Math.max(0, errors),
    accuracies: [...tally.accuracies, roundAccuracy(total, errors)],
  };
}

export function accuracyFlash(tally: FlashTally): number {
  if (tally.accuracies.length === 0) return 0;
  return tally.accuracies.reduce((sum, value) => sum + value, 0) / tally.accuracies.length;
}

/** Prompt score: elapsed seconds plus error count. */
export function scoreFlash(elapsedMs: number, errors: number): number {
  return elapsedMs / 1000 + errors;
}

export function describeFlash(tally: FlashTally): string {
  return `完成 ${tally.roundsCompleted}/${tally.roundsStarted} 轮 · 平均准确率 ${(accuracyFlash(tally) * 100).toFixed(0)}%`;
}

export interface FlashTelemetryEvent extends FocusTelemetryEvent {
  level: number;
  size: number;
  flashMs: number;
  roundsStarted: number;
  roundsCompleted: number;
  errors: number;
}

export type FlashRecord = FocusRecord<FlashTelemetryEvent>;

export interface FlashEventInput {
  type: FlashTelemetryEvent['type'];
  config: FlashConfig;
  levelIndex: number;
  tally: FlashTally;
  elapsedMs: number;
}

export function makeFlashEvent(input: FlashEventInput): FlashTelemetryEvent {
  const level = input.config.levels[input.levelIndex] ?? input.config.levels[0];
  return {
    type: input.type,
    timestamp: new Date().toISOString(),
    accuracy: accuracyFlash(input.tally),
    elapsedMs: input.elapsedMs,
    misses: input.tally.errors,
    level: input.levelIndex + 1,
    size: level.size,
    flashMs: level.flashMs,
    roundsStarted: input.tally.roundsStarted,
    roundsCompleted: input.tally.roundsCompleted,
    errors: input.tally.errors,
  };
}

const telemetry = createFocusTelemetry<FlashTelemetryEvent>(
  FLASH_GAME_ID, FLASH_TELEMETRY_VERSION, FLASH_STORAGE_KEY,
);

export const initFlashTelemetry = telemetry.init;
export const pushFlashTelemetry = telemetry.push;
export const readFlashRecord = telemetry.read;
export const saveFlashTelemetry = telemetry.save;
