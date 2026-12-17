/** D4 整理书包 · 多维分类 —— 格子规则、物品生成、判分与自适应。 */

import {
  adaptLevel, createFocusTelemetry, readBoundedInt, readFlag,
  type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';

export const D4_GAME_ID = 'D4';
export const D4_TELEMETRY_VERSION = 1;
export const D4_STORAGE_KEY = 'tt_d4';

export type D4Subject = 'chinese' | 'math' | 'english';
export type D4Use = 'textbook' | 'workbook' | 'stationery';
export type D4Dimension = 'subject' | 'use';

export const D4_SUBJECT_LABEL: Record<D4Subject, string> = { chinese: '语文', math: '数学', english: '英语' };
export const D4_USE_LABEL: Record<D4Use, string> = { textbook: '课本', workbook: '练习本', stationery: '文具' };

export interface D4LevelSpec {
  dimensions: readonly D4Dimension[];
  subjects: readonly D4Subject[];
  uses: readonly D4Use[];
  desk: boolean;
  items: number;
  distractors: number;
}

/** 规则维度 1→2 + 「不用带」干扰，物品 8→24 件。 */
export const D4_LADDER: readonly D4LevelSpec[] = [
  { dimensions: ['subject'], subjects: ['chinese', 'math'], uses: ['textbook', 'workbook'], desk: false, items: 8, distractors: 0 },
  { dimensions: ['subject', 'use'], subjects: ['chinese', 'math'], uses: ['textbook', 'workbook'], desk: false, items: 12, distractors: 0 },
  { dimensions: ['subject', 'use'], subjects: ['chinese', 'math', 'english'], uses: ['textbook', 'workbook'], desk: false, items: 16, distractors: 0 },
  { dimensions: ['subject', 'use'], subjects: ['chinese', 'math', 'english'], uses: ['textbook', 'workbook'], desk: true, items: 20, distractors: 4 },
  { dimensions: ['subject', 'use'], subjects: ['chinese', 'math', 'english'], uses: ['textbook', 'workbook'], desk: true, items: 24, distractors: 6 },
];

export interface D4BinSpec {
  id: string;
  label: string;
  sublabel?: string;
  desk: boolean;
}

export const D4_DESK_BIN: D4BinSpec = { id: 'desk', label: '放回桌上', sublabel: '不用带', desk: true };

export function d4Bins(spec: D4LevelSpec): D4BinSpec[] {
  const bins: D4BinSpec[] = [];
  for (const subject of spec.subjects) {
    if (!spec.dimensions.includes('use')) {
      bins.push({ id: subject, label: D4_SUBJECT_LABEL[subject], desk: false });
      continue;
    }
    for (const use of spec.uses) {
      bins.push({
        id: `${subject}-${use}`,
        label: `${D4_SUBJECT_LABEL[subject]} · ${D4_USE_LABEL[use]}`,
        sublabel: D4_SUBJECT_LABEL[subject],
        desk: false,
      });
    }
  }
  if (spec.desk) bins.push(D4_DESK_BIN);
  return bins;
}

export type D4Emoji = '📘' | '📗' | '📕' | '📒' | '📓' | '📔' | '✏️' | '🖍️' | '📏' | '🧸' | '🍬' | '🎈';

export interface D4Item {
  id: number;
  name: string;
  emoji: D4Emoji;
  subject: D4Subject | null;
  use: D4Use | null;
  binId: string;
  distractor: boolean;
}

const SUBJECT_BOOK_EMOJI: Record<D4Subject, D4Emoji> = { chinese: '📕', math: '📘', english: '📗' };
const WORKBOOK_EMOJI: Record<D4Subject, D4Emoji> = { chinese: '📓', math: '📒', english: '📔' };
const TEXTBOOK_NAME: Record<D4Subject, string> = { chinese: '语文书', math: '数学书', english: '英语书' };
const WORKBOOK_NAMES: Record<D4Subject, readonly string[]> = {
  chinese: ['语文练习本', '生字本'],
  math: ['数学练习本', '口算本'],
  english: ['英语练习本', '单词卡'],
};
const STATIONERY_ITEMS: readonly { name: string; emoji: D4Emoji }[] = [
  { name: '铅笔', emoji: '✏️' },
  { name: '蜡笔', emoji: '🖍️' },
  { name: '尺子', emoji: '📏' },
];
const DISTRACTIONS: readonly { name: string; emoji: D4Emoji }[] = [
  { name: '小熊玩偶', emoji: '🧸' },
  { name: '水果糖', emoji: '🍬' },
  { name: '气球', emoji: '🎈' },
];

export function createD4Item(index: number, spec: D4LevelSpec): D4Item {
  if (index >= spec.items - spec.distractors) {
    const distractor = DISTRACTIONS[index % DISTRACTIONS.length];
    return { id: index, name: distractor.name, emoji: distractor.emoji, subject: null, use: null, binId: 'desk', distractor: true };
  }
  const subject = spec.subjects[index % spec.subjects.length];
  const use = spec.uses[Math.floor(index / spec.subjects.length) % spec.uses.length];
  const binId = spec.dimensions.includes('use') ? `${subject}-${use}` : subject;
  const cycle = Math.floor(index / (spec.subjects.length * spec.uses.length));
  let name: string;
  let emoji: D4Emoji;
  if (use === 'textbook') {
    name = TEXTBOOK_NAME[subject];
    emoji = SUBJECT_BOOK_EMOJI[subject];
  } else if (use === 'workbook') {
    const names = WORKBOOK_NAMES[subject];
    name = names[cycle % names.length];
    emoji = WORKBOOK_EMOJI[subject];
  } else {
    const stationery = STATIONERY_ITEMS[(index + cycle) % STATIONERY_ITEMS.length];
    name = stationery.name;
    emoji = stationery.emoji;
  }
  return {
    id: index,
    name,
    emoji,
    subject,
    use,
    binId,
    distractor: false,
  };
}

export function buildD4Items(spec: D4LevelSpec): D4Item[] {
  return Array.from({ length: spec.items }, (_, index) => createD4Item(index, spec));
}

export function judgeD4(item: D4Item, binId: string): boolean {
  return item.binId === binId;
}

export interface D4Config {
  levels: D4LevelSpec[];
  startLevel: number;
  timeLimitSec: number;
  autosolve: boolean;
}

export const D4_CONFIG = { timeLimitSec: 90 } as const;

export function parseD4Config(search: string): D4Config {
  const params = new URLSearchParams(search);
  const levels = D4_LADDER.map(level => ({
    ...level,
    dimensions: [...level.dimensions],
    subjects: [...level.subjects],
    uses: [...level.uses],
  }));
  const startLevel = readBoundedInt(params, 'level', 0, 0, levels.length - 1);
  const itemsOverride = params.has('items')
    ? readBoundedInt(params, 'items', levels[startLevel].items, 6, 40) : null;
  const distractorsOverride = params.has('distractors')
    ? readBoundedInt(params, 'distractors', levels[startLevel].distractors, 0, 12) : null;
  for (const level of levels) {
    if (itemsOverride !== null) level.items = itemsOverride;
    if (distractorsOverride !== null) level.distractors = Math.min(distractorsOverride, level.items - 1);
  }
  return {
    levels,
    startLevel,
    timeLimitSec: readBoundedInt(params, 'limit', D4_CONFIG.timeLimitSec, 30, 300),
    autosolve: readFlag(params, 'autosolve'),
  };
}

export interface D4Tally {
  correct: number;
  attempts: number;
  misses: number;
  rtMs: number[];
}

export const emptyD4Tally = (): D4Tally => ({ correct: 0, attempts: 0, misses: 0, rtMs: [] });

export function recordD4Result(tally: D4Tally, correct: boolean, rtMs: number): D4Tally {
  return {
    correct: tally.correct + (correct ? 1 : 0),
    attempts: tally.attempts + 1,
    misses: tally.misses + (correct ? 0 : 1),
    rtMs: correct ? [...tally.rtMs, rtMs] : tally.rtMs,
  };
}

/** 正确归类数 / 总物品数。 */
export function d4Accuracy(tally: D4Tally, total: number): number {
  if (total <= 0) return 0;
  return Math.min(1, tally.correct / total);
}

/** 成绩 = 正确率得分 − 放错扣分，最低 0。 */
export function d4Score(tally: D4Tally, total: number): number {
  const base = Math.round(d4Accuracy(tally, total) * 100);
  return Math.max(0, base - tally.misses * 3);
}

export function averageD4Rt(tally: D4Tally): number | null {
  if (tally.rtMs.length === 0) return null;
  return Math.round(tally.rtMs.reduce((sum, value) => sum + value, 0) / tally.rtMs.length);
}

export interface D4TelemetryEvent extends FocusTelemetryEvent {
  level: number;
  items: number;
  attempts: number;
  score: number;
  averageRtMs: number | null;
}

export function makeD4Event(input: {
  type: D4TelemetryEvent['type'];
  config: D4Config;
  levelIndex: number;
  tally: D4Tally;
  total: number;
  elapsedMs: number;
  accuracy?: number;
}): D4TelemetryEvent {
  const { levelIndex, tally, total, elapsedMs, type, accuracy } = input;
  return {
    type,
    timestamp: new Date().toISOString(),
    accuracy: accuracy ?? d4Accuracy(tally, total),
    elapsedMs,
    misses: tally.misses,
    level: levelIndex + 1,
    items: total,
    attempts: tally.attempts,
    score: d4Score(tally, total),
    averageRtMs: averageD4Rt(tally),
  };
}

export const d4Telemetry = createFocusTelemetry<D4TelemetryEvent>(
  D4_GAME_ID, D4_TELEMETRY_VERSION, D4_STORAGE_KEY,
);

export function initD4Telemetry(): void { d4Telemetry.init(); }
export function pushD4Telemetry(event: D4TelemetryEvent): void { d4Telemetry.push(event); }
export function readD4Record(): FocusRecord<D4TelemetryEvent> { return d4Telemetry.read(); }
export function saveD4Telemetry(event: D4TelemetryEvent): FocusRecord<D4TelemetryEvent> { return d4Telemetry.save(event); }

export function adaptD4Level(recentAccuracy: readonly number[], currentIndex: number): number {
  return adaptLevel(recentAccuracy, currentIndex, D4_LADDER.map((_, index) => index));
}

export function describeD4(score: number, averageRtMs: number | null): string {
  if (averageRtMs === null) return '还没放进格子，下一局先看清标签再拖';
  if (score >= 90) return '又快又准，书包整理得井井有条';
  if (score >= 70) return '大部分都放对了，注意别把练习本塞进课本格';
  return '格子一多容易看串行，先读标签再拖会更稳';
}
