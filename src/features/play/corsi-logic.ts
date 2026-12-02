import {
  adaptLevel, createFocusTelemetry, readBoundedInt,
  readFlag, type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';

/** C2 (forward) and C3 (reverse) share the board, generation, judging and telemetry shape. */
export type CorsiDirection = 'forward' | 'reverse';

export interface CorsiLevel {
  /** Sequence length: 3 → 9. */
  span: number;
  /** Total lily pads on the board: 9 → 20. */
  padCount: number;
  /** Gap between two consecutive flashes: 600ms → 320ms. */
  intervalMs: number;
}

/** Small steps; pads grow with span so distractors stay proportional. */
export const CORSI_LADDER: readonly CorsiLevel[] = [
  { span: 3, padCount: 9, intervalMs: 600 },
  { span: 4, padCount: 10, intervalMs: 560 },
  { span: 5, padCount: 12, intervalMs: 520 },
  { span: 6, padCount: 14, intervalMs: 480 },
  { span: 7, padCount: 16, intervalMs: 440 },
  { span: 8, padCount: 18, intervalMs: 380 },
  { span: 9, padCount: 20, intervalMs: 320 },
];

export interface CorsiConfig {
  levels: CorsiLevel[];
  startLevel: number;
  timeLimitSec: number;
  /** Fixed per game; never read from the URL. */
  direction: CorsiDirection;
  /** E2E only: click the whole answer automatically. */
  autosolve: boolean;
  /** E2E only: click a wrong pad first. */
  wrongFirst: boolean;
  /** Lily-pad tones; disabled by E2E. */
  voice: boolean;
}

export function makeCorsiConfig(
  ladder: readonly CorsiLevel[], direction: CorsiDirection, timeLimitSec: number,
): CorsiConfig {
  return {
    levels: ladder.map(level => ({ ...level })),
    startLevel: 0,
    timeLimitSec,
    direction,
    autosolve: false,
    wrongFirst: false,
    voice: true,
  };
}

/**
 * URL overrides apply to every rung so E2E stays deterministic after staircase moves.
 * `direction` is always forced from the caller, never from the query string.
 */
export function parseCorsiConfig(
  search: string, base: CorsiConfig, direction: CorsiDirection,
): CorsiConfig {
  const params = new URLSearchParams(search);
  const level = readBoundedInt(params, 'level', base.startLevel, 0, base.levels.length - 1);
  const levels = base.levels.map(item => ({ ...item }));
  const span = params.has('span') ? readBoundedInt(params, 'span', levels[level].span, 1, 20) : null;
  const pads = params.has('pads') ? readBoundedInt(params, 'pads', levels[level].padCount, 2, 36) : null;
  const interval = params.has('interval')
    ? readBoundedInt(params, 'interval', levels[level].intervalMs, 120, 1200)
    : null;
  for (const item of levels) {
    if (pads !== null) item.padCount = pads;
    if (span !== null) item.span = Math.min(span, pads !== null ? pads : item.padCount);
    if (interval !== null) item.intervalMs = interval;
  }
  return {
    levels,
    startLevel: level,
    timeLimitSec: readBoundedInt(params, 'limit', base.timeLimitSec, 1, 300),
    direction,
    autosolve: readFlag(params, 'autosolve'),
    wrongFirst: readFlag(params, 'wrongfirst'),
    voice: params.has('voice') ? readFlag(params, 'voice') : base.voice,
  };
}

export function adaptCorsiLevel(
  accuracies: readonly number[], currentIndex: number, levelCount: number,
): number {
  return adaptLevel(accuracies, currentIndex, Array.from({ length: levelCount }, (_, index) => index));
}

/** Pad centre in board percentages (0–100), drawn with CSS, no external artwork. */
export interface CorsiPad {
  id: string;
  x: number;
  y: number;
}

const GOLDEN_ANGLE = 2.399963229728653;

/** Sunflower layout keeps pads evenly spaced and non-overlapping at every count. */
export function createCorsiPads(padCount: number, random: () => number = Math.random): CorsiPad[] {
  const count = Math.max(1, Math.round(padCount));
  return Array.from({ length: count }, (_, index) => {
    const radius = 40 * Math.sqrt((index + 0.5) / count);
    const angle = index * GOLDEN_ANGLE;
    const jitterX = (random() - 0.5) * 3;
    const jitterY = (random() - 0.5) * 3;
    return {
      id: `pad-${index}`,
      x: Math.round((50 + radius * Math.cos(angle) + jitterX) * 100) / 100,
      y: Math.round((50 + radius * Math.sin(angle) + jitterY) * 100) / 100,
    };
  });
}

/** Shuffle pads and take `span` unique ids in presentation order. */
export function createCorsiSequence(
  pads: readonly CorsiPad[], span: number, random: () => number = Math.random,
): string[] {
  const pool = pads.map(pad => pad.id);
  for (let index = pool.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [pool[index], pool[swap]] = [pool[swap], pool[index]];
  }
  return pool.slice(0, Math.max(1, Math.min(pool.length, Math.round(span))));
}

/** Forward taps the presentation order; reverse taps it back to front. */
export function corsiAnswer(sequence: readonly string[], direction: CorsiDirection): string[] {
  return direction === 'reverse' ? [...sequence].reverse() : [...sequence];
}

export interface CorsiFlash {
  padId: string;
  atMs: number;
}

export function corsiPresentationPlan(sequence: readonly string[], intervalMs: number): CorsiFlash[] {
  return sequence.map((padId, index) => ({ padId, atMs: index * intervalMs }));
}

export interface CorsiInputResult {
  complete: boolean;
  success: boolean;
  wrongClick: boolean;
}

/** Strict positional check: order matters, so a reversed sequence is not accepted in forward mode. */
export function judgeCorsiInput(
  selected: readonly string[], answer: readonly string[],
): CorsiInputResult {
  const wrongClick = selected.length > answer.length
    || selected.some((id, index) => id !== answer[index]);
  const complete = selected.length === answer.length
    && answer.every((id, index) => selected[index] === id);
  return { complete, success: complete && !wrongClick, wrongClick };
}

export interface CorsiTally {
  attempts: number;
  passed: number;
  wrongClicks: number;
  failedLayers: number;
  streak: number;
  /** Longest correctly reproduced sequence length. */
  breadth: number;
}

export const emptyCorsiTally = (): CorsiTally => ({
  attempts: 0, passed: 0, wrongClicks: 0, failedLayers: 0, streak: 0, breadth: 0,
});

export interface CorsiStep {
  tally: CorsiTally;
  nextIndex: number;
  promoted: boolean;
  demoted: boolean;
}

export function resolveCorsiLayer(
  tally: CorsiTally, levelIndex: number, levelCount: number,
  success: boolean, span: number, wrongClick: boolean,
): CorsiStep {
  const attempts = tally.attempts + 1;
  if (success) {
    return {
      tally: {
        ...tally, attempts, passed: tally.passed + 1,
        streak: tally.streak + 1, breadth: Math.max(tally.breadth, span),
      },
      nextIndex: Math.min(levelCount - 1, levelIndex + 1),
      promoted: levelIndex + 1 < levelCount,
      demoted: false,
    };
  }
  return {
    tally: {
      ...tally, attempts, failedLayers: tally.failedLayers + 1,
      wrongClicks: tally.wrongClicks + (wrongClick ? 1 : 0), streak: 0,
    },
    nextIndex: Math.max(0, levelIndex - 1),
    promoted: false,
    demoted: levelIndex > 0,
  };
}

export function accuracyCorsi(tally: CorsiTally): number {
  return tally.attempts > 0 ? tally.passed / tally.attempts : 0;
}

export function scoreCorsi(tally: CorsiTally): number {
  return Math.min(1, accuracyCorsi(tally) + Math.min(tally.breadth, 9) / 9 * 0.2);
}

export function describeCorsi(tally: CorsiTally): string {
  return `广度 ${tally.breadth} 片 · 正确率 ${(accuracyCorsi(tally) * 100).toFixed(0)}%`;
}

/** Pentatonic steps mapped to Hz; distinct pad tones, no audio files. */
const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];
export function padToneHz(index: number, padCount: number): number {
  if (padCount <= 1) return PENTATONIC[0];
  const step = Math.round(index / (padCount - 1) * (PENTATONIC.length - 1));
  return PENTATONIC[Math.max(0, Math.min(PENTATONIC.length - 1, step))];
}

