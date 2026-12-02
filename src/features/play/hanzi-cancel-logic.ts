import {
  adaptLevel, createFocusTelemetry, readBoundedInt,
  type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';

export const HANZI_GAME_ID = 'A5';
export const HANZI_TELEMETRY_VERSION = 1;
export const HANZI_STORAGE_KEY = 'tt_a5';

export type GradeBand = 'g12' | 'g34' | 'g56';

/** Hand-checked look-alike sets; every character is a common primary-school character. */
export interface HanziPair {
  target: string;
  distractors: string[];
}

export const HANZI_PAIRS: Record<GradeBand, HanziPair[]> = {
  g12: [
    { target: '木', distractors: ['禾', '术', '本'] },
    { target: '人', distractors: ['入', '八', '大'] },
  ],
  g34: [
    { target: '未', distractors: ['末', '木', '体'] },
    { target: '己', distractors: ['已', '巳', '记'] },
  ],
  g56: [
    { target: '辩', distractors: ['辨', '辫', '瓣'] },
    { target: '暮', distractors: ['幕', '墓', '慕'] },
  ],
};

export const GRADE_LABELS: Record<GradeBand, string> = {
  g12: '一、二年级',
  g34: '三、四年级',
  g56: '五、六年级',
};

/** rows×cols ladder: 6×8 → 12×14. Smaller sizes are only for fast E2E. */
const LADDER = [
  { rows: 6, cols: 8 },
  { rows: 8, cols: 10 },
  { rows: 10, cols: 12 },
  { rows: 12, cols: 14 },
] as const;
const ALL = [
  { rows: 4, cols: 5 },
  ...LADDER,
] as const;

export interface HanziCancelConfig {
  levels: { rows: number; cols: number }[];
  startLevel: number;
  grade: GradeBand;
  targetRatio: number;
  timeLimitSec: number;
}

export const HANZI_CANCEL_CONFIG: HanziCancelConfig = {
  levels: LADDER.map(level => ({ ...level })),
  startLevel: 0,
  grade: 'g34',
  targetRatio: 0.25,
  timeLimitSec: 60,
};

function findLevel(rows: number, cols: number): number {
  return ALL.findIndex(level => level.rows === rows && level.cols === cols);
}

export function parseHanziCancelConfig(search: string): HanziCancelConfig {
  const params = new URLSearchParams(search);
  const rows = readBoundedInt(params, 'rows', HANZI_CANCEL_CONFIG.levels[0].rows, 4, 12);
  const cols = readBoundedInt(params, 'cols', HANZI_CANCEL_CONFIG.levels[0].cols, 5, 14);
  const matched = findLevel(rows, cols);
  const gradeParam = params.get('grade');
  const grade: GradeBand = gradeParam === 'g12' || gradeParam === 'g56' ? gradeParam : 'g34';
  const rawRatio = Number(params.get('ratio'));
  const targetRatio = params.has('ratio') && Number.isFinite(rawRatio)
    ? Math.min(0.6, Math.max(0.1, rawRatio)) : HANZI_CANCEL_CONFIG.targetRatio;
  return {
    levels: matched >= 0 ? ALL.slice(matched).map(level => ({ ...level })) : ALL.slice(1).map(level => ({ ...level })),
    startLevel: 0,
    grade,
    targetRatio,
    timeLimitSec: readBoundedInt(params, 'limit', HANZI_CANCEL_CONFIG.timeLimitSec, 0, 300),
  };
}

export function adaptHanziLevel(
  accuracies: readonly number[], currentIndex: number, levelCount: number,
): number {
  return adaptLevel(accuracies, currentIndex, Array.from({ length: levelCount }, (_, index) => index));
}

export interface HanziCell {
  id: string;
  char: string;
  isTarget: boolean;
}

/** Build a rectangular grid from one hand-checked pair; target share is configurable. */
export function createHanziBoard(
  rows: number, cols: number, pair: HanziPair, targetRatio: number,
  random: () => number = Math.random,
): HanziCell[] {
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 2 || cols < 2) {
    throw new Error('Hanzi grid needs at least 2 rows and 2 columns');
  }
  const total = rows * cols;
  const targetCount = Math.min(total, Math.max(1, Math.round(total * targetRatio)));
  const cells: HanziCell[] = [];
  for (let index = 0; index < total; index++) {
    const isTarget = index < targetCount;
    const char = isTarget
      ? pair.target
      : pair.distractors[Math.floor(random() * pair.distractors.length)] ?? pair.distractors[0];
    cells.push({ id: `cell-${index}`, char, isTarget });
  }
  for (let index = cells.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [cells[index], cells[swap]] = [cells[swap], cells[index]];
  }
  return cells;
}

export interface HanziTally { omissions: number; falseAlarms: number; correct: number }

/** Same judging rule as A4: omissions and false alarms are reported separately. */
export function tallyHanzi(board: readonly HanziCell[], marked: readonly string[]): HanziTally {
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

export function scoreHanzi(tally: HanziTally): number {
  return tally.omissions + tally.falseAlarms;
}

export function accuracyHanzi(tally: HanziTally): number {
  const attempts = tally.correct + tally.omissions + tally.falseAlarms;
  return attempts > 0 ? tally.correct / attempts : 0;
}

export interface HanziTelemetryEvent extends FocusTelemetryEvent {
  rows: number;
  cols: number;
  omissions: number;
  falseAlarms: number;
}

export type HanziRecord = FocusRecord<HanziTelemetryEvent>;

const telemetry = createFocusTelemetry<HanziTelemetryEvent>(
  HANZI_GAME_ID, HANZI_TELEMETRY_VERSION, HANZI_STORAGE_KEY,
);

export const initHanziTelemetry = telemetry.init;
export const pushHanziTelemetry = telemetry.push;
export const readHanziRecord = telemetry.read;
export const saveHanziRecord = telemetry.save;
