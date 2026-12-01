/** Focus-game shared kit: telemetry, adaptive difficulty and URL config helpers. */

export type FocusTelemetryType = 'start' | 'level_up' | 'level_down' | 'end' | 'exit';

export interface FocusTelemetryEvent {
  type: FocusTelemetryType;
  timestamp: string;
  accuracy: number;
  elapsedMs: number;
  misses: number;
}

export interface FocusRecord<E extends FocusTelemetryEvent = FocusTelemetryEvent> {
  gameId: string;
  version: number;
  recentAccuracy: number[];
  events: E[];
}

declare global {
  interface Window {
    __telemetry?: { gameId: string; version: number; events: FocusTelemetryEvent[] };
  }
}

/** Returns the same init/push/read/save quartet used by A1, bound to one game. */
export function createFocusTelemetry<E extends FocusTelemetryEvent = FocusTelemetryEvent>(
  gameId: string,
  version: number,
  storageKey: string,
): {
  init(): void;
  push(event: E): void;
  read(): FocusRecord<E>;
  save(event: E): FocusRecord<E>;
} {
  const init = (): void => {
    if (typeof window === 'undefined') return;
    window.__telemetry = { gameId, version, events: [] };
  };

  const push = (event: E): void => {
    if (typeof window === 'undefined') return;
    if (!window.__telemetry || window.__telemetry.gameId !== gameId) init();
    window.__telemetry?.events.push(event);
  };

  const read = (): FocusRecord<E> => {
    const fallback: FocusRecord<E> = { gameId, version, recentAccuracy: [], events: [] };
    if (typeof localStorage === 'undefined') return fallback;
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return fallback;
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return fallback;
      const record = parsed as Partial<FocusRecord<E>>;
      if (record.gameId !== gameId || !Array.isArray(record.events)) return fallback;
      return {
        gameId,
        version: typeof record.version === 'number' ? record.version : version,
        recentAccuracy: Array.isArray(record.recentAccuracy)
          ? record.recentAccuracy.filter(value => typeof value === 'number') : [],
        events: record.events,
      };
    } catch {
      return fallback;
    }
  };

  /** Only finished rounds feed the recent-accuracy window; exits never do. */
  const save = (event: E): FocusRecord<E> => {
    const record = read();
    record.events.push(event);
    if (event.type === 'end') record.recentAccuracy = [...record.recentAccuracy, event.accuracy].slice(-3);
    if (typeof localStorage !== 'undefined') {
      try { localStorage.setItem(storageKey, JSON.stringify(record)); } catch { /* storage unavailable */ }
    }
    if (typeof console !== 'undefined') console.info(`[${storageKey}]`, record);
    return record;
  };

  return { init, push, read, save };
}

/** -1 down, 0 keep, 1 up; only after three recorded rounds. */
export function adaptLevel(
  accuracies: readonly number[],
  currentIndex: number,
  levels: readonly number[],
): number {
  if (accuracies.length < 3 || levels.length === 0) return currentIndex;
  const recent = accuracies.slice(-3);
  const average = recent.reduce((sum, value) => sum + value, 0) / recent.length;
  const step = average > 0.9 ? 1 : average < 0.6 ? -1 : 0;
  return Math.min(levels.length - 1, Math.max(0, currentIndex + step));
}

/** URL number override: absent or non-finite values fall back, others clamp. */
export function readBoundedNumber(
  params: URLSearchParams,
  key: string,
  fallback: number,
  min: number,
  max: number,
): number {
  const value = Number(params.get(key));
  return params.has(key) && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

export function readBoundedInt(
  params: URLSearchParams,
  key: string,
  fallback: number,
  min: number,
  max: number,
): number {
  return Math.round(readBoundedNumber(params, key, fallback, min, max));
}

export function readFlag(params: URLSearchParams, key: string, fallback = false): boolean {
  if (!params.has(key)) return fallback;
  return params.get(key) === '1' || params.get(key) === 'true';
}
