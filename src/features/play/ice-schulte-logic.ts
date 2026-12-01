import { shuffle } from './logic';

export const ICE_GAME_ID = 'A1';
export const ICE_TELEMETRY_VERSION = 1;
export const ICE_STORAGE_KEY = 'tt_a1';

const ALL_SIZES = [3, 4, 5, 6, 8] as const;

export interface IceSchulteConfig {
  sizes: number[];
  startSize: number;
  distractors: number;
  timeLimitSec: number;
  mistakePenaltySec: number;
}

export const ICE_SCHULTE_CONFIG: IceSchulteConfig = {
  sizes: [3, 4, 5, 6],
  startSize: 5,
  distractors: 0,
  timeLimitSec: 0,
  mistakePenaltySec: 0.5,
};

/** URL overrides keep the board, timing and difficulty tunable without a rebuild. */
export function parseIceSchulteConfig(search: string): IceSchulteConfig {
  const params = new URLSearchParams(search);
  const unlock8 = params.get('unlock8') === '1';
  const sizes = ALL_SIZES.filter(size => size !== 8 || unlock8);
  const requested = Number(params.get('size'));
  const startSize = sizes.includes(requested as (typeof sizes)[number]) ? requested : ICE_SCHULTE_CONFIG.startSize;
  const readNumber = (key: string, fallback: number, min: number, max: number): number => {
    const value = Number(params.get(key));
    return params.has(key) && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
  };
  return {
    sizes: [...sizes],
    startSize,
    distractors: Math.round(readNumber('distractors', ICE_SCHULTE_CONFIG.distractors, 0, 8)),
    timeLimitSec: Math.round(readNumber('limit', ICE_SCHULTE_CONFIG.timeLimitSec, 0, 300)),
    mistakePenaltySec: readNumber('penalty', ICE_SCHULTE_CONFIG.mistakePenaltySec, 0, 2),
  };
}

/** -1 降一档，0 保持，1 升一档；只有最近三局都有成绩时才调整。 */
export function adaptIceLevel(accuracies: readonly number[], currentIndex: number, sizes: readonly number[]): number {
  if (accuracies.length < 3 || sizes.length === 0) return currentIndex;
  const recent = accuracies.slice(-3);
  const average = recent.reduce((sum, value) => sum + value, 0) / recent.length;
  const step = average > 0.9 ? 1 : average < 0.6 ? -1 : 0;
  return Math.min(sizes.length - 1, Math.max(0, currentIndex + step));
}

export interface IceCell {
  id: string;
  value: number | null;
}

/** 数字块按 1..N² 打乱；干扰块是冰封空格，不参与顺序。 */
export function createIceBoard(size: number, distractors: number, random: () => number = Math.random): IceCell[] {
  if (!Number.isInteger(size) || size < 3) throw new Error('Ice board size must be an integer of at least 3');
  if (!Number.isInteger(distractors) || distractors < 0) throw new Error('Ice distractor count must be a non-negative integer');
  const cells: IceCell[] = Array.from({ length: size * size }, (_, index) => ({ id: `ice-${index + 1}`, value: index + 1 }));
  for (let index = 0; index < distractors; index++) cells.push({ id: `frozen-${index}`, value: null });
  return shuffle(cells, random);
}

export type IceTelemetryType = 'start' | 'level_up' | 'level_down' | 'end' | 'exit';

export interface IceTelemetryEvent {
  type: IceTelemetryType;
  timestamp: string;
  accuracy: number;
  elapsedMs: number;
  misses: number;
  size: number;
}

export interface IceRecord {
  gameId: string;
  version: number;
  recentAccuracy: number[];
  events: IceTelemetryEvent[];
}

declare global {
  interface Window {
    __telemetry?: { gameId: string; version: number; events: IceTelemetryEvent[] };
  }
}

export function initIceTelemetry(): void {
  if (typeof window === 'undefined') return;
  window.__telemetry = { gameId: ICE_GAME_ID, version: ICE_TELEMETRY_VERSION, events: [] };
}

export function pushIceTelemetry(event: IceTelemetryEvent): void {
  if (typeof window === 'undefined') return;
  if (!window.__telemetry || window.__telemetry.gameId !== ICE_GAME_ID) initIceTelemetry();
  window.__telemetry?.events.push(event);
}

export function readIceRecord(): IceRecord {
  const fallback: IceRecord = { gameId: ICE_GAME_ID, version: ICE_TELEMETRY_VERSION, recentAccuracy: [], events: [] };
  if (typeof localStorage === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(ICE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;
    const record = parsed as Partial<IceRecord>;
    if (record.gameId !== ICE_GAME_ID || !Array.isArray(record.events)) return fallback;
    return {
      gameId: ICE_GAME_ID,
      version: typeof record.version === 'number' ? record.version : ICE_TELEMETRY_VERSION,
      recentAccuracy: Array.isArray(record.recentAccuracy) ? record.recentAccuracy.filter(value => typeof value === 'number') : [],
      events: record.events,
    };
  } catch {
    return fallback;
  }
}

/** 结束和中途退出写入本地，供家长报告读取；不上传、不写训练记录表。 */
export function saveIceRecord(event: IceTelemetryEvent): IceRecord {
  const record = readIceRecord();
  record.events.push(event);
  if (event.type === 'end') record.recentAccuracy = [...record.recentAccuracy, event.accuracy].slice(-3);
  if (typeof localStorage !== 'undefined') {
    try { localStorage.setItem(ICE_STORAGE_KEY, JSON.stringify(record)); } catch { /* 本地存储不可用时只保留内存记录 */ }
  }
  if (typeof console !== 'undefined') console.info(`[${ICE_STORAGE_KEY}]`, record);
  return record;
}
