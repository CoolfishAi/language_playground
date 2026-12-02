import {
  adaptLevel, createFocusTelemetry, readBoundedInt,
  type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';

export const DIFF_GAME_ID = 'A6';
export const DIFF_TELEMETRY_VERSION = 1;
export const DIFF_STORAGE_KEY = 'tt_a6';

export type ShapeKind = 'circle' | 'square' | 'triangle' | 'star' | 'arrow';
export type DiffKind = 'color' | 'shape' | 'toggle' | 'mirror';

export const DIFF_SHAPES: ShapeKind[] = ['circle', 'square', 'triangle', 'star', 'arrow'];
export const DIFF_COLORS = ['#e05a5a', '#e8a13a', '#4a9be0', '#5bb56b', '#9b6fd4', '#e2729b'] as const;

export interface DiffLevel {
  rows: number;
  cols: number;
  diffs: number;
  shapeScale: number;
}

/** 3→10 differences; the drawn shape shrinks while the tap target stays ≥48px. */
const LADDER: DiffLevel[] = [
  { rows: 5, cols: 6, diffs: 3, shapeScale: 0.85 },
  { rows: 6, cols: 7, diffs: 5, shapeScale: 0.72 },
  { rows: 7, cols: 8, diffs: 7, shapeScale: 0.62 },
  { rows: 8, cols: 9, diffs: 10, shapeScale: 0.55 },
];

export interface DiffDetectConfig {
  levels: DiffLevel[];
  startLevel: number;
  timeLimitSec: number;
  shakeMs: number;
}

export const DIFF_DETECT_CONFIG: DiffDetectConfig = {
  levels: LADDER.map(level => ({ ...level })),
  startLevel: 0,
  timeLimitSec: 90,
  shakeMs: 350,
};

export function parseDiffDetectConfig(search: string): DiffDetectConfig {
  const params = new URLSearchParams(search);
  const level = readBoundedInt(params, 'level', DIFF_DETECT_CONFIG.startLevel, 0, LADDER.length - 1);
  const levels = LADDER.map(item => ({ ...item }));
  const diffOverride = params.has('diff');
  const diffCount = readBoundedInt(params, 'diff', 0, 1, 10);
  if (diffOverride) levels[level] = { ...levels[level], diffs: diffCount };
  return {
    levels,
    startLevel: level,
    timeLimitSec: readBoundedInt(params, 'limit', DIFF_DETECT_CONFIG.timeLimitSec, 0, 300),
    shakeMs: readBoundedInt(params, 'shake', DIFF_DETECT_CONFIG.shakeMs, 0, 1000),
  };
}

export function adaptDiffLevel(
  accuracies: readonly number[], currentIndex: number, levelCount: number,
): number {
  return adaptLevel(accuracies, currentIndex, Array.from({ length: levelCount }, (_, index) => index));
}

export interface DiffCell {
  id: string;
  shape: ShapeKind;
  color: string;
  flip: boolean;
  empty: boolean;
}

export interface DiffPuzzle {
  rows: number;
  cols: number;
  left: DiffCell[];
  right: DiffCell[];
  /** Indexes into right[] that differ from left[] — the answers. */
  diffs: number[];
  kinds: DiffKind[];
}

const signature = (cell: DiffCell): string =>
  `${cell.empty ? 'empty' : cell.shape}|${cell.color}|${cell.flip}`;

function pick<T>(items: readonly T[], random: () => number): T {
  return items[Math.floor(random() * items.length)];
}

/** Build two programmatic vector grids and plant distinct differences in the right one. */
export function createDiffPuzzle(level: DiffLevel, random: () => number = Math.random): DiffPuzzle {
  if (!Number.isInteger(level.rows) || !Number.isInteger(level.cols) || level.rows < 2 || level.cols < 2) {
    throw new Error('Puzzle grid needs at least 2 rows and 2 columns');
  }
  const total = level.rows * level.cols;
  if (level.diffs > total) throw new Error('Too many differences for the grid');

  const left: DiffCell[] = [];
  for (let index = 0; index < total; index++) {
    left.push({
      id: `cell-${index}`,
      shape: pick(DIFF_SHAPES, random),
      color: pick(DIFF_COLORS, random),
      flip: false,
      empty: random() < 0.12,
    });
  }
  const right = left.map(cell => ({ ...cell }));

  const positions = Array.from({ length: total }, (_, index) => index);
  for (let index = positions.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [positions[index], positions[swap]] = [positions[swap], positions[index]];
  }
  const chosen = positions.slice(0, level.diffs);
  const kinds: DiffKind[] = [];
  const allKinds: DiffKind[] = ['color', 'shape', 'toggle', 'mirror'];

  for (const position of chosen) {
    const original = left[position];
    let kind = pick(allKinds, random);
    // Retry until the mutated cell is visually different from the original.
    for (let attempt = 0; attempt < 8; attempt++) {
      const candidate: DiffCell = { ...original };
      if (kind === 'color') {
        const others = DIFF_COLORS.filter(color => color !== original.color);
        candidate.color = pick(others, random);
      } else if (kind === 'shape') {
        const others = DIFF_SHAPES.filter(shape => shape !== original.shape);
        candidate.shape = pick(others, random);
        candidate.empty = false;
      } else if (kind === 'toggle') {
        candidate.empty = !original.empty;
      } else {
        candidate.flip = !original.flip;
        candidate.shape = original.shape === 'arrow' || original.shape === 'triangle' ? original.shape : 'arrow';
        candidate.empty = false;
      }
      if (signature(candidate) !== signature(original)) {
        right[position] = candidate;
        break;
      }
      if (attempt === 7) {
        right[position] = { ...original, color: DIFF_COLORS.find(color => color !== original.color)! };
      }
      kind = pick(allKinds, random);
    }
    kinds.push(kind);
  }

  return { rows: level.rows, cols: level.cols, left, right, diffs: chosen, kinds };
}

export interface DiffTally { found: number; total: number; misses: number }

export function accuracyDiff(tally: DiffTally): number {
  return tally.total > 0 ? tally.found / tally.total : 0;
}

export function scoreDiff(tally: DiffTally): string {
  return `${tally.found}/${tally.total}`;
}

export interface DiffTelemetryEvent extends FocusTelemetryEvent {
  rows: number;
  cols: number;
  found: number;
  total: number;
}

export type DiffRecord = FocusRecord<DiffTelemetryEvent>;

const telemetry = createFocusTelemetry<DiffTelemetryEvent>(
  DIFF_GAME_ID, DIFF_TELEMETRY_VERSION, DIFF_STORAGE_KEY,
);

export const initDiffTelemetry = telemetry.init;
export const pushDiffTelemetry = telemetry.push;
export const readDiffRecord = telemetry.read;
export const saveDiffTelemetry = telemetry.save;
