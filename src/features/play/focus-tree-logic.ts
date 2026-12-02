import {
  adaptLevel, createFocusTelemetry, readBoundedInt, readFlag,
  type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';

export const FOCUS_TREE_GAME_ID = 'F4';
export const FOCUS_TREE_TELEMETRY_VERSION = 1;
export const FOCUS_TREE_STORAGE_KEY = 'tt_f4';
export const FOCUS_TREE_SPECIES_KEY = 'tt_f4_species';
export const FOCUS_TREE_ACTIVE_KEY = 'tt_f4_active';
export const FOCUS_TREE_AWAY_LIMIT_MS = 10_000;

export type TreeSpeciesId = 'apple' | 'ginkgo' | 'pine' | 'cherry';

export interface TreeSpecies {
  id: TreeSpeciesId;
  name: string;
  leaf: string;
  leafDark: string;
  fruit: string;
}

export const TREE_SPECIES: readonly TreeSpecies[] = [
  { id: 'apple', name: '苹果树', leaf: '#6cbf7c', leafDark: '#4f9a5c', fruit: '#ff6b6b' },
  { id: 'ginkgo', name: '银杏树', leaf: '#f2cf5b', leafDark: '#d9ab2f', fruit: '#f7e7a1' },
  { id: 'pine', name: '小松树', leaf: '#3f8f68', leafDark: '#2f6d50', fruit: '#c9a46a' },
  { id: 'cherry', name: '樱花树', leaf: '#ffb7c5', leafDark: '#e98da4', fruit: '#fff2c8' },
];

export function speciesById(id: TreeSpeciesId): TreeSpecies {
  return TREE_SPECIES.find(item => item.id === id) ?? TREE_SPECIES[0];
}

export interface FocusTreeLevel {
  minutes: number;
}

export const FOCUS_TREE_LADDER: FocusTreeLevel[] = [
  { minutes: 15 }, { minutes: 25 }, { minutes: 45 },
];

export interface FocusTreeConfig {
  levels: FocusTreeLevel[];
  startLevel: number;
  /** URL-only test override, in seconds; replaces the selected duration. */
  seconds: number | null;
  species: TreeSpeciesId | 'auto';
  notify: boolean;
  autosolve: boolean;
}

export const FOCUS_TREE_CONFIG: FocusTreeConfig = {
  levels: FOCUS_TREE_LADDER.map(level => ({ ...level })),
  startLevel: 1,
  seconds: null,
  species: 'auto',
  notify: true,
  autosolve: false,
};

export function parseFocusTreeConfig(search: string): FocusTreeConfig {
  const params = new URLSearchParams(search);
  const level = readBoundedInt(params, 'level', FOCUS_TREE_CONFIG.startLevel, 0, FOCUS_TREE_LADDER.length - 1);
  const levels = FOCUS_TREE_LADDER.map(item => ({ ...item }));
  if (params.has('minutes')) {
    const minutes = readBoundedInt(params, 'minutes', 25, 1, 60);
    for (const item of levels) item.minutes = minutes;
  }
  const speciesParam = params.get('species');
  const species = (TREE_SPECIES as readonly TreeSpecies[]).some(item => item.id === speciesParam)
    ? speciesParam as TreeSpeciesId : 'auto';
  return {
    levels,
    startLevel: level,
    seconds: params.has('seconds') ? readBoundedInt(params, 'seconds', 6, 1, 2700) : null,
    species,
    notify: !params.has('notify') || readFlag(params, 'notify', true),
    autosolve: params.get('autosolve') === '1',
  };
}

export function adaptFocusTreeLevel(
  accuracies: readonly number[], currentIndex: number, levelCount: number,
): number {
  return adaptLevel(accuracies, currentIndex, Array.from({ length: levelCount }, (_, index) => index));
}

export function durationMs(level: FocusTreeLevel, seconds: number | null): number {
  return (seconds ?? level.minutes * 60) * 1000;
}

/** Continuous hidden time over 10 seconds counts as one broken promise. */
export function judgeAway(hiddenMs: number, limitMs = FOCUS_TREE_AWAY_LIMIT_MS): boolean {
  return hiddenMs > limitMs;
}

/** 0 seed → 1 sprout → 2 sapling → 3 full tree; each violation withers one stage. */
export function growthStage(progress: number): number {
  if (progress >= 0.7) return 3;
  if (progress >= 0.35) return 2;
  if (progress >= 0.08) return 1;
  return 0;
}

export function visibleTreeStage(progress: number, violations: number): number {
  return Math.max(0, growthStage(progress) - Math.max(0, violations));
}

export function focusAccuracy(focusedMs: number, targetMs: number, violations: number): number {
  if (targetMs <= 0) return 0;
  const completion = Math.min(1, Math.max(0, focusedMs / targetMs));
  return Math.max(0, Math.min(1, completion - violations * 0.1));
}

export function focusScore(focusedMs: number, violations: number): number {
  const minutes = Math.round((focusedMs / 60_000) * 10) / 10;
  return minutes + violations;
}

export interface FocusTreeTelemetryEvent extends FocusTelemetryEvent {
  minutes: number;
  violations: number;
  stage: number;
  score: number;
}

const telemetry = createFocusTelemetry<FocusTreeTelemetryEvent>(
  FOCUS_TREE_GAME_ID, FOCUS_TREE_TELEMETRY_VERSION, FOCUS_TREE_STORAGE_KEY,
);

export const initFocusTreeTelemetry = telemetry.init;
export const pushFocusTreeTelemetry = telemetry.push;
export const readFocusTreeRecord = (): FocusRecord<FocusTreeTelemetryEvent> => telemetry.read();
export const saveFocusTreeTelemetry = telemetry.save;

export function makeFocusTreeEvent(input: {
  type: FocusTreeTelemetryEvent['type'];
  config: FocusTreeConfig;
  levelIndex: number;
  focusedMs: number;
  targetMs: number;
  violations: number;
  stage: number;
  misses?: number;
  accuracy?: number;
}): FocusTreeTelemetryEvent {
  return {
    type: input.type,
    timestamp: new Date().toISOString(),
    accuracy: input.accuracy ?? focusAccuracy(input.focusedMs, input.targetMs, input.violations),
    elapsedMs: input.focusedMs,
    misses: input.misses ?? input.violations,
    minutes: input.targetMs / 60_000,
    violations: input.violations,
    stage: input.stage,
    score: focusScore(input.focusedMs, input.violations),
  };
}

export function readUnlockedSpecies(): TreeSpeciesId[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(FOCUS_TREE_SPECIES_KEY) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((value): value is TreeSpeciesId =>
      typeof value === 'string' && TREE_SPECIES.some(item => item.id === value));
  } catch { return []; }
}

