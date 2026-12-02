import { createSeededRandom, dateSeed } from './auditory-kit';
import {
  adaptLevel, createFocusTelemetry, readBoundedInt, readFlag,
  type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';

export const NBACK_GAME_ID = 'C5';
export const NBACK_TELEMETRY_VERSION = 1;
export const NBACK_STORAGE_KEY = 'tt_c5';
export const NBACK_GRID = 3;
export const NBACK_POSITIONS = NBACK_GRID * NBACK_GRID;
export const NBACK_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

export interface NbackLevel {
  /** Compare with the trial N steps back: 1 → 3. */
  n: number;
  /** One trial's presentation window. */
  trialMs: number;
  /** Dual stream is opt-in only, gated by the parent switch. */
  dual: boolean;
}

export const NBACK_LADDER: NbackLevel[] = [
  { n: 1, trialMs: 2600, dual: false },
  { n: 1, trialMs: 2200, dual: false },
  { n: 2, trialMs: 2000, dual: false },
  { n: 2, trialMs: 1700, dual: false },
  { n: 3, trialMs: 1500, dual: false },
  { n: 3, trialMs: 1400, dual: true },
];

export interface NbackConfig {
  levels: NbackLevel[];
  startLevel: number;
  timeLimitSec: number;
  /** null means 20 + N trials per stream. */
  trialsOverride: number | null;
  voice: boolean;
  /** Parent/testing switch: `?dual=1`. There is no age field in settings. */
  dualAllowed: boolean;
  autosolve: boolean;
  wrongFirst: boolean;
  seed: string;
}

export const NBACK_CONFIG: NbackConfig = {
  levels: NBACK_LADDER.map(level => ({ ...level })),
  startLevel: 0,
  timeLimitSec: 90,
  trialsOverride: null,
  voice: true,
  dualAllowed: false,
  autosolve: false,
  wrongFirst: false,
  seed: dateSeed(),
};

export function parseNbackConfig(search: string): NbackConfig {
  const params = new URLSearchParams(search);
  const level = readBoundedInt(params, 'level', NBACK_CONFIG.startLevel, 0, NBACK_LADDER.length - 1);
  const levels = NBACK_LADDER.map(item => ({ ...item }));
  const n = params.has('n') ? readBoundedInt(params, 'n', levels[level].n, 1, 3) : null;
  const trialMs = params.has('trialms')
    ? readBoundedInt(params, 'trialms', levels[level].trialMs, 800, 4000)
    : null;
  for (const item of levels) {
    if (n !== null) item.n = n;
    if (trialMs !== null) item.trialMs = trialMs;
  }
  return {
    levels,
    startLevel: level,
    timeLimitSec: readBoundedInt(params, 'limit', NBACK_CONFIG.timeLimitSec, 1, 300),
    trialsOverride: params.has('trials') ? readBoundedInt(params, 'trials', 20 + levels[level].n, 5, 60) : null,
    voice: params.get('voice') !== '0',
    dualAllowed: readFlag(params, 'dual'),
    autosolve: readFlag(params, 'autosolve'),
    wrongFirst: readFlag(params, 'wrongfirst'),
    seed: params.get('seed')?.trim() || `${dateSeed()}-c5`,
  };
}

export function trialCount(config: NbackConfig, level: NbackLevel): number {
  return config.trialsOverride ?? 20 + level.n;
}

export function adaptNbackLevel(
  accuracies: readonly number[], currentIndex: number, levelCount: number,
): number {
  return adaptLevel(accuracies, currentIndex, Array.from({ length: levelCount }, (_, index) => index));
}

export interface NbackTrial {
  index: number;
  /** 0..8 on the 3×3 grid. */
  position: number;
  /** 0..5 index into NBACK_LETTERS. */
  letter: number;
  /** Current trial equals the one N steps back (position stream). */
  posMatch: boolean;
  /** Current trial equals the one N steps back (letter stream). */
  letterMatch: boolean;
}

const MATCH_RATE = 0.3;

/** Deterministic N-back stream: each stream has roughly 30% matches, first N trials are warm-up. */
export function createNbackTrials(n: number, count: number, seed: string): NbackTrial[] {
  const random = createSeededRandom(`${seed}:${n}:${count}`);
  const trials: NbackTrial[] = [];
  const pick = (limit: number): number => Math.floor(random() * limit);
  for (let index = 0; index < count; index++) {
    let position = pick(NBACK_POSITIONS);
    let letter = pick(NBACK_LETTERS.length);
    if (index >= n) {
      const previous = trials[index - n];
      if (random() < MATCH_RATE) position = previous.position;
      else if (position === previous.position) position = (position + 1) % NBACK_POSITIONS;
      if (random() < MATCH_RATE) letter = previous.letter;
      else if (letter === previous.letter) letter = (letter + 1) % NBACK_LETTERS.length;
    }
    trials.push({
      index,
      position,
      letter,
      posMatch: index >= n ? position === trials[index - n].position : false,
      letterMatch: index >= n ? letter === trials[index - n].letter : false,
    });
  }
  return trials;
}

export type NbackStream = 'position' | 'letter';
export type NbackAnswer = 'same' | 'diff';

export function truthFor(trial: NbackTrial, n: number, stream: NbackStream): boolean | null {
  if (trial.index < n) return null;
  return stream === 'position' ? trial.posMatch : trial.letterMatch;
}

export function answerIsCorrect(truth: boolean, answer: NbackAnswer): boolean {
  return truth ? answer === 'same' : answer === 'diff';
}

export interface NbackTally {
  scorable: number;
  correctPos: number;
  wrongPos: number;
  missedPos: number;
  correctLetter: number;
  wrongLetter: number;
  missedLetter: number;
  dual: boolean;
}

export const emptyNbackTally = (dual = false): NbackTally => ({
  scorable: 0,
  correctPos: 0,
  wrongPos: 0,
  missedPos: 0,
  correctLetter: 0,
  wrongLetter: 0,
  missedLetter: 0,
  dual,
});

/** Counts only trials that have been presented; `upto` is an exclusive trial index. */
export function tallyNback(
  trials: readonly NbackTrial[],
  n: number,
  upto: number,
  positionAnswers: readonly (NbackAnswer | null)[],
  letterAnswers: readonly (NbackAnswer | null)[],
  dual: boolean,
): NbackTally {
  const tally = emptyNbackTally(dual);
  const end = Math.min(trials.length, Math.max(0, upto));
  for (let index = n; index < end; index++) {
    const trial = trials[index];
    tally.scorable += 1;
    const pos = positionAnswers[index] ?? null;
    if (pos === null) tally.missedPos += 1;
    else if (answerIsCorrect(trial.posMatch, pos)) tally.correctPos += 1;
    else tally.wrongPos += 1;
    if (!dual) continue;
    const letter = letterAnswers[index] ?? null;
    if (letter === null) tally.missedLetter += 1;
    else if (answerIsCorrect(trial.letterMatch, letter)) tally.correctLetter += 1;
    else tally.wrongLetter += 1;
  }
  return tally;
}

export function positionAccuracy(tally: NbackTally): number {
  return tally.scorable === 0 ? 0 : tally.correctPos / tally.scorable;
}

export function letterAccuracy(tally: NbackTally): number {
  if (!tally.dual || tally.scorable === 0) return 0;
  return tally.correctLetter / tally.scorable;
}

/** Prompt score: mean of each stream's accuracy. */
export function overallAccuracy(tally: NbackTally): number {
  return tally.dual ? (positionAccuracy(tally) + letterAccuracy(tally)) / 2 : positionAccuracy(tally);
}

export function describeNback(tally: NbackTally): string {
  const base = `位置正确率 ${(positionAccuracy(tally) * 100).toFixed(0)}%`;
  return tally.dual
    ? `${base} · 字母正确率 ${(letterAccuracy(tally) * 100).toFixed(0)}% · 综合 ${(overallAccuracy(tally) * 100).toFixed(0)}%`
    : `${base} · 漏答和点错都计入可计分试次`;
}

export interface NbackTelemetryEvent extends FocusTelemetryEvent {
  level: number;
  n: number;
  dual: boolean;
  trials: number;
  presented: number;
  scorable: number;
  correctPos: number;
  correctLetter: number;
  letterAccuracy: number;
}

export type NbackRecord = FocusRecord<NbackTelemetryEvent>;

export interface NbackEventInput {
  type: NbackTelemetryEvent['type'];
  config: NbackConfig;
  levelIndex: number;
  dual: boolean;
  trials: number;
  presented: number;
  tally: NbackTally;
  elapsedMs: number;
  accuracyOverride?: number;
}

export function makeNbackEvent(input: NbackEventInput): NbackTelemetryEvent {
  const level = input.config.levels[input.levelIndex] ?? input.config.levels[0];
  const errors = input.tally.wrongPos + input.tally.missedPos
    + (input.tally.dual ? input.tally.wrongLetter + input.tally.missedLetter : 0);
  return {
    type: input.type,
    timestamp: new Date().toISOString(),
    accuracy: input.accuracyOverride ?? overallAccuracy(input.tally),
    elapsedMs: input.elapsedMs,
    misses: errors,
    level: input.levelIndex + 1,
    n: level.n,
    dual: input.dual,
    trials: input.trials,
    presented: input.presented,
    scorable: input.tally.scorable,
    correctPos: input.tally.correctPos,
    correctLetter: input.tally.correctLetter,
    letterAccuracy: letterAccuracy(input.tally),
  };
}

const telemetry = createFocusTelemetry<NbackTelemetryEvent>(
  NBACK_GAME_ID, NBACK_TELEMETRY_VERSION, NBACK_STORAGE_KEY,
);

export const initNbackTelemetry = telemetry.init;
export const pushNbackTelemetry = telemetry.push;
export const readNbackRecord = telemetry.read;
export const saveNbackTelemetry = telemetry.save;
