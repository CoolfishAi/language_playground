import {
  adaptLevel, createFocusTelemetry, readBoundedInt,
  type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';

export const STROKE_GAME_ID = 'A4';
export const STROKE_TELEMETRY_VERSION = 1;
export const STROKE_STORAGE_KEY = 'tt_a4';

/** Product ladder grows 8×8 → 14×14. 6 exists only for fast E2E runs. */
const ALL_SIZES = [6, 8, 10, 12, 14] as const;
const LADDER_SIZES = [8, 10, 12, 14] as const;
/** Digits that look like the target 8; the ratio controls confusability. */
export const STROKE_DISTRACTORS = [6, 9, 0, 3] as const;

export interface StrokeCancelConfig {
  sizes: number[];
  startSize: number;
  target: number;
  distractors: number[];
  targetRatio: number;
  timeLimitSec: number;
}

export const STROKE_CANCEL_CONFIG: StrokeCancelConfig = {
  sizes: [...LADDER_SIZES],
  startSize: 8,
  target: 8,
  distractors: [...STROKE_DISTRACTORS],
  targetRatio: 0.25,
  timeLimitSec: 90,
};

export function parseStrokeCancelConfig(search: string): StrokeCancelConfig {
  const params = new URLSearchParams(search);
  const requested = Number(params.get('size'));
  const startSize = ALL_SIZES.includes(requested as (typeof ALL_SIZES)[number])
    ? requested : STROKE_CANCEL_CONFIG.startSize;
  const sizes = startSize === 8 ? [...LADDER_SIZES] : ALL_SIZES.filter(value => value >= startSize);
  const rawRatio = Number(params.get('ratio'));
  const targetRatio = params.has('ratio') && Number.isFinite(rawRatio)
    ? Math.min(0.6, Math.max(0.1, rawRatio)) : STROKE_CANCEL_CONFIG.targetRatio;
  return {
    sizes,
    startSize,
    target: STROKE_CANCEL_CONFIG.target,
    distractors: [...STROKE_DISTRACTORS],
    targetRatio,
    timeLimitSec: readBoundedInt(params, 'limit', STROKE_CANCEL_CONFIG.timeLimitSec, 0, 300),
  };
}

export function adaptStrokeLevel(
  accuracies: readonly number[], currentIndex: number, sizes: readonly number[],
): number {
  return adaptLevel(accuracies, currentIndex, sizes);
}

export interface StrokeCell {
  id: string;
  value: number;
  isTarget: boolean;
}

/** Build a grid where a fixed share of cells are targets; the rest are look-alike digits. */
export function createStrokeBoard(
  size: number, target: number, distractors: readonly number[], targetRatio: number,
  random: () => number = Math.random,
): StrokeCell[] {
  if (!Number.isInteger(size) || size < 2) throw new Error('Grid size must be an integer of at least 2');
  const total = size * size;
  const targetCount = Math.min(total, Math.max(1, Math.round(total * targetRatio)));
  const cells: StrokeCell[] = [];
  for (let index = 0; index < total; index++) {
    const isTarget = index < targetCount;
    const value = isTarget
      ? target
      : distractors[Math.floor(random() * distractors.length)] ?? STROKE_DISTRACTORS[0];
    cells.push({ id: `cell-${index}`, value, isTarget });
  }
  for (let index = cells.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [cells[index], cells[swap]] = [cells[swap], cells[index]];
  }
  return cells;
}

export interface StrokeTally {
  omissions: number;
  falseAlarms: number;
  correct: number;
}

/** Compare the child's marked cells against the board after submission. */
export function tallyStroke(board: readonly StrokeCell[], marked: readonly string[]): StrokeTally {
  const markedSet = new Set(marked);
  let omissions = 0;
  let falseAlarms = 0;
  let correct = 0;
  for (const cell of board) {
    const isMarked = markedSet.has(cell.id);
    if (cell.isTarget && isMarked) correct++;
    else if (cell.isTarget && !isMarked) omissions++;
    else if (!cell.isTarget && isMarked) falseAlarms++;
  }
  return { omissions, falseAlarms, correct };
}

/** Score counts both error types; lower is better. */
export function scoreStroke(tally: StrokeTally): number {
  return tally.omissions + tally.falseAlarms;
}

/** Accuracy feeds the adaptive window; correct + both error types are the attempts. */
export function accuracyStroke(tally: StrokeTally): number {
  const attempts = tally.correct + tally.omissions + tally.falseAlarms;
  return attempts > 0 ? tally.correct / attempts : 0;
}

export interface StrokeTelemetryEvent extends FocusTelemetryEvent {
  size: number;
  omissions: number;
  falseAlarms: number;
}

export type StrokeRecord = FocusRecord<StrokeTelemetryEvent>;

const telemetry = createFocusTelemetry<StrokeTelemetryEvent>(
  STROKE_GAME_ID, STROKE_TELEMETRY_VERSION, STROKE_STORAGE_KEY,
);

export const initStrokeTelemetry = telemetry.init;
export const pushStrokeTelemetry = telemetry.push;
export const readStrokeRecord = telemetry.read;
export const saveStrokeRecord = telemetry.save;
