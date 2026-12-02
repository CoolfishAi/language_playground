/** D5 找规律 · 数字接龙 —— 规律族、选项生成、判分与自适应。 */

import {
  adaptLevel, createFocusTelemetry, readBoundedInt, readFlag,
  type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';

export const D5_GAME_ID = 'D5';
export const D5_TELEMETRY_VERSION = 1;
export const D5_STORAGE_KEY = 'tt_d5';

export type D5Family = 'arith' | 'alternate' | 'square' | 'combo';

export interface D5LevelSpec {
  max: number;
  families: readonly D5Family[];
}

/** 按年级扩数域、加规律族：等差 → 交替 → 平方 → 组合。 */
export const D5_LADDER: readonly D5LevelSpec[] = [
  { max: 10, families: ['arith'] },
  { max: 20, families: ['arith', 'alternate'] },
  { max: 50, families: ['arith', 'alternate', 'square'] },
  { max: 100, families: ['arith', 'alternate', 'square', 'combo'] },
  { max: 100, families: ['alternate', 'square', 'combo'] },
];

export interface D5Round {
  index: number;
  family: D5Family;
  terms: number[];
  answer: number;
  options: number[];
}

const clampInt = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, Math.round(value)));

function arith(start: number, step: number): number[] {
  return [0, 1, 2, 3, 4].map(index => start + step * index);
}

function alternate(start: number, first: number, second: number): number[] {
  const terms = [start];
  for (let index = 1; index < 5; index += 1) {
    terms.push(terms[index - 1] + (index % 2 === 1 ? first : second));
  }
  return terms;
}

function square(): number[] {
  return [1, 2, 3, 4, 5].map(value => value * value);
}

function combo(start: number): number[] {
  const terms = [start];
  for (let index = 1; index < 5; index += 1) terms.push(terms[index - 1] * 2 + 1);
  return terms;
}

/** 固定种子取值，保证同种子同题。 */
export function buildD5Round(index: number, spec: D5LevelSpec, seed = 0.42): D5Round {
  const family = spec.families[Math.floor(((index + seed) * 7) % spec.families.length)];
  const maxStep = Math.max(1, Math.floor(spec.max / 5));
  const step = 1 + ((index * 5 + 3) % maxStep);
  const start = 1 + ((index * 3 + 2) % Math.max(1, spec.max - 4 * step));
  let terms: number[];
  let answer: number;
  if (family === 'arith') {
    terms = arith(clampInt(start, 1, spec.max), step).slice(0, 4);
    answer = terms[3] + step;
  } else if (family === 'alternate') {
    const first = 1 + (index % 3);
    const second = first + 1;
    terms = alternate(clampInt(start, 1, Math.max(1, spec.max - 2 * (first + second))), first, second).slice(0, 4);
    answer = terms[3] + second;
  } else if (family === 'square') {
    terms = square().slice(0, 4);
    answer = 25;
  } else {
    terms = combo(clampInt(start, 1, Math.max(2, Math.floor(spec.max / 8))));
    answer = terms[3] * 2 + 1;
  }
  const options = buildOptions(answer, step, spec.max);
  return { index, family, terms, answer, options };
}

/** 四个不重复选项，一定包含正确答案；优先用「答案 ± 差」这类容易混淆的数。 */
export function buildOptions(answer: number, step: number, max: number): number[] {
  const picked: number[] = [answer];
  const offsets = [step, -1, 1, 2, -2, step + 1, step - 1, 3, -3];
  for (const offset of offsets) {
    const candidate = answer + offset;
    if (candidate >= 0 && !picked.includes(candidate)) picked.push(candidate);
    if (picked.length === 4) break;
  }
  let extra = 4;
  while (picked.length < 4 && extra <= max + step + 8) {
    if (!picked.includes(extra)) picked.push(extra);
    extra += 1;
  }
  return picked
    .map((value, position) => ({ value, key: ((value * 3 + position * 5) % 11) + position }))
    .sort((a, b) => a.key - b.key)
    .map(item => item.value);
}

export function judgeD5(round: D5Round, choice: number): boolean {
  return round.answer === choice;
}

