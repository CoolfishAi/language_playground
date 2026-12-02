import {
  adaptLevel, createFocusTelemetry, readBoundedInt, readBoundedNumber, readFlag,
  type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';

export const TRAFFIC_GAME_ID = 'B1';
export const TRAFFIC_TELEMETRY_VERSION = 1;
export const TRAFFIC_STORAGE_KEY = 'tt_b1';
/** Never show more than two No-Go trials in a row, so the child stays engaged. */
export const TRAFFIC_MAX_CONSECUTIVE_NO_GO = 2;

export type TrafficLight = 'green' | 'red';
export type TrafficAction = 'go' | 'stop';
export type TrafficJudgement = 'goHit' | 'goMiss' | 'noGoCorrect' | 'falseAlarm';

export interface TrafficLevel {
  /** Inter-stimulus gap (stimulus off → next light on), 1200→500ms. */
  intervalMs: number;
  /** Share of No-Go trials, 0.20→0.40. */
  noGoRatio: number;
  /** Fixed trial count for this level; round ends when exhausted. */
  trials: number;
  /** Reversed rule (green = stop, red = go); only the last level. */
  reverse: boolean;
}

export interface TrafficTrial {
  id: string;
  index: number;
  light: TrafficLight;
  isNoGo: boolean;
  expectedAction: TrafficAction;
}

export interface TrafficSequence {
  trials: TrafficTrial[];
  reverse: boolean;
  level: TrafficLevel;
}

export interface TrafficTally {
  goTotal: number;
  goHits: number;
  noGoTotal: number;
  noGoHits: number;
}

/** 24→40 trials at 800ms stimulus + 1200→500ms ISI = 48–52s per round. */
export const TRAFFIC_LADDER: TrafficLevel[] = [
  { intervalMs: 1200, noGoRatio: 0.20, trials: 24, reverse: false },
  { intervalMs: 1050, noGoRatio: 0.25, trials: 28, reverse: false },
  { intervalMs: 900, noGoRatio: 0.30, trials: 30, reverse: false },
  { intervalMs: 700, noGoRatio: 0.35, trials: 34, reverse: false },
  { intervalMs: 500, noGoRatio: 0.40, trials: 40, reverse: true },
];

export interface TrafficConfig {
  levels: TrafficLevel[];
  startLevel: number;
  /** Hard ceiling for a round; 0 disables it. */
  timeLimitSec: number;
  /** Response window while a light stays on. */
  stimulusMs: number;
  /** Emergency-brake animation duration. */
  brakeMs: number;
  /** URL ?reverse=1 forces the reversed rule at any level. */
  reverseForced: boolean;
}

export const TRAFFIC_CONFIG: TrafficConfig = {
  levels: TRAFFIC_LADDER.map(level => ({ ...level })),
  startLevel: 0,
  timeLimitSec: 60,
  stimulusMs: 800,
  brakeMs: 350,
  reverseForced: false,
};

/** Reversed rule comes from the last ladder level or the URL override; it is fixed for the whole round. */
export function isReverseActive(level: TrafficLevel, reverseForced = false): boolean {
  return level.reverse || reverseForced;
}

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

/** Build a trial sequence with exact No-Go count, no long No-Go run, and a stable rule. */
export function createTrafficSequence(
  level: TrafficLevel,
  reverseForced = false,
  random: () => number = Math.random,
): TrafficSequence {
  const trials = Math.max(2, Math.floor(level.trials));
  const ratio = clamp(level.noGoRatio, 0, 1);
  // Keep both denominators non-zero so false-alarm and miss rates are always defined.
  const noGoCount = clamp(Math.round(trials * ratio), 1, trials - 1);
  const goCount = trials - noGoCount;

  // Split No-Go trials into groups of at most TRAFFIC_MAX_CONSECUTIVE_NO_GO, then
  // drop each group into a randomly chosen slot between Go trials. Because groups
  // are always separated by at least one Go, the run cap holds by construction.
  const cap = TRAFFIC_MAX_CONSECUTIVE_NO_GO;
  const groupCount = Math.ceil(noGoCount / cap);
  const base = Math.floor(noGoCount / groupCount);
  const extra = noGoCount % groupCount;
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

  const reverse = isReverseActive(level, reverseForced);
  const list: TrafficTrial[] = flags.map((isNoGo, index) => ({
    id: `t${index}`,
    index,
    isNoGo,
    light: reverse ? (isNoGo ? 'green' : 'red') : (isNoGo ? 'red' : 'green'),
    expectedAction: isNoGo ? 'stop' : 'go',
  }));

  return { trials: list, reverse, level: { ...level } };
}

export function parseTrafficConfig(search: string): TrafficConfig {
  const params = new URLSearchParams(search);
  const level = readBoundedInt(params, 'level', TRAFFIC_CONFIG.startLevel, 0, TRAFFIC_LADDER.length - 1);
  const levels = TRAFFIC_LADDER.map(item => ({ ...item }));
  const trials = readBoundedInt(params, 'trials', levels[level].trials, 2, 100);
  const interval = readBoundedInt(params, 'interval', levels[level].intervalMs, 0, 3000);
  const noGoRatio = readBoundedNumber(params, 'nogo', levels[level].noGoRatio, 0, 0.6);
  // Override every level so a fast E2E round still works after adaptive promotion.
  for (const item of levels) {
    if (params.has('trials')) item.trials = trials;
    if (params.has('interval')) item.intervalMs = interval;
    if (params.has('nogo')) item.noGoRatio = noGoRatio;
  }
  return {
    levels,
    startLevel: level,
    timeLimitSec: readBoundedInt(params, 'limit', TRAFFIC_CONFIG.timeLimitSec, 0, 300),
    stimulusMs: readBoundedInt(params, 'stimulus', TRAFFIC_CONFIG.stimulusMs, 0, 5000),
    brakeMs: readBoundedInt(params, 'brake', TRAFFIC_CONFIG.brakeMs, 0, 2000),
    reverseForced: readFlag(params, 'reverse', false),
  };
}

/** Thin wrapper over the shared recent-three-round rule. */
export function adaptTrafficLevel(
  accuracies: readonly number[], currentIndex: number, levelCount: number,
): number {
  return adaptLevel(accuracies, currentIndex, Array.from({ length: levelCount }, (_, index) => index));
}

export function emptyTrafficTally(): TrafficTally {
  return { goTotal: 0, goHits: 0, noGoTotal: 0, noGoHits: 0 };
}

/** False alarms / No-Go trials — the primary impulse-control metric. */
export function falseAlarmRateTraffic(tally: TrafficTally): number {
  return tally.noGoTotal > 0 ? (tally.noGoTotal - tally.noGoHits) / tally.noGoTotal : 0;
}

/** Accuracy feeding the adaptive ladder: 1 − false-alarm rate. */
export function accuracyTraffic(tally: TrafficTally): number {
  return 1 - falseAlarmRateTraffic(tally);
}

/** Missed Go trials / Go trials — displayed but never used for adaptation. */
export function missRateTraffic(tally: TrafficTally): number {
  return tally.goTotal > 0 ? (tally.goTotal - tally.goHits) / tally.goTotal : 0;
}

export function scoreTraffic(tally: TrafficTally): string {
  return `虚警 ${(falseAlarmRateTraffic(tally) * 100).toFixed(0)}% · 漏报 ${(missRateTraffic(tally) * 100).toFixed(0)}%`;
}

/** Score one trial: action=null means the response window timed out. */
export function judgeTraffic(
  tally: TrafficTally,
  trial: TrafficTrial,
  action: TrafficAction | null,
): { tally: TrafficTally; judgement: TrafficJudgement } {
  if (trial.isNoGo) {
    if (action === 'go') {
      return { tally: { ...tally, noGoTotal: tally.noGoTotal + 1 }, judgement: 'falseAlarm' };
    }
    // 'stop' or timeout: successfully inhibited the response.
    return {
      tally: { ...tally, noGoTotal: tally.noGoTotal + 1, noGoHits: tally.noGoHits + 1 },
      judgement: 'noGoCorrect',
    };
  }
  if (action === 'go') {
    return { tally: { ...tally, goTotal: tally.goTotal + 1, goHits: tally.goHits + 1 }, judgement: 'goHit' };
  }
  // 'stop' or timeout on a Go trial counts as a miss.
  return { tally: { ...tally, goTotal: tally.goTotal + 1 }, judgement: 'goMiss' };
}

export interface TrafficTelemetryEvent extends FocusTelemetryEvent {
  falseAlarmRate: number;
  missRate: number;
  goHits: number;
  goTotal: number;
  noGoHits: number;
  noGoTotal: number;
  reverse: boolean;
}

export type TrafficRecord = FocusRecord<TrafficTelemetryEvent>;

export function makeTrafficEvent(
  type: TrafficTelemetryEvent['type'],
  reverse: boolean,
  tally: TrafficTally = emptyTrafficTally(),
  elapsedMs = 0,
  accuracy = accuracyTraffic(tally),
  timestamp = new Date().toISOString(),
): TrafficTelemetryEvent {
  return {
    type, timestamp, accuracy, elapsedMs,
    misses: tally.noGoTotal - tally.noGoHits,
    falseAlarmRate: falseAlarmRateTraffic(tally),
    missRate: missRateTraffic(tally),
    goHits: tally.goHits, goTotal: tally.goTotal,
    noGoHits: tally.noGoHits, noGoTotal: tally.noGoTotal,
    reverse,
  };
}

const telemetry = createFocusTelemetry<TrafficTelemetryEvent>(
  TRAFFIC_GAME_ID, TRAFFIC_TELEMETRY_VERSION, TRAFFIC_STORAGE_KEY,
);

export const initTrafficTelemetry = telemetry.init;
export const pushTrafficTelemetry = telemetry.push;
export const readTrafficRecord = telemetry.read;
export const saveTrafficTelemetry = telemetry.save;
