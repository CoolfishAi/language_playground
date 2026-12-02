import {
  adaptLevel, createFocusTelemetry, readBoundedInt, readFlag,
  type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';
import { createSchulteRound } from './logic';

export const AFTERIMAGE_GAME_ID = 'A3';
export const AFTERIMAGE_TELEMETRY_VERSION = 1;
export const AFTERIMAGE_STORAGE_KEY = 'tt_a3';

/** 4 exists only so E2E can finish a round quickly; the product ladder is 5→7. */
const ALL_SIZES = [4, 5, 6, 7] as const;
const LADDER_SIZES = [5, 6, 7] as const;
/** Fade shortens as the board grows: 800ms → 500ms → 200ms. */
const LADDER_FADE_MS = [800, 500, 200] as const;

export interface AfterimageSchulteConfig {
  sizes: number[];
  startSize: number;
  fadeSteps: number[];
  fadeMs: number;
  fadeOverride: boolean;
  grayMode: boolean;
  timeLimitSec: number;
}

export const AFTERIMAGE_SCHULTE_CONFIG: AfterimageSchulteConfig = {
  sizes: [...LADDER_SIZES],
  startSize: 5,
  fadeSteps: [...LADDER_FADE_MS],
  fadeMs: 800,
  fadeOverride: false,
  grayMode: false,
  timeLimitSec: 90,
};

export function parseAfterimageSchulteConfig(search: string): AfterimageSchulteConfig {
  const params = new URLSearchParams(search);
  const requested = Number(params.get('size'));
  const startSize = ALL_SIZES.includes(requested as (typeof ALL_SIZES)[number])
    ? requested : AFTERIMAGE_SCHULTE_CONFIG.startSize;
  const sizes = startSize === 5 ? [...LADDER_SIZES] : ALL_SIZES.filter(value => value >= startSize);
  return {
    sizes,
    startSize,
    fadeSteps: [...LADDER_FADE_MS],
    fadeMs: readBoundedInt(params, 'fade', AFTERIMAGE_SCHULTE_CONFIG.fadeMs, 200, 800),
    fadeOverride: params.has('fade'),
    grayMode: readFlag(params, 'gray', false),
    timeLimitSec: readBoundedInt(params, 'limit', AFTERIMAGE_SCHULTE_CONFIG.timeLimitSec, 0, 300),
  };
}

export function adaptAfterimageLevel(
  accuracies: readonly number[], currentIndex: number, sizes: readonly number[],
): number {
  return adaptLevel(accuracies, currentIndex, sizes);
}

export function boardSizeForLevel(config: AfterimageSchulteConfig, levelIndex: number): number {
  return config.sizes[levelIndex] ?? config.startSize;
}

/** An explicit ?fade= wins; otherwise each level shortens the afterimage. */
export function fadeForLevel(config: AfterimageSchulteConfig, levelIndex: number): number {
  if (config.fadeOverride) return config.fadeMs;
  return config.fadeSteps[levelIndex] ?? config.fadeSteps[config.fadeSteps.length - 1] ?? 200;
}

export function createAfterimageBoard(size: number, random: () => number = Math.random): number[] {
  return createSchulteRound(size, random).values;
}

/** Score = completion seconds + repeat-tap errors; lower is better. */
export function scoreAfterimage(seconds: number, repeats: number): number {
  return seconds + repeats;
}

/** Accuracy feeds the three-round adaptive window; hits and repeats are the attempts. */
export function accuracyAfterimage(hits: number, repeats: number): number {
  const attempts = hits + repeats;
  return attempts > 0 ? hits / attempts : 0;
}

export interface AfterimageTelemetryEvent extends FocusTelemetryEvent {
  size: number;
  repeats: number;
  fadeMs: number;
  grayMode: boolean;
}

export type AfterimageRecord = FocusRecord<AfterimageTelemetryEvent>;

const telemetry = createFocusTelemetry<AfterimageTelemetryEvent>(
  AFTERIMAGE_GAME_ID, AFTERIMAGE_TELEMETRY_VERSION, AFTERIMAGE_STORAGE_KEY,
);

export const initAfterimageTelemetry = telemetry.init;
export const pushAfterimageTelemetry = telemetry.push;
export const readAfterimageRecord = telemetry.read;
export const saveAfterimageRecord = telemetry.save;