export function unlockSpecies(id: TreeSpeciesId): TreeSpeciesId[] {
  const current = readUnlockedSpecies();
  if (current.includes(id)) return current;
  const next = [...current, id];
  if (typeof localStorage !== 'undefined') {
    try { localStorage.setItem(FOCUS_TREE_SPECIES_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  }
  return next;
}

/** Next species is the first not yet unlocked; all unlocked → rotate by session count. */
export function chooseSpecies(unlocked: readonly TreeSpeciesId[], sessionCount = 0): TreeSpeciesId {
  const missing = TREE_SPECIES.find(item => !unlocked.includes(item.id));
  if (missing) return missing.id;
  return TREE_SPECIES[sessionCount % TREE_SPECIES.length].id;
}

export interface ActiveFocusSession {
  startedAt: number;
  targetMs: number;
  species: TreeSpeciesId;
}

export function readActiveSession(): ActiveFocusSession | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(FOCUS_TREE_ACTIVE_KEY) ?? 'null');
    if (!parsed || typeof parsed !== 'object') return null;
    const session = parsed as Partial<ActiveFocusSession>;
    if (typeof session.startedAt !== 'number' || typeof session.targetMs !== 'number') return null;
    if (!session.species || !TREE_SPECIES.some(item => item.id === session.species)) return null;
    return { startedAt: session.startedAt, targetMs: session.targetMs, species: session.species };
  } catch { return null; }
}

export function saveActiveSession(session: ActiveFocusSession): void {
  if (typeof localStorage === 'undefined') return;
  try { localStorage.setItem(FOCUS_TREE_ACTIVE_KEY, JSON.stringify(session)); } catch { /* ignore */ }
}

export function clearActiveSession(): void {
  if (typeof localStorage === 'undefined') return;
  try { localStorage.removeItem(FOCUS_TREE_ACTIVE_KEY); } catch { /* ignore */ }
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  try {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  } catch { return false; }
}

export function notifyFocusComplete(speciesName: string, minutes: number): void {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') return;
  if (Notification.permission !== 'granted') return;
  try {
    new Notification('专注小树长成啦', {
      body: `${speciesName}陪你专注了 ${minutes} 分钟，去看看吧。`,
      tag: 'tt-f4-complete',
    });
  } catch { /* notification unsupported */ }
}
