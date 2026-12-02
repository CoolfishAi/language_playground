import {
  adaptLevel, createFocusTelemetry, readBoundedInt, readBoundedNumber,
  type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';

export const CATCH_GAME_ID = 'B5';
export const CATCH_TELEMETRY_VERSION = 1;
export const CATCH_STORAGE_KEY = 'tt_b5';
/** Logical fallback field; the component replaces it with the measured rect on mount. */
export const CATCH_FIELD = { width: 320, height: 420 } as const;

export interface CatchBallBounds {
  width: number;
  height: number;
}

export interface CatchBallLevel {
  /** Multiplier on CONFIG.baseSpeed. */
  speedMul: number;
  radius: number;
  balls: number;
  durationSec: number;
}

/** Prompt ladder: speed 1.0 → 2.5, shrinking radius, double ball at the top. */
export const CATCH_LADDER: CatchBallLevel[] = [
  { speedMul: 1, radius: 26, balls: 1, durationSec: 60 },
  { speedMul: 1.6, radius: 22, balls: 1, durationSec: 60 },
  { speedMul: 2.5, radius: 18, balls: 2, durationSec: 60 },
];

export interface CatchBallConfig {
  levels: CatchBallLevel[];
  startLevel: number;
  baseSpeed: number;
  paddleWidth: number;
  paddleHeight: number;
  boostEvery: number;
  speedStep: number;
  radiusStep: number;
  maxMisses: number;
  field: CatchBallBounds;
  /** E2E only: auto-position the paddle under each ball. */
  autocatch: boolean;
  /** E2E only: deliberately park the paddle away from each ball. */
  automiss: boolean;
}

export const CATCH_CONFIG: CatchBallConfig = {
  levels: CATCH_LADDER.map(level => ({ ...level })),
  startLevel: 0,
  baseSpeed: 180,
  paddleWidth: 96,
  paddleHeight: 18,
  boostEvery: 5,
  speedStep: 0.1,
  radiusStep: 0.05,
  maxMisses: 3,
  field: { ...CATCH_FIELD },
  autocatch: false,
  automiss: false,
};

export function parseCatchBallConfig(search: string): CatchBallConfig {
  const params = new URLSearchParams(search);
  const level = readBoundedInt(params, 'level', CATCH_CONFIG.startLevel, 0, CATCH_LADDER.length - 1);
  const levels = CATCH_LADDER.map(item => ({ ...item }));
  const limit = readBoundedInt(params, 'limit', levels[level].durationSec, 1, 300);
  const speedMul = readBoundedNumber(params, 'speed', levels[level].speedMul, 0.5, 4);
  const radius = readBoundedInt(params, 'radius', levels[level].radius, 10, 60);
  const balls = readBoundedInt(params, 'balls', levels[level].balls, 1, 4);
  // Override every level so E2E stays deterministic after adaptive promotion.
  for (const item of levels) {
    if (params.has('limit')) item.durationSec = limit;
    if (params.has('speed')) item.speedMul = speedMul;
    if (params.has('radius')) item.radius = radius;
    if (params.has('balls')) item.balls = balls;
  }
  return {
    levels,
    startLevel: level,
    baseSpeed: readBoundedInt(params, 'base', CATCH_CONFIG.baseSpeed, 60, 600),
    paddleWidth: readBoundedInt(params, 'paddle', CATCH_CONFIG.paddleWidth, 48, 240),
    paddleHeight: CATCH_CONFIG.paddleHeight,
    boostEvery: readBoundedInt(params, 'boost', CATCH_CONFIG.boostEvery, 1, 20),
    speedStep: readBoundedNumber(params, 'step', CATCH_CONFIG.speedStep, 0, 1),
    radiusStep: readBoundedNumber(params, 'shrink', CATCH_CONFIG.radiusStep, 0, 0.5),
    maxMisses: readBoundedInt(params, 'maxmiss', CATCH_CONFIG.maxMisses, 1, 20),
    field: { ...CATCH_FIELD },
    autocatch: params.get('autocatch') === '1',
    automiss: params.get('automiss') === '1',
  };
}

export function adaptCatchBallLevel(
  accuracies: readonly number[], currentIndex: number, levelCount: number,
): number {
  return adaptLevel(accuracies, currentIndex, Array.from({ length: levelCount }, (_, index) => index));
}

export interface CatchBall {
  id: string;
  x: number;
  y: number;
  vx: number;
  speed: number;
  radius: number;
}

export interface BallSpawn {
  speed: number;
  radius: number;
}

/** Spawn above the field with a small horizontal drift; index is caller-owned. */
export function createCatchBall(
  spawn: BallSpawn, index: number, field: CatchBallBounds,
  random: () => number = Math.random,
): CatchBall {
  const radius = spawn.radius;
  const span = Math.max(1, field.width - radius * 2);
  return {
    id: `ball-${index}`,
    x: radius + random() * span,
    y: -radius,
    vx: (random() * 2 - 1) * spawn.speed * 0.16,
    speed: spawn.speed,
    radius,
  };
}

/** Advance falling balls; side walls reflect the drift, bottom is handled by the caller. */
export function moveCatchBalls(
  balls: readonly CatchBall[], dtMs: number, config: CatchBallConfig, field: CatchBallBounds,
): CatchBall[] {
  const dt = Math.max(0, dtMs) / 1000;
  return balls.map(ball => {
    let x = ball.x + ball.vx * dt;
    let vx = ball.vx;
    if (x < ball.radius) { x = ball.radius; vx = Math.abs(vx); }
    if (x > field.width - ball.radius) { x = field.width - ball.radius; vx = -Math.abs(vx); }
    return { ...ball, x, y: ball.y + ball.speed * dt, vx };
  });
}

/** A ball is caught once it reaches the paddle line and overlaps the paddle. */
export function judgeCatchBall(
  ball: CatchBall, paddleCenterX: number, config: CatchBallConfig, field: CatchBallBounds,
): boolean {
  const reachedLine = ball.y + ball.radius >= field.height - config.paddleHeight - 6;
  const overlap = Math.abs(ball.x - paddleCenterX) <= config.paddleWidth / 2 + ball.radius * 0.5;
  return reachedLine && overlap;
}

export interface CatchBoost {
  speed: number;
  radius: number;
}

/** Every N catches: +10% speed, −5% radius, clamped. */
export function boostAfterCatch(
  catches: number, current: CatchBoost, config: CatchBallConfig,
): CatchBoost {
  if (catches <= 0 || catches % config.boostEvery !== 0) return { ...current };
  return {
    speed: Math.min(config.baseSpeed * 4, current.speed * (1 + config.speedStep)),
    radius: Math.max(10, current.radius * (1 - config.radiusStep)),
  };
}

export interface CatchTally {
  catches: number;
  misses: number;
  streak: number;
  bestStreak: number;
}

export const emptyCatchTally = (): CatchTally => ({
  catches: 0, misses: 0, streak: 0, bestStreak: 0,
});

export function registerCatch(tally: CatchTally, caught: boolean): CatchTally {
  if (caught) {
    const streak = tally.streak + 1;
    return {
      catches: tally.catches + 1,
      misses: tally.misses,
      streak,
      bestStreak: Math.max(tally.bestStreak, streak),
    };
  }
  return { ...tally, misses: tally.misses + 1, streak: 0 };
}

/** Primary metric for the adaptive window: caught / (caught + missed). */
export function accuracyCatch(tally: CatchTally): number {
  const total = tally.catches + tally.misses;
  return total > 0 ? tally.catches / total : 0;
}

/** Prompt's score = catch rate plus best streak; streak contribution caps at 0.2. */
export function scoreCatch(tally: CatchTally): number {
  const streakBonus = Math.min(tally.bestStreak, 20) / 20 * 0.2;
  return Math.min(1, accuracyCatch(tally) + streakBonus);
}

export function describeCatch(tally: CatchTally): string {
  return `接球率 ${(accuracyCatch(tally) * 100).toFixed(0)}% · 最长连击 ${tally.bestStreak}`;
}

export interface CatchBallTelemetryEvent extends FocusTelemetryEvent {
  level: number;
  catches: number;
  misses: number;
  bestStreak: number;
  speed: number;
  radius: number;
  balls: number;
}

export type CatchBallRecord = FocusRecord<CatchBallTelemetryEvent>;

export interface CatchEventInput {
  type: CatchBallTelemetryEvent['type'];
  config: CatchBallConfig;
  levelIndex: number;
  tally?: CatchTally;
  elapsedMs?: number;
  accuracy?: number;
  speed: number;
  radius: number;
}

export function makeCatchBallEvent(input: CatchEventInput): CatchBallTelemetryEvent {
  const level = input.config.levels[input.levelIndex] ?? input.config.levels[0];
  const tally = input.tally ?? emptyCatchTally();
  return {
    type: input.type,
    timestamp: new Date().toISOString(),
    accuracy: input.accuracy ?? accuracyCatch(tally),
    elapsedMs: input.elapsedMs ?? 0,
    misses: tally.misses,
    level: input.levelIndex + 1,
    catches: tally.catches,
    bestStreak: tally.bestStreak,
    speed: Math.round(input.speed),
    radius: Math.round(input.radius),
    balls: level.balls,
  };
}

const telemetry = createFocusTelemetry<CatchBallTelemetryEvent>(
  CATCH_GAME_ID, CATCH_TELEMETRY_VERSION, CATCH_STORAGE_KEY,
);

export const initCatchBallTelemetry = telemetry.init;
export const pushCatchBallTelemetry = telemetry.push;
export const readCatchBallRecord = telemetry.read;
export const saveCatchBallTelemetry = telemetry.save;