export function explainD5(family: D5Family): string {
  if (family === 'arith') return '相邻两个数差一样，是等差规律。';
  if (family === 'alternate') return '加的数一大一小交替出现。';
  if (family === 'square') return '平方数：1×1、2×2、3×3……';
  return '规律是「乘以 2 再加 1」。';
}

export interface D5Config {
  levels: D5LevelSpec[];
  startLevel: number;
  timeLimitSec: number;
  autosolve: boolean;
}

export const D5_CONFIG = { timeLimitSec: 60 } as const;

export function parseD5Config(search: string): D5Config {
  const params = new URLSearchParams(search);
  const levels = D5_LADDER.map(level => ({ ...level, families: [...level.families] }));
  const startLevel = readBoundedInt(params, 'level', 0, 0, levels.length - 1);
  const maxOverride = params.has('max')
    ? readBoundedInt(params, 'max', levels[startLevel].max, 5, 200) : null;
  for (const level of levels) if (maxOverride !== null) level.max = maxOverride;
  return {
    levels,
    startLevel,
    timeLimitSec: readBoundedInt(params, 'limit', D5_CONFIG.timeLimitSec, 20, 300),
    autosolve: readFlag(params, 'autosolve'),
  };
}

export interface D5Sample {
  correct: boolean;
  rtMs: number;
}

export interface D5Tally {
  correct: number;
  total: number;
  misses: number;
  rtMs: number[];
}

export const emptyD5Tally = (): D5Tally => ({ correct: 0, total: 0, misses: 0, rtMs: [] });

export function recordD5Sample(tally: D5Tally, correct: boolean, rtMs: number): D5Tally {
  return {
    correct: tally.correct + (correct ? 1 : 0),
    total: tally.total + 1,
    misses: tally.misses + (correct ? 0 : 1),
    rtMs: [...tally.rtMs, rtMs],
  };
}

export function d5Accuracy(tally: D5Tally): number {
  if (tally.total === 0) return 0;
  return tally.correct / tally.total;
}

export function averageD5Rt(tally: D5Tally): number | null {
  if (tally.rtMs.length === 0) return null;
  return Math.round(tally.rtMs.reduce((sum, value) => sum + value, 0) / tally.rtMs.length);
}

export interface D5TelemetryEvent extends FocusTelemetryEvent {
  level: number;
  trials: number;
  families: string;
  averageRtMs: number | null;
}

export function makeD5Event(input: {
  type: D5TelemetryEvent['type'];
  config: D5Config;
  levelIndex: number;
  tally: D5Tally;
  elapsedMs: number;
  accuracy?: number;
}): D5TelemetryEvent {
  const { config, levelIndex, tally, elapsedMs, type, accuracy } = input;
  const level = config.levels[Math.min(levelIndex, config.levels.length - 1)];
  return {
    type,
    timestamp: new Date().toISOString(),
    accuracy: accuracy ?? d5Accuracy(tally),
    elapsedMs,
    misses: tally.misses,
    level: levelIndex + 1,
    trials: tally.total,
    families: level.families.join('|'),
    averageRtMs: averageD5Rt(tally),
  };
}

export const d5Telemetry = createFocusTelemetry<D5TelemetryEvent>(
  D5_GAME_ID, D5_TELEMETRY_VERSION, D5_STORAGE_KEY,
);

export function initD5Telemetry(): void { d5Telemetry.init(); }
export function pushD5Telemetry(event: D5TelemetryEvent): void { d5Telemetry.push(event); }
export function readD5Record(): FocusRecord<D5TelemetryEvent> { return d5Telemetry.read(); }
export function saveD5Telemetry(event: D5TelemetryEvent): FocusRecord<D5TelemetryEvent> { return d5Telemetry.save(event); }

export function adaptD5Level(recentAccuracy: readonly number[], currentIndex: number): number {
  return adaptLevel(recentAccuracy, currentIndex, D5_LADDER.map((_, index) => index));
}

export function describeD5(averageRtMs: number | null): string {
  if (averageRtMs === null) return '还没答完一题，下一局先找相邻两个数的差';
  if (averageRtMs <= 4000) return '找规律又快又稳，规律族换着来也不怕';
  if (averageRtMs <= 8000) return '想得挺仔细，多练几次速度会更快';
  return '每道题都停下来算，先看差值再看下一步';
}
