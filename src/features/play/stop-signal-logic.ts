import {
  adaptLevel, createFocusTelemetry, readBoundedInt, readBoundedNumber,
  type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';

export const STOP_GAME_ID = 'B2';
export const STOP_TELEMETRY_VERSION = 1;
export const STOP_STORAGE_KEY = 'tt_b2';
/** Never show more than two stop trials in a row, so the child stays engaged. */
export const STOP_MAX_CONSECUTIVE = 2;

export type StopAction = 'go' | 'stop';
export type StopJudgement =
  | 'goHit'        // Go trial: child tapped 「冲」 within the response window.
  | 'goMiss'       // Go trial: response window elapsed with no tap.
  | 'stopCorrect'  // Stop trial: X appeared and child held back to the end.
  | 'failedStop'   // Stop trial: child tapped after the X appeared.
  | 'falseStart';  // Stop trial: child tapped before the X appeared.

export interface StopLevel {
  /** Share of stop trials; 0.25 (first) → 0.40 (Go 60%, last). */
  stopRatio: number;
  /** Fixed trial count for this level; round ends when exhausted. */
  trials: number;
  /** Inter-stimulus gap (trial resolved → next Go stimulus), 1200→600ms. */
  isiMs: number;
  /** Go response window; elapsed with no tap = goMiss, 1500→1100ms. */
  goWindowMs: number;
}

export interface StopTrial {
  id: string;
  index: number;
  isStop: boolean;
  expectedAction: StopAction;
  // No SSD field on purpose: the X timing is decided at runtime by the staircase.
}

export interface StopSequence {
  trials: StopTrial[];
  level: StopLevel;
}

export interface StopTally {
  goTotal: number;
  goHits: number;
  stopTotal: number;
  stopHits: number;
  /** RT samples from Go hits only (ms). */
  rtSamples: number[];
  /** Actual SSD samples from stop trials (ms, performance.now delta). */
  ssdSamples: number[];
  /** Tapped before the X appeared. */
  falseStarts: number;
  /** Tapped after the X appeared. */
  failedStops: number;
}

/** 24→40 trials; Go ≈ RT+ISI, stop ≈ SSD+stopWait+ISI → 41–47s per round. */
export const STOP_LADDER: StopLevel[] = [
  { stopRatio: 0.25, trials: 24, isiMs: 1200, goWindowMs: 1500 },
  { stopRatio: 0.30, trials: 28, isiMs: 1050, goWindowMs: 1400 },
  { stopRatio: 0.33, trials: 32, isiMs: 900, goWindowMs: 1300 },
  { stopRatio: 0.36, trials: 36, isiMs: 750, goWindowMs: 1200 },
  { stopRatio: 0.40, trials: 40, isiMs: 600, goWindowMs: 1100 },
];

export interface StopConfig {
  levels: StopLevel[];
  startLevel: number;
  /** Hard ceiling for a round; 0 disables it. */
  timeLimitSec: number;
  /** Initial stop-signal delay. */
  ssdStartMs: number;
  /** 1-up-1-down stair step. */
  ssdStepMs: number;
  ssdMinMs: number;
  ssdMaxMs: number;
  /** Extra window after the X appears, proving the child held back. */
  stopWaitMs: number;
  /** Emergency-brake animation duration. */
  brakeMs: number;
}

export const STOP_CONFIG: StopConfig = {
  levels: STOP_LADDER.map(level => ({ ...level })),
  startLevel: 0,
  timeLimitSec: 60,
  ssdStartMs: 250,
  ssdStepMs: 50,
  ssdMinMs: 50,
  ssdMaxMs: 1000,
  stopWaitMs: 700,
  brakeMs: 350,
};

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

/** Build a trial sequence with exact stop count and no long stop run. */
export function createStopSequence(
  level: StopLevel,
  random: () => number = Math.random,
): StopSequence {
  const trials = Math.max(2, Math.floor(level.trials));
  const ratio = clamp(level.stopRatio, 0, 1);
  // Keep both denominators non-zero so go accuracy and stop rate are always defined.
  const stopCount = clamp(Math.round(trials * ratio), 1, trials - 1);
  const goCount = trials - stopCount;

  // Split stop trials into groups of at most STOP_MAX_CONSECUTIVE, then drop
  // each group into a randomly chosen slot between Go trials. Groups are always
  // separated by at least one Go, so the run cap holds by construction.
  const cap = STOP_MAX_CONSECUTIVE;
  const groupCount = Math.ceil(stopCount / cap);
  const base = Math.floor(stopCount / groupCount);
  const extra = stopCount % groupCount;
  const groups = Array.from({ length: groupCount }, (_, index) => base + (index < extra ? 1 : 0));

  const slots = Array.from({ length: goCount + 1 }, (_, index) => index);
  for (let index = slots.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [slots[index], slots[swap]] = [slots[swap], slots[index]];
  }
  const groupBySlot = new Map<number, number>();
  groups.forEach((size, index) => groupBySlot.set(slots[index], size));

  const flags: boolean[] = [];
  for (let slot = 0; slot <= goCount; slot++) {
    const size = groupBySlot.get(slot) ?? 0;
    for (let index = 0; index < size; index++) flags.push(true);
    if (slot < goCount) flags.push(false);
  }

  const list: StopTrial[] = flags.map((isStop, index) => ({
    id: `t${index}`,
    index,
    isStop,
    expectedAction: isStop ? 'stop' : 'go',
  }));

  return { trials: list, level: { ...level } };
}

export function parseStopConfig(search: string): StopConfig {
  const params = new URLSearchParams(search);
  const level = readBoundedInt(params, 'level', STOP_CONFIG.startLevel, 0, STOP_LADDER.length - 1);
  const levels = STOP_LADDER.map(item => ({ ...item }));
  const trials = readBoundedInt(params, 'trials', levels[level].trials, 2, 100);
  const isi = readBoundedInt(params, 'isi', levels[level].isiMs, 0, 3000);
  const go = readBoundedInt(params, 'go', levels[level].goWindowMs, 0, 5000);
  const stopRatio = readBoundedNumber(params, 'stopratio', levels[level].stopRatio, 0.05, 0.6);
  // Override every level so a fast E2E round still works after adaptive promotion.
  for (const item of levels) {
    if (params.has('trials')) item.trials = trials;
    if (params.has('isi')) item.isiMs = isi;
    if (params.has('go')) item.goWindowMs = go;
    if (params.has('stopratio')) item.stopRatio = stopRatio;
  }
  return {
    levels,
    startLevel: level,
    timeLimitSec: readBoundedInt(params, 'limit', STOP_CONFIG.timeLimitSec, 0, 300),
    ssdStartMs: readBoundedInt(params, 'ssd', STOP_CONFIG.ssdStartMs, 0, 2000),
    ssdStepMs: readBoundedInt(params, 'ssdstep', STOP_CONFIG.ssdStepMs, 0, 500),
    ssdMinMs: readBoundedInt(params, 'ssdmin', STOP_CONFIG.ssdMinMs, 0, 1000),
    ssdMaxMs: readBoundedInt(params, 'ssdmax', STOP_CONFIG.ssdMaxMs, 0, 2000),
    stopWaitMs: readBoundedInt(params, 'stopwait', STOP_CONFIG.stopWaitMs, 0, 3000),
    brakeMs: readBoundedInt(params, 'brake', STOP_CONFIG.brakeMs, 0, 2000),
  };
}

/** Thin wrapper over the shared recent-three-round rule. */
export function adaptStopLevel(
  accuracies: readonly number[], currentIndex: number, levelCount: number,
): number {
  return adaptLevel(accuracies, currentIndex, Array.from({ length: levelCount }, (_, index) => index));
}

export function emptyStopTally(): StopTally {
  return {
    goTotal: 0, goHits: 0, stopTotal: 0, stopHits: 0,
    rtSamples: [], ssdSamples: [], falseStarts: 0, failedStops: 0,
  };
}

/** Primary metric feeding the adaptive ladder: Go hits / Go trials. */
export function accuracyStop(tally: StopTally): number {
  return tally.goTotal > 0 ? tally.goHits / tally.goTotal : 1;
}

/** Display-only: successful inhibitions / stop trials (converges near 0.5). */
export function stopSuccessRate(tally: StopTally): number {
  return tally.stopTotal > 0 ? tally.stopHits / tally.stopTotal : 0;
}

export function averageRT(tally: StopTally): number {
  return tally.rtSamples.length > 0
    ? tally.rtSamples.reduce((sum, value) => sum + value, 0) / tally.rtSamples.length
    : 0;
}

export function averageSSD(tally: StopTally): number {
  return tally.ssdSamples.length > 0
    ? tally.ssdSamples.reduce((sum, value) => sum + value, 0) / tally.ssdSamples.length
    : 0;
}

/**
 * Stop-signal reaction time: mean Go RT − mean SSD.
 * The prompt's "SSD − RT" ordering is a likely typo — it yields a negative value
 * for typical parameters. The academic convention is used here instead.
 */
export function ssrtStop(tally: StopTally): number {
  return averageRT(tally) - averageSSD(tally);
}

/** 1-up-1-down staircase: a correct inhibition makes the X harder (appears later). */
export function nextSSD(currentMs: number, success: boolean, config: StopConfig): number {
  return clamp(
    currentMs + (success ? config.ssdStepMs : -config.ssdStepMs),
    config.ssdMinMs,
    config.ssdMaxMs,
  );
}

export interface StopJudgeInput {
  xShown: boolean;
  timedOut: boolean;
  /** Go-hit reaction time in ms. */
  rtMs?: number;
  /** Actual SSD in ms for a stop trial. */
  ssdMs?: number;
}

/** Score one trial and return the updated tally plus its judgement. */
export function judgeStop(
  tally: StopTally,
  trial: StopTrial,
  input: StopJudgeInput,
): { tally: StopTally; judgement: StopJudgement } {
  if (trial.isStop) {
    const stopTally = {
      ...tally,
      stopTotal: tally.stopTotal + 1,
      ssdSamples: input.ssdMs !== undefined
        ? [...tally.ssdSamples, input.ssdMs]
        : tally.ssdSamples,
    };
    if (!input.timedOut) {
      return {
        tally: {
          ...stopTally,
          failedStops: stopTally.failedStops + (input.xShown ? 1 : 0),
          falseStarts: stopTally.falseStarts + (input.xShown ? 0 : 1),
        },
        judgement: input.xShown ? 'failedStop' : 'falseStart',
      };
    }
    // No tap through the wait window: successfully inhibited.
    return {
      tally: { ...stopTally, stopHits: stopTally.stopHits + 1 },
      judgement: 'stopCorrect',
    };
  }
  if (!input.timedOut) {
    return {
      tally: {
        ...tally,
        goTotal: tally.goTotal + 1,
        goHits: tally.goHits + 1,
        rtSamples: input.rtMs !== undefined
          ? [...tally.rtSamples, input.rtMs]
          : tally.rtSamples,
      },
      judgement: 'goHit',
    };
  }
  return { tally: { ...tally, goTotal: tally.goTotal + 1 }, judgement: 'goMiss' };
}

export function scoreStop(tally: StopTally): string {
  return `Go 命中 ${(accuracyStop(tally) * 100).toFixed(0)}% · 成功抑制 ${(stopSuccessRate(tally) * 100).toFixed(0)}% · SSRT ${ssrtStop(tally).toFixed(0)}ms`;
}

export interface StopTelemetryEvent extends FocusTelemetryEvent {
  stopSuccessRate: number;
  averageRT: number;
  averageSSD: number;
  ssrt: number;
  goHits: number;
  goTotal: number;
  stopHits: number;
  stopTotal: number;
  falseStarts: number;
  failedStops: number;
  /** Current staircase SSD in ms. */
  ssdMs: number;
}

export type StopRecord = FocusRecord<StopTelemetryEvent>;

export function makeStopEvent(
  type: StopTelemetryEvent['type'],
  tally: StopTally = emptyStopTally(),
  elapsedMs = 0,
  ssdMs = STOP_CONFIG.ssdStartMs,
  accuracy = accuracyStop(tally),
  timestamp = new Date().toISOString(),
): StopTelemetryEvent {
  return {
    type, timestamp, accuracy, elapsedMs,
    misses: tally.stopTotal - tally.stopHits,
    stopSuccessRate: stopSuccessRate(tally),
    averageRT: averageRT(tally),
    averageSSD: averageSSD(tally),
    ssrt: ssrtStop(tally),
    goHits: tally.goHits, goTotal: tally.goTotal,
    stopHits: tally.stopHits, stopTotal: tally.stopTotal,
    falseStarts: tally.falseStarts, failedStops: tally.failedStops,
    ssdMs,
  };
}

const telemetry = createFocusTelemetry<StopTelemetryEvent>(
  STOP_GAME_ID, STOP_TELEMETRY_VERSION, STOP_STORAGE_KEY,
);

export const initStopTelemetry = telemetry.init;
export const pushStopTelemetry = telemetry.push;
export const readStopRecord = telemetry.read;
export const saveStopTelemetry = telemetry.save;
