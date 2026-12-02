/** D2 反转 Stroop · 读字 —— 规则切换、热身与切换代价。 */

import {
  adaptLevel, createFocusTelemetry, readBoundedInt, readBoundedNumber, readFlag,
  type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';
import {
  accuracyStroop, type StroopLevel, type StroopRule, type StroopTally,
} from './stroop-logic';

export const D2_GAME_ID = 'D2';
export const D2_TELEMETRY_VERSION = 1;
export const D2_STORAGE_KEY = 'tt_d2';

/** 切换后的前两个试次不计分。 */
export const D2_WARMUP_TRIALS = 2;
/** 计分后前五个试次算「切换期」，其余算「稳定期」。 */
export const D2_SHIFT_TRIALS = 5;

export type D2Level = StroopLevel;

/** 四档：颜色 4→6，字义干扰 40%→70%。 */
export const D2_LADDER: readonly D2Level[] = [
  { palette: 4, incongruent: 0.4, options: 4 },
  { palette: 4, incongruent: 0.55, options: 4 },
  { palette: 5, incongruent: 0.7, options: 5 },
  { palette: 6, incongruent: 0.7, options: 6 },
];

export interface D2Config {
  levels: D2Level[];
  startLevel: number;
  timeLimitSec: number;
  switchEverySec: number;
  labels: boolean;
  autosolve: boolean;
  wrongFirst: boolean;
}

export const D2_CONFIG: D2Config = {
  levels: D2_LADDER.map(level => ({ ...level })),
  startLevel: 0,
  timeLimitSec: 60,
  switchEverySec: 10,
  labels: false,
  autosolve: false,
  wrongFirst: false,
};

export function parseD2Config(search: string): D2Config {
  const params = new URLSearchParams(search);
  const startLevel = readBoundedInt(params, 'level', D2_CONFIG.startLevel, 0, D2_LADDER.length - 1);
  const levels = D2_LADDER.map(level => ({ ...level }));
  const paletteOverride = params.has('palette')
    ? readBoundedInt(params, 'palette', levels[startLevel].palette, 2, 6) : null;
  const incongruentOverride = params.has('incongruent')
    ? readBoundedNumber(params, 'incongruent', levels[startLevel].incongruent, 0, 1) : null;
  const optionsOverride = params.has('options')
    ? readBoundedInt(params, 'options', levels[startLevel].options, 2, 6) : null;
  for (const level of levels) {
    if (paletteOverride !== null) level.palette = paletteOverride;
    if (incongruentOverride !== null) level.incongruent = incongruentOverride;
    level.options = Math.min(level.palette, Math.max(2, optionsOverride ?? level.options));
  }
  return {
    levels,
    startLevel,
    timeLimitSec: readBoundedInt(params, 'limit', D2_CONFIG.timeLimitSec, 1, 300),
    switchEverySec: readBoundedInt(params, 'switch', D2_CONFIG.switchEverySec, 3, 60),
    labels: readFlag(params, 'labels'),
    autosolve: readFlag(params, 'autosolve'),
    wrongFirst: readFlag(params, 'wrongfirst'),
  };
}

export interface D2Window {
  rule: StroopRule;
  /** 本规则窗口内已作答的试次数，含热身。 */
  answered: number;
  switches: number;
}

export function initialD2Window(): D2Window {
  return { rule: 'ink', answered: 0, switches: 0 };
}

export function toggleD2Rule(window: D2Window): D2Window {
  return { rule: window.rule === 'ink' ? 'meaning' : 'ink', answered: 0, switches: window.switches + 1 };
}

export function registerD2Answer(window: D2Window): D2Window {
  return { ...window, answered: window.answered + 1 };
}

export function isD2Warmup(window: D2Window): boolean {
  return window.answered < D2_WARMUP_TRIALS;
}

/** 热身之后的五个计分试次算切换期，用于切换代价。 */
export function d2TrialKind(window: D2Window): 'switch' | 'repeat' {
  return window.answered < D2_WARMUP_TRIALS + D2_SHIFT_TRIALS ? 'switch' : 'repeat';
}

export function d2RuleAt(switchCount: number): StroopRule {
  return switchCount % 2 === 0 ? 'ink' : 'meaning';
}

/** 已经发生的切换次数（按整段间隔计），页面据此判断是否换规则。 */
export function d2SwitchCount(elapsedMs: number, switchEverySec: number): number {
  if (switchEverySec <= 0) return 0;
  return Math.floor(Math.max(0, elapsedMs) / (switchEverySec * 1000));
}

export function ruleLabel(rule: StroopRule): string {
  return rule === 'ink' ? '看字色' : '看字义';
}

export function ruleHint(rule: StroopRule): string {
  return rule === 'ink' ? '按字的颜色点' : '按字写的意思点';
}

export interface D2TelemetryEvent extends FocusTelemetryEvent {
  level: number;
  palette: number;
  options: number;
  incongruent: number;
  switchEverySec: number;
  switches: number;
  trials: number;
}

export function makeD2Event(input: {
  type: D2TelemetryEvent['type'];
  config: D2Config;
  levelIndex: number;
  tally: StroopTally;
  window: D2Window;
  elapsedMs: number;
  accuracy?: number;
}): D2TelemetryEvent {
  const { config, levelIndex, tally, window, elapsedMs, type, accuracy } = input;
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
    switchEverySec: config.switchEverySec,
    switches: window.switches,
    trials: tally.total,
  };
}

export const d2Telemetry = createFocusTelemetry<D2TelemetryEvent>(
  D2_GAME_ID, D2_TELEMETRY_VERSION, D2_STORAGE_KEY,
);

export function initD2Telemetry(): void {
  d2Telemetry.init();
}

export function pushD2Telemetry(event: D2TelemetryEvent): void {
  d2Telemetry.push(event);
}

export function readD2Record(): FocusRecord<D2TelemetryEvent> {
  return d2Telemetry.read();
}

export function saveD2Telemetry(event: D2TelemetryEvent): FocusRecord<D2TelemetryEvent> {
  return d2Telemetry.save(event);
}

export function adaptD2Level(recentAccuracy: readonly number[], currentIndex: number): number {
  return adaptLevel(recentAccuracy, currentIndex, D2_LADDER.map((_, index) => index));
}
