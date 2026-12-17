import { playIcons, type PlayIconId } from './icons';

export type PlayShape = 'circle' | 'square' | 'triangle' | 'star' | 'heart' | 'diamond';

export const playShapes: readonly PlayShape[] = ['circle', 'square', 'triangle', 'star', 'heart', 'diamond'];

export const shapeLabels: Record<PlayShape, string> = {
  circle: '圆圈',
  square: '方块',
  triangle: '三角形',
  star: '星星',
  heart: '爱心',
  diamond: '菱形',
};

export type RandomSource = () => number;

export interface PlaySummary {
  elapsedMs: number;
  misses: number;
  rounds: number;
}

/** 用时只说“大概多久”，不把秒数当成比赛成绩。 */
export function formatDuration(ms: number): string {
  const seconds = Math.max(1, Math.round((Number.isFinite(ms) ? ms : 0) / 1000));
  if (seconds < 60) return `${seconds} 秒`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes} 分${rest ? ` ${rest} 秒` : ''}`;
}

export function shuffle<T>(items: readonly T[], random: RandomSource = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export interface SchulteRound {
  size: number;
  values: number[];
}

/** 舒尔特方格：把 1..size*size 打乱铺进 size×size 的格子。 */
export function createSchulteRound(size: number, random: RandomSource = Math.random): SchulteRound {
  if (!Number.isInteger(size) || size < 2) throw new Error('Schulte size must be an integer of at least 2');
  const values = Array.from({ length: size * size }, (_, index) => index + 1);
  return { size, values: shuffle(values, random) };
}

export interface FindRoundConfig {
  rows: number;
  cols: number;
  target: PlayShape;
  targetCount: number;
}

export interface FindCell {
  id: string;
  shape: PlayShape;
  target: boolean;
}

/** 火眼金睛：给出固定数量的目标图形，其余用其他图形填充，并打乱位置。 */
export function createFindBoard(config: FindRoundConfig, random: RandomSource = Math.random): FindCell[] {
  const { rows, cols, target, targetCount } = config;
  const total = rows * cols;
  if (!Number.isInteger(total) || total < 2) throw new Error('Find board must have at least two cells');
  if (!Number.isInteger(targetCount) || targetCount < 1 || targetCount >= total) {
    throw new Error('Target count must fit inside the board and leave at least one distractor');
  }
  const distractors = playShapes.filter(shape => shape !== target);
  const cells: FindCell[] = [];
  for (let index = 0; index < total; index++) {
    const shape = index < targetCount ? target : distractors[Math.floor(random() * distractors.length)];
    cells.push({ id: `cell-${index}`, shape, target: index < targetCount });
  }
  return shuffle(cells, random).map((cell, index) => ({ ...cell, id: `cell-${index}` }));
}

export interface EmojiCard {
  id: string;
  iconId: PlayIconId;
}

/** 记忆翻翻乐：每种图标两张，一共 pairs 对，位置打乱。 */
export function createEmojiDeck(pairs: number, random: RandomSource = Math.random): EmojiCard[] {
  if (!Number.isInteger(pairs) || pairs < 1 || pairs > playIcons.length) {
    throw new Error(`Memory pairs must be between 1 and ${playIcons.length}`);
  }
  const cards = playIcons.slice(0, pairs).flatMap((icon, pairIndex) => [
    { id: `card-${pairIndex}-a`, iconId: icon.id },
    { id: `card-${pairIndex}-b`, iconId: icon.id },
  ]);
  return shuffle(cards, random).map((card, index) => ({ ...card, id: `card-${index}` }));
}
