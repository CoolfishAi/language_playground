import {
  adaptLevel, createFocusTelemetry, readBoundedInt,
  type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';

export const PUZZLE_GAME_ID = 'F1';
export const PUZZLE_TELEMETRY_VERSION = 1;
export const PUZZLE_STORAGE_KEY = 'tt_f1';
export const PUZZLE_SNAP_TOLERANCE_PX = 12;

export type PuzzleSceneId = 'garden' | 'space' | 'ocean' | 'forest';

export const PUZZLE_SCENES: readonly PuzzleSceneId[] = ['garden', 'space', 'ocean', 'forest'];

export const PUZZLE_SCENE_LABELS: Record<PuzzleSceneId, string> = {
  garden: '小兔花园',
  space: '火箭星空',
  ocean: '海底小鱼',
  forest: '森林小屋',
};

export interface PuzzleLevel {
  /** 6 → 48 pieces, each step doubles the cut. */
  pieces: number;
  cols: number;
  rows: number;
  /** Rotation scramble starts at 24 pieces. */
  rotations: boolean;
}

export const PUZZLE_LADDER: PuzzleLevel[] = [
  { pieces: 6, cols: 3, rows: 2, rotations: false },
  { pieces: 12, cols: 4, rows: 3, rotations: false },
  { pieces: 24, cols: 6, rows: 4, rotations: true },
  { pieces: 48, cols: 8, rows: 6, rotations: true },
];

export interface PuzzleConfig {
  levels: PuzzleLevel[];
  startLevel: number;
  timeLimitSec: number;
  previewMs: number;
  scene: PuzzleSceneId | 'auto';
  /** E2E only: place every piece correctly in order. */
  autosolve: boolean;
  /** E2E only: make one wrong drop before autosolving. */
  wrongFirst: boolean;
}

export const PUZZLE_CONFIG: PuzzleConfig = {
  levels: PUZZLE_LADDER.map(level => ({ ...level })),
  startLevel: 0,
  timeLimitSec: 120,
  previewMs: 3000,
  scene: 'auto',
  autosolve: false,
  wrongFirst: false,
};

function isScene(value: string | null): value is PuzzleSceneId {
  return value !== null && (PUZZLE_SCENES as readonly string[]).includes(value);
}

export function parsePuzzleConfig(search: string): PuzzleConfig {
  const params = new URLSearchParams(search);
  const level = readBoundedInt(params, 'level', PUZZLE_CONFIG.startLevel, 0, PUZZLE_LADDER.length - 1);
  const levels = PUZZLE_LADDER.map(item => ({ ...item }));
  const pieces = params.has('pieces')
    ? readBoundedInt(params, 'pieces', levels[level].pieces, 4, 64) : null;
  const cols = params.has('cols')
    ? readBoundedInt(params, 'cols', levels[level].cols, 2, 10) : null;
  const rows = params.has('rows')
    ? readBoundedInt(params, 'rows', levels[level].rows, 2, 8) : null;
  for (const item of levels) {
    if (pieces !== null) item.pieces = pieces;
    if (cols !== null) item.cols = cols;
    if (rows !== null) item.rows = rows;
    item.pieces = Math.min(item.pieces, item.cols * item.rows);
    item.rotations = params.has('rotate') ? params.get('rotate') === '1' : item.rotations;
  }
  return {
    levels,
    startLevel: level,
    timeLimitSec: readBoundedInt(params, 'limit', PUZZLE_CONFIG.timeLimitSec, 1, 600),
    previewMs: readBoundedInt(params, 'preview', PUZZLE_CONFIG.previewMs, 0, 10000),
    scene: isScene(params.get('scene')) ? params.get('scene') as PuzzleSceneId : 'auto',
    autosolve: params.get('autosolve') === '1',
    wrongFirst: params.get('wrongfirst') === '1',
  };
}

export function adaptPuzzleLevel(
  accuracies: readonly number[], currentIndex: number, levelCount: number,
): number {
  return adaptLevel(accuracies, currentIndex, Array.from({ length: levelCount }, (_, index) => index));
}

export interface PuzzlePiece {
  /** Stable id; the tray order is deliberately shuffled. */
  id: string;
  /** Correct slot index = row * cols + col. */
  slot: number;
  /** 0 / 90 / 180 / 270. Only 0 fits the slot. */
  rotation: number;
}

/** Shuffle pieces and, on rotation levels, start some of them sideways. */
export function createPuzzlePieces(
  level: PuzzleLevel,
  random: () => number = Math.random,
): PuzzlePiece[] {
  const pieces = Array.from({ length: level.pieces }, (_, slot) => ({
    id: `piece-${slot}`,
    slot,
    rotation: level.rotations && random() < 0.55
      ? 90 * (1 + Math.floor(random() * 3)) : 0,
  }));
  for (let index = pieces.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [pieces[index], pieces[swap]] = [pieces[swap], pieces[index]];
  }
  return pieces;
}

export function rotatePuzzlePiece(rotation: number): number {
  return ((rotation + 90) % 360 + 360) % 360;
}

/** The piece only locks when it is both in its slot and upright. */
export function isPuzzlePlacementCorrect(piece: PuzzlePiece, slot: number): boolean {
  return piece.slot === slot && piece.rotation === 0;
}

export function puzzleAccuracy(placed: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(1, Math.max(0, placed / total));
}

/** Prompt score: elapsed seconds plus rotation count. */
export function puzzleScore(elapsedMs: number, rotations: number): number {
  return Math.max(0, Math.round(elapsedMs / 1000)) + rotations;
}

/** 12px snap tolerance, used when a drop lands between two slots. */
export function distanceWithinSnap(centerX: number, centerY: number, rect: {
  left: number; top: number; width: number; height: number;
}, tolerance = PUZZLE_SNAP_TOLERANCE_PX): boolean {
  return centerX >= rect.left - tolerance
    && centerX <= rect.left + rect.width + tolerance
    && centerY >= rect.top - tolerance
    && centerY <= rect.top + rect.height + tolerance;
}

export interface PuzzleTelemetryEvent extends FocusTelemetryEvent {
  pieces: number;
  rotations: number;
  score: number;
}

const telemetry = createFocusTelemetry<PuzzleTelemetryEvent>(
  PUZZLE_GAME_ID, PUZZLE_TELEMETRY_VERSION, PUZZLE_STORAGE_KEY,
);

export const initPuzzleTelemetry = telemetry.init;
export const pushPuzzleTelemetry = telemetry.push;
export const readPuzzleRecord = (): FocusRecord<PuzzleTelemetryEvent> => telemetry.read();
export const savePuzzleTelemetry = telemetry.save;

export function makePuzzleEvent(input: {
  type: PuzzleTelemetryEvent['type'];
  config: PuzzleConfig;
  levelIndex: number;
  placed: number;
  rotations: number;
  misses: number;
  elapsedMs?: number;
  accuracy?: number;
}): PuzzleTelemetryEvent {
  const level = input.config.levels[input.levelIndex] ?? input.config.levels[0];
  const elapsedMs = input.elapsedMs ?? 0;
  return {
    type: input.type,
    timestamp: new Date().toISOString(),
    accuracy: input.accuracy ?? puzzleAccuracy(input.placed, level.pieces),
    elapsedMs,
    misses: input.misses,
    pieces: input.placed,
    rotations: input.rotations,
    score: puzzleScore(elapsedMs, input.rotations),
  };
}
