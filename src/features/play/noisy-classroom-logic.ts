import {
  adaptLevel, createFocusTelemetry, readBoundedInt, readBoundedNumber,
  type FocusTelemetryEvent, type FocusTelemetryType, type FocusRecord,
} from './focus-game-kit';
import {
  accuracyStroke, createStrokeBoard, scoreStroke, tallyStroke,
  type StrokeCell, type StrokeTally,
} from './stroke-cancel-logic';

export const CLASSROOM_GAME_ID = 'B4';
export const CLASSROOM_TELEMETRY_VERSION = 1;
export const CLASSROOM_STORAGE_KEY = 'tt_b4';

export type ClassroomSimilarity = 'low' | 'medium' | 'high';

/** Look-alike pools; high similarity uses the four digits most often confused with 8. */
export const CLASSROOM_SIMILARITY_DIGITS: Record<ClassroomSimilarity, readonly number[]> = {
  low: [1, 2, 4, 7],
  medium: [0, 3, 5, 6],
  high: [6, 9, 0, 3],
};

export const SIMILARITIES: readonly ClassroomSimilarity[] = ['low', 'medium', 'high'];

export interface ClassroomLevel {
  /** Number of drifting background figures: 2 → 6 → 12. */
  distractors: number;
  similarity: ClassroomSimilarity;
}

/** Prompt ladder: distractor count 2/6/12 paired with rising visual similarity. */
export const CLASSROOM_LEVELS: ClassroomLevel[] = [
  { distractors: 2, similarity: 'low' },
  { distractors: 6, similarity: 'medium' },
  { distractors: 12, similarity: 'high' },
];

export interface ClassroomConfig {
  size: number;
  target: number;
  targetRatio: number;
  timeLimitSec: number;
  levels: ClassroomLevel[];
  startLevel: number;
  /** Product default is off; enabling always requires an in-page confirmation. */
  noise: boolean;
}

export const CLASSROOM_CONFIG: ClassroomConfig = {
  size: 8,
  target: 8,
  targetRatio: 0.25,
  timeLimitSec: 60,
  levels: CLASSROOM_LEVELS.map(level => ({ ...level })),
  startLevel: 0,
  noise: false,
};

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

/**
 * URL overrides for testing and parent tuning. Noise is deliberately excluded:
 * sound must be enabled by a person on the page and confirmed a second time.
 */
export function parseClassroomConfig(search: string): ClassroomConfig {
  const params = new URLSearchParams(search);
  const startLevel = readBoundedInt(params, 'level', CLASSROOM_CONFIG.startLevel, 0, CLASSROOM_LEVELS.length - 1);
  const rawSimilarity = params.get('similarity');
  const similarity = SIMILARITIES.find(item => item === rawSimilarity);
  const requestedDistractors = params.has('distractors')
    ? readBoundedInt(params, 'distractors', CLASSROOM_LEVELS[0].distractors, 0, 20)
    : null;
  const levels = CLASSROOM_LEVELS.map(level => ({
    distractors: requestedDistractors ?? level.distractors,
    similarity: similarity ?? level.similarity,
  }));
  return {
    size: readBoundedInt(params, 'size', CLASSROOM_CONFIG.size, 6, 14),
    target: CLASSROOM_CONFIG.target,
    targetRatio: readBoundedNumber(params, 'ratio', CLASSROOM_CONFIG.targetRatio, 0.1, 0.6),
    timeLimitSec: readBoundedInt(params, 'limit', CLASSROOM_CONFIG.timeLimitSec, 0, 300),
    levels,
    startLevel,
    noise: CLASSROOM_CONFIG.noise,
  };
}

export function adaptClassroomLevel(
  accuracies: readonly number[], currentIndex: number, levelCount: number,
): number {
  return adaptLevel(accuracies, currentIndex, Array.from({ length: levelCount }, (_, index) => index));
}

export type ClassroomCell = StrokeCell;
export type ClassroomTally = StrokeTally;

/** Same cancellation task as A4; the distractor pool follows the current similarity. */
export function createClassroomBoard(
  config: ClassroomConfig,
  levelIndex = config.startLevel,
  random: () => number = Math.random,
): ClassroomCell[] {
  const level = config.levels[levelIndex] ?? config.levels[0];
  const digits = CLASSROOM_SIMILARITY_DIGITS[level.similarity];
  return createStrokeBoard(config.size, config.target, digits, config.targetRatio, random);
}

export interface FloatingDistractor {
  id: string;
  digit: number;
  /** Percentage of the stage width/height, kept inline so CSS can animate from it. */
  x: number;
  y: number;
  durationMs: number;
  delayMs: number;
}

/** Decorative drifting figures; pointer events are disabled in the component. */
export function createFloatingDistractors(
  level: ClassroomLevel,
  random: () => number = Math.random,
): FloatingDistractor[] {
  const digits = CLASSROOM_SIMILARITY_DIGITS[level.similarity];
  const count = clamp(Math.round(level.distractors), 0, 20);
  return Array.from({ length: count }, (_, index) => ({
    id: `float-${index}`,
    digit: digits[Math.floor(random() * digits.length)] ?? digits[0],
    x: Math.round(4 + random() * 88),
    y: Math.round(6 + random() * 84),
    durationMs: Math.round(4200 + random() * 3200),
    delayMs: -Math.round(random() * 4000),
  }));
}

export const tallyClassroom = tallyStroke;
export const accuracyClassroom = accuracyStroke;

/** Lower is better; both omissions and false alarms count. */
export function scoreClassroom(tally: ClassroomTally): number {
  return scoreStroke(tally);
}

export interface ClassroomTelemetryEvent extends FocusTelemetryEvent {
  size: number;
  level: number;
  distractors: number;
  similarity: ClassroomSimilarity;
  omissions: number;
  falseAlarms: number;
  noise: boolean;
}

export type ClassroomRecord = FocusRecord<ClassroomTelemetryEvent>;

export interface ClassroomEventInput {
  type: FocusTelemetryType;
  config: ClassroomConfig;
  levelIndex: number;
  elapsedMs?: number;
  accuracy?: number;
  tally?: ClassroomTally;
  noise?: boolean;
}

export function makeClassroomEvent(input: ClassroomEventInput): ClassroomTelemetryEvent {
  const level = input.config.levels[input.levelIndex] ?? input.config.levels[0];
  const tally = input.tally ?? { omissions: 0, falseAlarms: 0, correct: 0 };
  return {
    type: input.type,
    timestamp: new Date().toISOString(),
    accuracy: input.accuracy ?? accuracyClassroom(tally),
    elapsedMs: input.elapsedMs ?? 0,
    misses: tally.omissions + tally.falseAlarms,
    size: input.config.size,
    level: input.levelIndex + 1,
    distractors: level.distractors,
    similarity: level.similarity,
    omissions: tally.omissions,
    falseAlarms: tally.falseAlarms,
    noise: input.noise ?? false,
  };
}

const telemetry = createFocusTelemetry<ClassroomTelemetryEvent>(
  CLASSROOM_GAME_ID, CLASSROOM_TELEMETRY_VERSION, CLASSROOM_STORAGE_KEY,
);

export const initClassroomTelemetry = telemetry.init;
export const pushClassroomTelemetry = telemetry.push;
export const readClassroomRecord = telemetry.read;
export const saveClassroomTelemetry = telemetry.save;
