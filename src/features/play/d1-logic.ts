/** D1 色词大作战 · Stroop —— 配置、埋点与自适应。 */

import {
  adaptLevel, createFocusTelemetry, readBoundedInt, readBoundedNumber, readFlag,
  type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';
import {
  STROOP_LADDER, accuracyStroop, type StroopLevel, type StroopTally,
} from './stroop-logic';

export const D1_GAME_ID = 'D1';
export const D1_TELEMETRY_VERSION = 1;
export const D1_STORAGE_KEY = 'tt_d1';

export interface D1Config {
  levels: StroopLevel[];
  startLevel: number;
  timeLimitSec: number;
  /** 色名文字开关，色觉辅助用。 */
  labels: boolean;
  autosolve: boolean;
  wrongFirst: boolean;
}

export const D1_CONFIG: D1Config = {
  levels: STROOP_LADDER.map(level => ({ ...level })),
  startLevel: 0,
  timeLimitSec: 60,
  labels: false,
  autosolve: false,
  wrongFirst: false,
};

/** URL 覆盖所有档位的调色板/不一致比例/选项数，并两两钳制。 */
export function parseD1Config(search: string): D1Config {
  const params = new URLSearchParams(search);
  const startLevel = readBoundedInt(params, 'level', D1_CONFIG.startLevel, 0, STROOP_LADDER.length - 1);
  const timeLimitSec = readBoundedInt(params, 'limit', D1_CONFIG.timeLimitSec, 1, 300);
  const levels = STROOP_LADDER.map(level => ({ ...level }));
  const paletteOverride = params.has('palette')
    ? readBoundedInt(params, 'palette', levels[startLevel].palette, 2, 6) : null;
  const incongruentOverride = params.has('incongruent')
    ? readBoundedNumber(params, 'incongruent', levels[startLevel].incongruent, 0, 1) : null;
  const optionsOverride = params.has('options')
    ? readBoundedInt(params, 'options', levels[startLevel].options, 2, 6) : null;
  for (const level of levels) {
    if (paletteOverride !== null) level.palette = paletteOverride;
    if (incongruentOverride !== null) level.incongruent = incongruentOverride;
    const requestedOptions = optionsOverride ?? level.options;
    level.options = Math.min(level.palette, Math.max(2, requestedOptions));
  }
  return {
    levels,
    startLevel,
    timeLimitSec,
    labels: readFlag(params, 'labels'),
    autosolve: readFlag(params, 'autosolve'),
    wrongFirst: readFlag(params, 'wrongfirst'),
  };
}

export interface D1TelemetryEvent extends FocusTelemetryEvent {
  level: number;
  palette: number;
  options: number;
  incongruent: number;
  trials: number;
}

export function makeD1Event(input: {
  type: D1TelemetryEvent['type'];
  config: D1Config;
  levelIndex: number;
  tally: StroopTally;
  elapsedMs: number;
  accuracy?: number;
}): D1TelemetryEvent {
  const { config, levelIndex, tally, elapsedMs, type, accuracy } = input;
  const level = config.levels[Math.min(levelIndex, config.levels.length - 1)];
  return {
    type,
    timestamp: new Date().toISOString(),
    accuracy: accuracy ?? accuracyStroop(tally),
    elapsedMs,
    misses: tally.misses,
    level: levelIndex + 1,
    palette: level.palette,
    options: level.options,
    incongruent: level.incongruent,
    trials: tally.total,
  };
}

export const d1Telemetry = createFocusTelemetry<D1TelemetryEvent>(
  D1_GAME_ID, D1_TELEMETRY_VERSION, D1_STORAGE_KEY,
);

export function initD1Telemetry(): void {
  d1Telemetry.init();
}

export function pushD1Telemetry(event: D1TelemetryEvent): void {
  d1Telemetry.push(event);
}

export function readD1Record(): FocusRecord<D1TelemetryEvent> {
  return d1Telemetry.read();
}

export function saveD1Telemetry(event: D1TelemetryEvent): FocusRecord<D1TelemetryEvent> {
  return d1Telemetry.save(event);
}

export function adaptD1Level(recentAccuracy: readonly number[], currentIndex: number): number {
  return adaptLevel(recentAccuracy, currentIndex, STROOP_LADDER.map((_, index) => index));
}
