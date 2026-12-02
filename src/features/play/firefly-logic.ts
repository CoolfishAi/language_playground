import {
  adaptLevel, createFocusTelemetry, readBoundedInt, readBoundedNumber, readFlag,
  type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';

export const FIREFLY_GAME_ID = 'B3';
export const FIREFLY_TELEMETRY_VERSION = 1;
export const FIREFLY_STORAGE_KEY = 'tt_b3';
/** Logical fallback field; the component replaces it with the measured rect on mount. */
export const FIREFLY_FIELD = { width: 320, height: 400 } as const;
/** Touch target is 48px; half of it is the firefly radius. */
export const FIREFLY_RADIUS = 24;
/** Max random heading nudge per wander tick (±~29°). */
export const FIREFLY_MAX_WANDER_RAD = 0.5;

export interface FireflyLevel {
  /** px/s; every firefly shares the same speed. */
  speed: number;
  /** Distractor count (3→10); the target is always exactly one. */
  distractors: number;
  /** Halo duration in ms (2000→1200); accuracy is measured only after it. */
  markMs: number;
  /** Grace before a detach counts as a failure (fixed 2000ms in play). */
  detachGraceMs: number;
  /** Interval between random heading nudges (900→500ms). */
  wanderMs: number;
  /** Speed ramp px/s² after the halo; 0 keeps the round deterministic. */
  ramp: number;
  /** Round length in seconds (60/75/90). */
  durationSec: number;
}

export interface Firefly {
  id: string;
  x: number;
  y: number;
  /** px/s; magnitude equals the level speed. */
  vx: number;
  vy: number;
  isTarget: boolean;
  /** Remaining ms until the next heading nudge (staggered per firefly). */
  wanderInMs: number;
}

export interface FireflyBounds {
  width: number;
  height: number;
}

export interface FireflyTally {
  /** Active tracking time after the halo (primary metric numerator). */
  keepMs: number;
  /** Time beyond the detach grace (accumulates as failure). */
  failMs: number;
  /** Grace-period time (counts in the denominator but not as failure). */
  graceMs: number;
  /** Detach episodes that crossed the grace → telemetry.misses. */
  detachCount: number;
}

export interface FireflyDetachState {
  active: boolean;
  elapsedMs: number;
  /** Guards against counting the same episode twice. */
  counted: boolean;
}

export interface FireflyConfig {
  levels: FireflyLevel[];
  startLevel: number;
  field: FireflyBounds;
  radius: number;
  /** Extra tolerance on top of radius when deciding whether a finger still holds the target. */
  grabMargin: number;
  /** E2E only: auto-lock the target. Off in the product. */
  autohold: boolean;
}

export interface FireflyJudgeResult {
  tally: FireflyTally;
  detach: FireflyDetachState;
  /** True on the frame a detach episode first crosses the grace. */
  detachedNow: boolean;
}

/**
 * The prompt's "target count 1→4" is simplified to a single tracked target:
 * young children get frustrated by multi-target MOT (the prompt says so itself).
 * Difficulty instead moves along speed, distractor count and halo duration.
 */
export const FIREFLY_LADDER: FireflyLevel[] = [
  { speed: 60, distractors: 3, markMs: 2000, detachGraceMs: 2000, wanderMs: 900, ramp: 0, durationSec: 60 },
  { speed: 80, distractors: 4, markMs: 1800, detachGraceMs: 2000, wanderMs: 800, ramp: 1, durationSec: 60 },
  { speed: 100, distractors: 5, markMs: 1600, detachGraceMs: 2000, wanderMs: 700, ramp: 2, durationSec: 75 },
  { speed: 120, distractors: 7, markMs: 1400, detachGraceMs: 2000, wanderMs: 600, ramp: 3, durationSec: 75 },
  { speed: 145, distractors: 10, markMs: 1200, detachGraceMs: 2000, wanderMs: 500, ramp: 4, durationSec: 90 },
];

export const FIREFLY_CONFIG: FireflyConfig = {
  levels: FIREFLY_LADDER.map(level => ({ ...level })),
  startLevel: 0,
  field: { ...FIREFLY_FIELD },
  radius: FIREFLY_RADIUS,
  grabMargin: 20,
  autohold: false,
};

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

/** One target (always id 'f0') plus N distractors; all share the same speed. */
export function createFireflies(
  level: FireflyLevel,
  random: () => number = Math.random,
  field: FireflyBounds = FIREFLY_FIELD,
  radius: number = FIREFLY_RADIUS,
): Firefly[] {
  const count = 1 + clamp(Math.round(level.distractors), 0, 40);
  const spanX = Math.max(1, field.width - radius * 2);
  const spanY = Math.max(1, field.height - radius * 2);
  return Array.from({ length: count }, (_, index) => {
    const angle = random() * Math.PI * 2;
    return {
      id: `f${index}`,
      x: radius + random() * spanX,
      y: radius + random() * spanY,
      vx: Math.cos(angle) * level.speed,
      vy: Math.sin(angle) * level.speed,
      isTarget: index === 0,
      wanderInMs: Math.round(level.wanderMs * (0.5 + random() * 0.5)),
    };
  });
}

/**
 * Advance every firefly by dtMs. Pure and random-injectable so the motion is
 * testable. Nudging the heading via cos/sin keeps the speed magnitude constant.
 */
export function moveFireflies(
  fireflies: readonly Firefly[],
  dtMs: number,
  level: FireflyLevel,
  field: FireflyBounds,
  radius: number,
  random: () => number = Math.random,
): Firefly[] {
  const dt = Math.max(0, dtMs) / 1000;
  const maxX = Math.max(radius, field.width - radius);
  const maxY = Math.max(radius, field.height - radius);
  return fireflies.map(firefly => {
    let { vx, vy, wanderInMs } = firefly;
    let x = firefly.x;
    let y = firefly.y;
    if (wanderInMs - dtMs <= 0) {
      const angle = Math.atan2(vy, vx) + (random() * 2 - 1) * FIREFLY_MAX_WANDER_RAD;
      vx = Math.cos(angle) * level.speed;
      vy = Math.sin(angle) * level.speed;
      wanderInMs += Math.max(1, level.wanderMs);
    } else {
      wanderInMs -= dtMs;
    }
    x += vx * dt;
    y += vy * dt;
    if (x < radius) { x = radius; vx = -vx; }
    if (x > maxX) { x = maxX; vx = -vx; }
    if (y < radius) { y = radius; vy = -vy; }
    if (y > maxY) { y = maxY; vy = -vy; }
    return { ...firefly, x, y, vx, vy, wanderInMs };
  });
}

export function parseFireflyConfig(search: string): FireflyConfig {
  const params = new URLSearchParams(search);
  const level = readBoundedInt(params, 'level', FIREFLY_CONFIG.startLevel, 0, FIREFLY_LADDER.length - 1);
  const levels = FIREFLY_LADDER.map(item => ({ ...item }));
  const limit = readBoundedInt(params, 'limit', levels[level].durationSec, 1, 300);
  const mark = readBoundedInt(params, 'mark', levels[level].markMs, 0, 10000);
  const speed = readBoundedInt(params, 'speed', levels[level].speed, 20, 400);
  const distractors = readBoundedInt(params, 'distractors', levels[level].distractors, 0, 40);
  const detach = readBoundedInt(params, 'detach', levels[level].detachGraceMs, 0, 10000);
  const wander = readBoundedInt(params, 'wander', levels[level].wanderMs, 0, 5000);
  const ramp = readBoundedNumber(params, 'ramp', levels[level].ramp, 0, 50);
  // Override every level so a fast E2E round still works after adaptive promotion.
  for (const item of levels) {
    if (params.has('limit')) item.durationSec = limit;
    if (params.has('mark')) item.markMs = mark;
    if (params.has('speed')) item.speed = speed;
    if (params.has('distractors')) item.distractors = distractors;
    if (params.has('detach')) item.detachGraceMs = detach;
    if (params.has('wander')) item.wanderMs = wander;
    if (params.has('ramp')) item.ramp = ramp;
  }
  return {
    levels,
    startLevel: level,
    field: { ...FIREFLY_FIELD },
    radius: FIREFLY_CONFIG.radius,
    grabMargin: readBoundedInt(params, 'grab', FIREFLY_CONFIG.grabMargin, 0, 200),
    autohold: readFlag(params, 'autohold', false),
  };
}

/** Thin wrapper over the shared recent-three-round rule. */
export function adaptFireflyLevel(
  accuracies: readonly number[], currentIndex: number, levelCount: number,
): number {
  return adaptLevel(accuracies, currentIndex, Array.from({ length: levelCount }, (_, index) => index));
}

export function emptyFireflyTally(): FireflyTally {
  return { keepMs: 0, failMs: 0, graceMs: 0, detachCount: 0 };
}

export function emptyDetachState(): FireflyDetachState {
  return { active: false, elapsedMs: 0, counted: false };
}

/** keep / (keep + fail + grace); 1 for an empty round. */
export function keepRateFirefly(tally: FireflyTally): number {
  const total = tally.keepMs + tally.failMs + tally.graceMs;
  return total > 0 ? tally.keepMs / total : 1;
}

/** Primary metric alias, mirroring accuracyStop / accuracyTraffic. */
export const accuracyFirefly = keepRateFirefly;

/**
 * Score one animation frame. Grace time is counted in the denominator but not
 * as failure; only the part beyond detachGraceMs becomes failMs, and each
 * detach episode increments detachCount at most once.
 */
export function judgeFirefly(
  tally: FireflyTally,
  detach: FireflyDetachState,
  holdingTarget: boolean,
  dtMs: number,
  detachGraceMs: number,
): FireflyJudgeResult {
  const dt = Math.max(0, dtMs);
  if (holdingTarget) {
    return {
      tally: { ...tally, keepMs: tally.keepMs + dt },
      detach: emptyDetachState(),
      detachedNow: false,
    };
  }
  const prev = detach.elapsedMs;
  const next = prev + dt;
  const grace = Math.max(0, detachGraceMs);
  const prevGrace = Math.min(prev, grace);
  const nextGrace = Math.min(next, grace);
  const graceDelta = nextGrace - prevGrace;
  const failDelta = (next - nextGrace) - (prev - prevGrace);
  const counted = detach.counted || next > grace;
  return {
    tally: {
      keepMs: tally.keepMs,
      failMs: tally.failMs + failDelta,
      graceMs: tally.graceMs + graceDelta,
      detachCount: tally.detachCount + (counted && !detach.counted ? 1 : 0),
    },
    detach: { active: true, elapsedMs: next, counted },
    detachedNow: counted && !detach.counted,
  };
}

export function scoreFirefly(tally: FireflyTally): string {
  return `保持率 ${(keepRateFirefly(tally) * 100).toFixed(0)}% · 脱离 ${tally.detachCount} 次`;
}

export interface FireflyTelemetryEvent extends FocusTelemetryEvent {
  keepRate: number;
  detachCount: number;
  keepMs: number;
  failMs: number;
  graceMs: number;
  /** 1-based level. */
  level: number;
  durationSec: number;
}

export type FireflyRecord = FocusRecord<FireflyTelemetryEvent>;

export function makeFireflyEvent(
  type: FireflyTelemetryEvent['type'],
  tally: FireflyTally = emptyFireflyTally(),
  elapsedMs = 0,
  level = 1,
  accuracy = keepRateFirefly(tally),
  durationSec = 0,
  timestamp = new Date().toISOString(),
): FireflyTelemetryEvent {
  return {
    type, timestamp, accuracy, elapsedMs,
    misses: tally.detachCount,
    keepRate: keepRateFirefly(tally),
    detachCount: tally.detachCount,
    keepMs: tally.keepMs,
    failMs: tally.failMs,
    graceMs: tally.graceMs,
    level,
    durationSec,
  };
}

const telemetry = createFocusTelemetry<FireflyTelemetryEvent>(
  FIREFLY_GAME_ID, FIREFLY_TELEMETRY_VERSION, FIREFLY_STORAGE_KEY,
);

export const initFireflyTelemetry = telemetry.init;
export const pushFireflyTelemetry = telemetry.push;
export const readFireflyRecord = telemetry.read;
export const saveFireflyTelemetry = telemetry.save;
