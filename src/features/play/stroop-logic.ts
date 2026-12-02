/**
 * D1/D2 shared Stroop core: palette, trial generation, judging, tally.
 * The page shells own the clocks and the DOM; this module stays pure.
 */

export type StroopColorId = 'red' | 'yellow' | 'blue' | 'green' | 'purple' | 'orange';

export interface StroopColor {
  id: StroopColorId;
  /** Used in copy and aria-labels, e.g. 红色. */
  name: string;
  hex: string;
}

/** Six child-friendly hues; ladder unlocks them three at a time. */
export const STROOP_COLORS: readonly StroopColor[] = [
  { id: 'red', name: '红色', hex: '#e0453f' },
  { id: 'yellow', name: '黄色', hex: '#e8b416' },
  { id: 'blue', name: '蓝色', hex: '#2f6fed' },
  { id: 'green', name: '绿色', hex: '#2f9e44' },
  { id: 'purple', name: '紫色', hex: '#8b5cf6' },
  { id: 'orange', name: '橙色', hex: '#f08c00' },
];

const COLOR_BY_ID = new Map<StroopColorId, StroopColor>(STROOP_COLORS.map(color => [color.id, color]));

export function colorById(id: StroopColorId): StroopColor {
  const color = COLOR_BY_ID.get(id);
  if (!color) throw new Error(`未知颜色：${id}`);
  return color;
}

export function colorName(id: StroopColorId): string {
  return colorById(id).name;
}

/** First N colours of the table; clamped to the table size. */
export function paletteColors(size: number): StroopColor[] {
  const count = Math.min(STROOP_COLORS.length, Math.max(2, Math.round(size)));
  return STROOP_COLORS.slice(0, count).map(color => ({ ...color }));
}

export function paletteIds(size: number): StroopColorId[] {
  return paletteColors(size).map(color => color.id);
}

export type StroopRule = 'ink' | 'meaning';

export interface StroopLevel {
  /** Colours on the board: 3 → 6. */
  palette: number;
  /** Share of incongruent trials: 0.3 → 0.7. */
  incongruent: number;
  /** Buttons per trial: 3 → 6. */
  options: number;
}

export const STROOP_LADDER: readonly StroopLevel[] = [
  { palette: 3, incongruent: 0.3, options: 3 },
  { palette: 4, incongruent: 0.45, options: 4 },
  { palette: 5, incongruent: 0.6, options: 5 },
  { palette: 6, incongruent: 0.7, options: 6 },
];

export interface StroopTrial {
  index: number;
  /** The colour word that is written. */
  word: StroopColorId;
  /** The ink colour the word is painted in. */
  ink: StroopColorId;
  congruent: boolean;
  options: StroopColorId[];
}

/** D1 answers the ink colour, D2 learns both rules. */
export function expectedColor(trial: StroopTrial, rule: StroopRule): StroopColorId {
  return rule === 'ink' ? trial.ink : trial.word;
}

export function judgeStroop(trial: StroopTrial, rule: StroopRule, answer: StroopColorId): boolean {
  return expectedColor(trial, rule) === answer;
}

export type Rng = () => number;

export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.min(index, Math.floor(rng() * (index + 1)));
    const temp = copy[index];
    copy[index] = copy[swap];
    copy[swap] = temp;
  }
  return copy;
}

function pick<T>(rng: Rng, items: readonly T[]): T {
  if (items.length === 0) throw new Error('空集合无法抽取');
  return items[Math.min(items.length - 1, Math.floor(rng() * items.length))];
}

/** Exact incongruent count per block, then smoothed so no 3 in a row. */
export function planCongruentFlags(rng: Rng, level: StroopLevel, size = 8): boolean[] {
  const total = Math.max(1, Math.round(size));
  const incongruent = Math.min(total, Math.max(0, Math.round(total * level.incongruent)));
  const flags = Array.from({ length: total }, (_, index) => index >= incongruent);
  const mixed = shuffle(rng, flags);
  for (let index = 2; index < mixed.length; index += 1) {
    if (mixed[index] || mixed[index - 1] || mixed[index - 2]) continue;
    const swapAt = mixed.findIndex((flag, probe) => probe > index && flag);
    if (swapAt === -1) break;
    [mixed[index], mixed[swapAt]] = [mixed[swapAt], mixed[index]];
  }
  return mixed;
}

