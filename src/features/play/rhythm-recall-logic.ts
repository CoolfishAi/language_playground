import {
  adaptLevel, createFocusTelemetry, readBoundedInt, readFlag,
  type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';
import { createSeededRandom, dateSeed } from './auditory-kit';

export const E4_GAME_ID = 'E4';
export const E4_TELEMETRY_VERSION = 1;
export const E4_STORAGE_KEY = 'tt_e4';

export interface RhythmLevel {
  beats: number;
  intervalMs: number;
  meter: 2 | 3 | 4;
  /** Level 4 adds one off-beat grouping; others are steady pulses. */
  syncopated: boolean;
}

export const RHYTHM_LADDER: readonly RhythmLevel[] = [
  { beats: 4, intervalMs: 460, meter: 2, syncopated: false },
  { beats: 6, intervalMs: 390, meter: 3, syncopated: false },
  { beats: 9, intervalMs: 330, meter: 4, syncopated: false },
  { beats: 12, intervalMs: 270, meter: 4, syncopated: true },
];

export interface RhythmConfig {
  levels: RhythmLevel[];
  startLevel: number;
  rounds: number;
  seconds: number;
  toleranceMs: number;
  calibrate: boolean;
  latencyMs: number;
  mute: boolean;
  autotap: boolean;
  seed: string;
}

export const RHYTHM_CONFIG: RhythmConfig = {
  levels: RHYTHM_LADDER.map(level => ({ ...level })),
  startLevel: 0,
  rounds: 4,
  seconds: 45,
  toleranceMs: 120,
  calibrate: true,
  latencyMs: 0,
  mute: false,
  autotap: false,
  seed: '',
};

export function parseRhythmConfig(search: string): RhythmConfig {
  const params = new URLSearchParams(search);
  const levels = RHYTHM_LADDER.map(level => ({ ...level }));
  const level = readBoundedInt(params, 'level', 0, 0, levels.length - 1);
  const beats = params.has('beats') ? readBoundedInt(params, 'beats', levels[level].beats, 1, 20) : null;
  const interval = params.has('interval')
    ? readBoundedInt(params, 'interval', levels[level].intervalMs, 120, 900) : null;
  for (const item of levels) {
    if (beats !== null) item.beats = beats;
    if (interval !== null) item.intervalMs = interval;
  }
  const seconds = params.has('seconds')
    ? readBoundedInt(params, 'seconds', 45, 1, 180)
    : params.has('limit') ? readBoundedInt(params, 'limit', 45, 1, 180) : 45;
  return {
    levels,
    startLevel: level,
    rounds: readBoundedInt(params, 'rounds', 4, 1, 6),
    seconds,
    toleranceMs: readBoundedInt(params, 'tolerance', 120, 40, 300),
    calibrate: !params.has('calibrate') || readFlag(params, 'calibrate', true),
    latencyMs: params.has('latency') ? readBoundedInt(params, 'latency', 0, 0, 250) : 0,
    mute: readFlag(params, 'mute'),
    autotap: readFlag(params, 'autotap'),
    seed: params.get('seed') || `${dateSeed()}e4`,
  };
}

export function adaptRhythmLevel(
  accuracies: readonly number[], currentIndex: number, levelCount: number,
): number {
  return adaptLevel(accuracies, currentIndex, Array.from({ length: levelCount }, (_, index) => index));
}

export interface RhythmPattern {
  onsetsMs: number[];
  accents: boolean[];
  intervalMs: number;
  meter: number;
  beats: number;
  lengthMs: number;
}

/** Onsets are on the audition grid; accents mark the first beat of each bar. */
export function createRhythm(level: RhythmLevel, seed = 'rhythm'): RhythmPattern {
  const jitter = createSeededRandom(seed);
  const onsets: number[] = [];
  for (let index = 0; index < level.beats; index += 1) {
    const regular = index * level.intervalMs;
    const syncopation = level.syncopated && index % 4 === 3 ? level.intervalMs * 0.35 : 0;
    onsets.push(Math.round(regular + syncopation + (jitter() - 0.5) * 16));
  }
  const sorted = onsets.sort((a, b) => a - b);
  return {
    onsetsMs: sorted,
    accents: sorted.map((_, index) => index % level.meter === 0),
    intervalMs: level.intervalMs,
    meter: level.meter,
    beats: level.beats,
    lengthMs: (sorted.at(-1) ?? 0) + level.intervalMs,
  };
}

/** Each round is one rung longer/faster until the ladder top. */
export function roundLevelIndices(
  startIndex: number, rounds: number, levelCount: number,
): number[] {
  return Array.from({ length: Math.max(1, rounds) }, (_, index) =>
    Math.min(levelCount - 1, Math.max(0, startIndex + index)));
}

export function expectedTapTimes(pattern: RhythmPattern, startTimeSec: number): number[] {
  return pattern.onsetsMs.map(onset => startTimeSec + onset / 1000);
}

/** Median tap offset, clamped so a fidgety warm-up cannot skew the whole game. */
export function estimateLatency(taps: readonly number[], expected: readonly number[]): number {
  if (taps.length === 0 || expected.length === 0) return 0;
  const pairs = Math.min(taps.length, expected.length);
  const offsets: number[] = [];
  for (let index = 0; index < pairs; index += 1) {
    offsets.push((taps[index] - expected[index]) * 1000);
  }
  offsets.sort((a, b) => a - b);
  const median = offsets[Math.floor(offsets.length / 2)];
  return Math.max(0, Math.min(250, Math.round(median)));
}

export interface RhythmJudgement {
  hits: number;
  hitRate: number;
  longestStreak: number;
  extraTaps: number;
  matched: boolean[];
  score: number;
}

/** Greedy nearest-tap matching; an extra tap cannot satisfy a later beat. */
export function judgeRhythm(
  expected: readonly number[], taps: readonly number[], toleranceMs: number, latencyMs = 0,
): RhythmJudgement {
  const adjusted = taps.map(tap => tap - latencyMs / 1000);
  const used = new Array(adjusted.length).fill(false);
  const matched = expected.map(() => false);
  for (let beatIndex = 0; beatIndex < expected.length; beatIndex += 1) {
    const target = expected[beatIndex];
    let bestIndex = -1;
    let bestError = Infinity;
    for (let tapIndex = 0; tapIndex < adjusted.length; tapIndex += 1) {
      if (used[tapIndex]) continue;
      const error = Math.abs(adjusted[tapIndex] - target);
      if (error < bestError) { bestError = error; bestIndex = tapIndex; }
    }
    if (bestIndex >= 0 && bestError * 1000 <= toleranceMs) {
      used[bestIndex] = true;
      matched[beatIndex] = true;
    }
  }
  const hits = matched.filter(Boolean).length;
  let longestStreak = 0;
  let current = 0;
  for (const hit of matched) {
    current = hit ? current + 1 : 0;
    longestStreak = Math.max(longestStreak, current);
  }
  const extraTaps = used.filter(value => !value).length;
  const hitRate = expected.length > 0 ? hits / expected.length : 0;
  return {
    hits,
    hitRate,
    longestStreak,
    extraTaps,
    matched,
    score: Math.round(hitRate * 100) + longestStreak,
  };
}

export function encouragementForRhythm(hitRate: number): string {
  if (hitRate >= 0.9) return '节奏跟得又准又稳，像小鼓手一样！';
  if (hitRate >= 0.7) return '大部分拍点都跟上了，下一次会更稳。';
  return '先听完两遍，在心里数拍子，再跟着拍。';
}

export interface RhythmRecord extends FocusTelemetryEvent {
  hits: number;
  beats: number;
  hitRate: number;
  longestStreak: number;
  extraTaps: number;
  score: number;
}

const telemetry = createFocusTelemetry<RhythmRecord>(
  E4_GAME_ID, E4_TELEMETRY_VERSION, E4_STORAGE_KEY,
);

export const initRhythmTelemetry = telemetry.init;
export const pushRhythmTelemetry = telemetry.push;
export const readRhythmRecord = (): FocusRecord<RhythmRecord> => telemetry.read();
export const saveRhythmTelemetry = telemetry.save;

export function makeRhythmEvent(input: {
  type: RhythmRecord['type'];
  levelIndex: number;
  judgement: RhythmJudgement;
  elapsedMs: number;
}): RhythmRecord {
  return {
    type: input.type,
    timestamp: new Date().toISOString(),
    accuracy: input.judgement.hitRate,
    elapsedMs: input.elapsedMs,
    misses: input.judgement.extraTaps,
    hits: input.judgement.hits,
    beats: input.judgement.matched.length,
    hitRate: input.judgement.hitRate,
    longestStreak: input.judgement.longestStreak,
    extraTaps: input.judgement.extraTaps,
    score: input.judgement.score,
  };
}