export interface TonePlayer {
  play(index: number, padCount: number): void;
  close(): void;
}

/** Call inside a user gesture (the start button) so browser autoplay rules are satisfied. */
export function createTonePlayer(enabled: boolean, AudioCtor?: typeof AudioContext): TonePlayer | null {
  if (!enabled || typeof window === 'undefined') return null;
  const Ctor = AudioCtor
    ?? window.AudioContext
    ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    const ctx = new Ctor();
    void ctx.resume().catch(() => {});
    return {
      play(index: number, padCount: number): void {
        try {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = padToneHz(index, padCount);
          gain.gain.setValueAtTime(0.0001, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.24);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.26);
        } catch {
          // Audio must never break the game.
        }
      },
      close(): void { try { void ctx.close().catch(() => {}); } catch { /* ignore */ } },
    };
  } catch {
    return null;
  }
}

export interface CorsiTelemetryEvent extends FocusTelemetryEvent {
  level: number;
  span: number;
  pads: number;
  breadth: number;
  direction: CorsiDirection;
  attempts: number;
  passed: number;
}

export type CorsiRecord = FocusRecord<CorsiTelemetryEvent>;

export interface CorsiEventInput {
  type: CorsiTelemetryEvent['type'];
  config: CorsiConfig;
  levelIndex: number;
  tally?: CorsiTally;
  elapsedMs?: number;
  accuracy?: number;
}

export function makeCorsiEvent(input: CorsiEventInput): CorsiTelemetryEvent {
  const level = input.config.levels[input.levelIndex] ?? input.config.levels[0];
  const tally = input.tally ?? emptyCorsiTally();
  return {
    type: input.type,
    timestamp: new Date().toISOString(),
    accuracy: input.accuracy ?? accuracyCorsi(tally),
    elapsedMs: input.elapsedMs ?? 0,
    misses: tally.wrongClicks + tally.failedLayers,
    level: input.levelIndex + 1,
    span: level.span,
    pads: level.padCount,
    breadth: tally.breadth,
    direction: input.config.direction,
    attempts: tally.attempts,
    passed: tally.passed,
  };
}

export function createCorsiTelemetry(gameId: string, version: number, storageKey: string) {
  return createFocusTelemetry<CorsiTelemetryEvent>(gameId, version, storageKey);
}
