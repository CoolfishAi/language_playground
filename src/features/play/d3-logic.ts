/** D3 颜色 / 形状裁判 —— 规则、切换代价、配置与自适应。 */

import {
  adaptLevel, createFocusTelemetry, readBoundedInt, readFlag,
  type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';

export const D3_GAME_ID = 'D3';
export const D3_TELEMETRY_VERSION = 1;
export const D3_STORAGE_KEY = 'tt_d3';

export type D3Dimension = 'color' | 'shape' | 'size';
export type D3Color = 'red' | 'blue' | 'yellow';
export type D3Shape = 'circle' | 'star' | 'square' | 'triangle';
export type D3Size = 'big' | 'small';
export type D3BinId = 'red' | 'blue' | 'circle' | 'star' | 'big' | 'small';

export interface D3LevelSpec {
  dimensions: readonly D3Dimension[];
  switchEvery: number;
  items: number;
}

/** 规则维度 1→3，切换频率从每 6 次到每次。 */
export const D3_LADDER: readonly D3LevelSpec[] = [
  { dimensions: ['color'], switchEvery: 6, items: 18 },
  { dimensions: ['color', 'shape'], switchEvery: 5, items: 24 },
  { dimensions: ['color', 'shape'], switchEvery: 3, items: 24 },
  { dimensions: ['color', 'shape', 'size'], switchEvery: 2, items: 30 },
  { dimensions: ['color', 'shape', 'size'], switchEvery: 1, items: 30 },
];

export interface D3BinSpec {
  id: D3BinId;
  label: string;
  dimension: D3Dimension;
}

export const D3_BINS: Record<D3Dimension, readonly D3BinSpec[]> = {
  color: [
    { id: 'red', label: '红色', dimension: 'color' },
    { id: 'blue', label: '蓝色', dimension: 'color' },
  ],
  shape: [
    { id: 'circle', label: '圆形', dimension: 'shape' },
    { id: 'star', label: '星星', dimension: 'shape' },
  ],
  size: [
    { id: 'big', label: '大块', dimension: 'size' },
    { id: 'small', label: '小块', dimension: 'size' },
  ],
};

export const D3_DIMENSION_LABEL: Record<D3Dimension, string> = {
  color: '按颜色分',
  shape: '按形状分',
  size: '按大小分',
};

export interface D3Config {
  levels: D3LevelSpec[];
  startLevel: number;
  timeLimitSec: number;
  autosolve: boolean;
}

export const D3_CONFIG = { timeLimitSec: 90 } as const;

const D3_DIMENSION_SET: readonly D3Dimension[] = ['color', 'shape', 'size'];
const COLOR_POOL: readonly D3Color[] = ['red', 'blue', 'yellow'];
const SHAPE_POOL: readonly D3Shape[] = ['circle', 'star', 'square', 'triangle'];

export function parseD3Config(search: string): D3Config {
  const params = new URLSearchParams(search);
  const levels = D3_LADDER.map(level => ({ ...level, dimensions: [...level.dimensions] }));
  const startLevel = readBoundedInt(params, 'level', 0, 0, levels.length - 1);
  const itemsOverride = params.has('items')
    ? readBoundedInt(params, 'items', levels[startLevel].items, 6, 60) : null;
  const switchOverride = params.has('switch')
    ? readBoundedInt(params, 'switch', levels[startLevel].switchEvery, 1, 12) : null;
  const dimsRaw = params.get('dims');
  const dims = dimsRaw
    ? dimsRaw.split(',').map(part => part.trim()).filter((part): part is D3Dimension => D3_DIMENSION_SET.includes(part as D3Dimension))
    : [];
  for (const level of levels) {
    if (itemsOverride !== null) level.items = itemsOverride;
    if (switchOverride !== null) level.switchEvery = switchOverride;
    if (dims.length > 0) level.dimensions = dims;
  }
  return {
    levels,
    startLevel,
    timeLimitSec: readBoundedInt(params, 'limit', D3_CONFIG.timeLimitSec, 20, 300),
    autosolve: readFlag(params, 'autosolve'),
  };
}

export interface D3Item {
  id: number;
  color: D3Color;
  shape: D3Shape;
  size: D3Size;
  dimension: D3Dimension;
  binId: D3BinId;
  isSwitch: boolean;
}

export function dimensionAt(index: number, spec: D3LevelSpec): D3Dimension {
  const block = Math.floor(index / spec.switchEvery);
  return spec.dimensions[block % spec.dimensions.length];
}

export function binFor(dimension: D3Dimension, index: number): D3BinSpec {
  const bins = D3_BINS[dimension];
  return bins[index % bins.length];
}

export function createD3Item(index: number, spec: D3LevelSpec): D3Item {
  const dimension = dimensionAt(index, spec);
  const bin = binFor(dimension, index);
  const previous = index > 0 ? dimensionAt(index - 1, spec) : dimension;
  return {
    id: index,
    color: dimension === 'color' ? (bin.id as D3Color) : COLOR_POOL[(index * 2 + 1) % COLOR_POOL.length],
    shape: dimension === 'shape' ? (bin.id as D3Shape) : SHAPE_POOL[(index + 1) % SHAPE_POOL.length],
    size: dimension === 'size' ? (bin.id as D3Size) : (index % 3 === 1 ? 'small' : 'big'),
    dimension,
    binId: bin.id,
    isSwitch: dimension !== previous,
  };
}

export function buildD3Items(spec: D3LevelSpec): D3Item[] {
  return Array.from({ length: spec.items }, (_, index) => createD3Item(index, spec));
}

export function judgeD3(item: D3Item, binId: string): boolean {
  return item.binId === binId;
}

export interface D3Sample {
  index: number;
  correct: boolean;
  rtMs: number;
  isSwitch: boolean;
}

export function recordD3Sample(samples: readonly D3Sample[], sample: D3Sample): D3Sample[] {
  return [...samples, sample];
}

export function d3Accuracy(samples: readonly D3Sample[]): number {
  if (samples.length === 0) return 0;
  return samples.filter(sample => sample.correct).length / samples.length;
}

function mean(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** 切换代价 = 切换试次平均 RT − 稳定试次平均 RT，只算答对样本。 */
export function d3SwitchCost(samples: readonly D3Sample[]): number | null {
  const switched = samples.filter(sample => sample.correct && sample.isSwitch).map(sample => sample.rtMs);
  const stable = samples.filter(sample => sample.correct && !sample.isSwitch).map(sample => sample.rtMs);
  const switchedMean = mean(switched);
  const stableMean = mean(stable);
  if (switchedMean === null || stableMean === null) return null;
  return Math.round(switchedMean - stableMean);
}

export interface D3TelemetryEvent extends FocusTelemetryEvent {
  level: number;
  trials: number;
  switches: number;
  switchCostMs: number | null;
}

export function makeD3Event(input: {
  type: D3TelemetryEvent['type'];
  config: D3Config;
  levelIndex: number;
  samples: readonly D3Sample[];
  elapsedMs: number;
  accuracy?: number;
}): D3TelemetryEvent {
  const { levelIndex, samples, elapsedMs, type, accuracy } = input;
  return {
    type,
    timestamp: new Date().toISOString(),
    accuracy: accuracy ?? d3Accuracy(samples),
    elapsedMs,
    misses: samples.filter(sample => !sample.correct).length,
    level: levelIndex + 1,
    trials: samples.length,
    switches: samples.filter(sample => sample.isSwitch).length,
    switchCostMs: d3SwitchCost(samples),
  };
}

export const d3Telemetry = createFocusTelemetry<D3TelemetryEvent>(
  D3_GAME_ID, D3_TELEMETRY_VERSION, D3_STORAGE_KEY,
);

export function initD3Telemetry(): void { d3Telemetry.init(); }
export function pushD3Telemetry(event: D3TelemetryEvent): void { d3Telemetry.push(event); }
export function readD3Record(): FocusRecord<D3TelemetryEvent> { return d3Telemetry.read(); }
export function saveD3Telemetry(event: D3TelemetryEvent): FocusRecord<D3TelemetryEvent> { return d3Telemetry.save(event); }

export function adaptD3Level(recentAccuracy: readonly number[], currentIndex: number): number {
  return adaptLevel(recentAccuracy, currentIndex, D3_LADDER.map((_, index) => index));
}

export function describeD3(switchCostMs: number | null): string {
  if (switchCostMs === null) return '切换代价样本不足，继续熟悉规则切换';
  if (switchCostMs <= 0) return '切换规则后依然很快，注意力转得很利索';
  if (switchCostMs < 800) return '切换规则只慢了不到 1 秒，控制得不错';
  return '规则一切换就慢下来，多练几次会更稳';
}