export function createTrial(
  rng: Rng,
  level: StroopLevel,
  index: number,
  congruent: boolean,
  overrideWord?: StroopColorId,
): StroopTrial {
  const palette = paletteIds(level.palette);
  const optionCount = Math.min(palette.length, Math.max(2, Math.round(level.options)));
  const ink = pick(rng, palette);
  const others = palette.filter(id => id !== ink);
  const word = congruent ? ink : overrideWord && overrideWord !== ink
    ? overrideWord
    : pick(rng, others);
  const distractors = shuffle(rng, others).slice(0, Math.max(0, optionCount - 1));
  const options = shuffle(rng, [ink, ...distractors]);
  return { index, word, ink, congruent, options };
}

export function createTrialBlock(rng: Rng, level: StroopLevel, size = 8): StroopTrial[] {
  return planCongruentFlags(rng, level, size).map((congruent, index) =>
    createTrial(rng, level, index, congruent));
}

export interface StroopSample {
  congruent: boolean;
  correct: boolean;
  rtMs: number;
  /** Warm-up trials are answered but never scored. */
  scored: boolean;
  /** Rule-switch trials feed the shift cost, steady trials are its baseline. */
  kind: 'switch' | 'repeat';
}

export interface StroopTally {
  total: number;
  correct: number;
  misses: number;
  /** Correct RTs only, split by congruency. */
  congruentRt: number[];
  incongruentRt: number[];
  /** Correct RTs only, split by rule-switch state (D2). */
  switchRt: number[];
  repeatRt: number[];
}

export function emptyStroopTally(): StroopTally {
  return { total: 0, correct: 0, misses: 0, congruentRt: [], incongruentRt: [], switchRt: [], repeatRt: [] };
}

export function recordStroopSample(tally: StroopTally, sample: StroopSample): StroopTally {
  if (!sample.scored) return tally;
  const correct = sample.correct ? 1 : 0;
  const next: StroopTally = {
    ...tally,
    total: tally.total + 1,
    correct: tally.correct + correct,
    congruentRt: [...tally.congruentRt],
    incongruentRt: [...tally.incongruentRt],
    switchRt: [...tally.switchRt],
    repeatRt: [...tally.repeatRt],
  };
  next.misses = next.total - next.correct;
  if (sample.correct) {
    if (sample.congruent) next.congruentRt.push(sample.rtMs);
    else next.incongruentRt.push(sample.rtMs);
    if (sample.kind === 'switch') next.switchRt.push(sample.rtMs);
    else next.repeatRt.push(sample.rtMs);
  }
  return next;
}

export function accuracyStroop(tally: StroopTally): number {
  return tally.total === 0 ? 0 : tally.correct / tally.total;
}

export function meanRt(values: readonly number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** Incongruent minus congruent RT; null until both classes have a correct trial. */
export function interferenceStroop(tally: StroopTally): number | null {
  if (tally.congruentRt.length === 0 || tally.incongruentRt.length === 0) return null;
  return meanRt(tally.incongruentRt) - meanRt(tally.congruentRt);
}

/** Switch minus repeat RT; null until both classes have a correct trial (D2/D3). */
export function switchCostStroop(tally: StroopTally): number | null {
  if (tally.switchRt.length === 0 || tally.repeatRt.length === 0) return null;
  return meanRt(tally.switchRt) - meanRt(tally.repeatRt);
}

export function formatMs(value: number | null): string {
  return value === null ? '样本不足' : `${Math.round(value)} 毫秒`;
}

export function describeStroop(tally: StroopTally): string {
  const accuracy = `${Math.round(accuracyStroop(tally) * 100)}%`;
  const interference = interferenceStroop(tally);
  return interference === null
    ? `正确率 ${accuracy}，一致/不一致各答对一题后才能算出干扰量。`
    : `正确率 ${accuracy}，不一致比一致慢 ${Math.round(interference)} 毫秒。`;
}
