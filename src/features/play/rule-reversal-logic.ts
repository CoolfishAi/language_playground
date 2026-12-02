import {
  adaptLevel, createFocusTelemetry, readBoundedInt, readBoundedNumber, readFlag,
  type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';
import { createSeededRandom, dateSeed, randomInt } from './auditory-kit';

export const E2_GAME_ID = 'E2';
export const E2_TELEMETRY_VERSION = 1;
export const E2_STORAGE_KEY = 'tt_e2';

export type WordCategory = 'animal' | 'fruit' | 'distractor';
export type Side = 'left' | 'right';

export interface WordToken {
  text: string;
  category: WordCategory;
  /** Rule active when this word is spoken. */
  reversed: boolean;
}

export const ANIMAL_WORDS = ['小猫', '小狗', '老虎', '大象', '兔子', '猴子', '小鸟', '青蛙'] as const;
export const FRUIT_WORDS = ['苹果', '香蕉', '葡萄', '西瓜', '草莓', '橘子', '梨子', '桃子'] as const;
export const DISTRACTOR_WORDS = ['桌子', '书包', '汽车', '太阳', '铅笔', '帽子', '云朵', '椅子', '鞋子', '雨伞', '钟表', '气球'] as const;

export interface RuleReversalLevel {
  rate: number;
  wordMs: number;
  /** Reverse the rule after this many animal/fruit words. */
  flipEvery: number;
  distractorRatio: number;
  noise: number;
}

export const RULE_REVERSAL_LADDER: readonly RuleReversalLevel[] = [
  { rate: 1.0, wordMs: 1700, flipEvery: 16, distractorRatio: 0.1, noise: 0 },
  { rate: 1.1, wordMs: 1500, flipEvery: 14, distractorRatio: 0.18, noise: 0.08 },
  { rate: 1.25, wordMs: 1300, flipEvery: 12, distractorRatio: 0.26, noise: 0.16 },
  { rate: 1.35, wordMs: 1100, flipEvery: 10, distractorRatio: 0.35, noise: 0.26 },
];

export interface RuleReversalConfig {
  levels: RuleReversalLevel[];
  startLevel: number;
  seconds: number;
  seed: string;
  voice: boolean;
  autosolve: boolean;
}

export const RULE_REVERSAL_CONFIG: RuleReversalConfig = {
  levels: RULE_REVERSAL_LADDER.map(level => ({ ...level })),
  startLevel: 0,
  seconds: 60,
  seed: '',
  voice: true,
  autosolve: false,
};

export function parseRuleReversalConfig(search: string): RuleReversalConfig {
  const params = new URLSearchParams(search);
  const levels = RULE_REVERSAL_LADDER.map(level => ({ ...level }));
  const level = readBoundedInt(params, 'level', RULE_REVERSAL_CONFIG.startLevel, 0, levels.length - 1);
  const rate = params.has('rate') ? readBoundedNumber(params, 'rate', levels[level].rate, 0.9, 1.6) : null;
  const wordMs = params.has('wordMs')
    ? readBoundedInt(params, 'wordMs', levels[level].wordMs, 500, 3000)
    : params.has('wordms') ? readBoundedInt(params, 'wordms', levels[level].wordMs, 500, 3000) : null;
  const flip = params.has('flip') ? readBoundedInt(params, 'flip', levels[level].flipEvery, 1, 60) : null;
  const ratio = params.has('distractor')
    ? readBoundedNumber(params, 'distractor', levels[level].distractorRatio, 0, 0.6) : null;
  const noise = params.has('noise') ? readBoundedNumber(params, 'noise', levels[level].noise, 0, 0.6) : null;
  for (const item of levels) {
    if (rate !== null) item.rate = rate;
    if (wordMs !== null) item.wordMs = wordMs;
    if (flip !== null) item.flipEvery = flip;
    if (ratio !== null) item.distractorRatio = ratio;
    if (noise !== null) item.noise = noise;
  }
  const seconds = params.has('seconds')
    ? readBoundedInt(params, 'seconds', 60, 1, 180)
    : params.has('limit') ? readBoundedInt(params, 'limit', 60, 1, 180) : 60;
  return {
    levels,
    startLevel: level,
    seconds,
    seed: params.get('seed') || `${dateSeed()}e2`,
    voice: params.has('voice') ? readFlag(params, 'voice', true) : true,
    autosolve: readFlag(params, 'autosolve'),
  };
}

export function adaptRuleReversalLevel(
  accuracies: readonly number[], currentIndex: number, levelCount: number,
): number {
  return adaptLevel(accuracies, currentIndex, Array.from({ length: levelCount }, (_, index) => index));
}

function pickWord(category: WordCategory, random: () => number, previous: string): string {
  const pool = category === 'animal' ? ANIMAL_WORDS : category === 'fruit' ? FRUIT_WORDS : DISTRACTOR_WORDS;
  if (pool.length <= 1) return pool[0];
  let candidate = pool[randomInt(random, 0, pool.length - 1)];
  while (candidate === previous) candidate = pool[randomInt(random, 0, pool.length - 1)];
  return candidate;
}

/** Build one deterministic word stream; each token records the rule active at its onset. */
export function createWordStream(level: RuleReversalLevel, seconds: number, seed: string): WordToken[] {
  const random = createSeededRandom(seed);
  const tokenCount = Math.max(3, Math.ceil(seconds * 1000 / level.wordMs));
  const tokens: WordToken[] = [];
  let reversed = false;
  let sinceFlip = 0;
  let previous = '';
  for (let index = 0; index < tokenCount; index += 1) {
    const isDistractor = random() < level.distractorRatio;
    if (isDistractor) {
      const text = pickWord('distractor', random, previous);
      tokens.push({ text, category: 'distractor', reversed });
      previous = text;
      continue;
    }
    if (sinceFlip >= level.flipEvery) {
      reversed = !reversed;
      sinceFlip = 0;
    }
    const category: WordCategory = random() < 0.5 ? 'animal' : 'fruit';
    const text = pickWord(category, random, previous);
    tokens.push({ text, category, reversed });
    previous = text;
    sinceFlip += 1;
  }
  return tokens;
}

/** Animal starts on the left and fruit on the right; a reversal swaps both. */
export function correctSide(category: WordCategory, reversed: boolean): Side | null {
  if (category === 'distractor') return null;
  if (category === 'animal') return reversed ? 'right' : 'left';
  return reversed ? 'left' : 'right';
}

export type WordAnswerResult = 'correct' | 'wrong_side' | 'false_alarm' | 'miss' | 'none';

export function judgeWordAnswer(token: WordToken, side: Side | null): WordAnswerResult {
  const expected = correctSide(token.category, token.reversed);
  if (token.category === 'distractor') return side === null ? 'none' : 'false_alarm';
  if (side === null) return 'miss';
  return side === expected ? 'correct' : 'wrong_side';
}

export interface RuleReversalTally {
  totalWords: number;
  relevant: number;
  distractors: number;
  correct: number;
  misses: number;
  falseAlarms: number;
  wrongSides: number;
  distractorsClicked: number;
}

export const emptyRuleReversalTally = (): RuleReversalTally => ({
  totalWords: 0, relevant: 0, distractors: 0, correct: 0,
  misses: 0, falseAlarms: 0, wrongSides: 0, distractorsClicked: 0,
});

export function tallyWord(tally: RuleReversalTally, result: WordAnswerResult): RuleReversalTally {
  const next = { ...tally, totalWords: tally.totalWords + (result === 'none' || result === 'correct' || result === 'wrong_side' || result === 'false_alarm' || result === 'miss' ? 1 : 0) };
  if (result === 'correct') return { ...next, relevant: next.relevant + 1, correct: next.correct + 1 };
  if (result === 'miss') return { ...next, relevant: next.relevant + 1, misses: next.misses + 1 };
  if (result === 'wrong_side') return { ...next, relevant: next.relevant + 1, wrongSides: next.wrongSides + 1, falseAlarms: next.falseAlarms + 1 };
  if (result === 'false_alarm') return { ...next, distractors: next.distractors + 1, distractorsClicked: next.distractorsClicked + 1, falseAlarms: next.falseAlarms + 1 };
  return { ...next, distractors: next.distractors + 1 };
}

export interface RuleReversalScore {
  accuracy: number;
  falseAlarmRate: number;
  composite: number;
}

export function scoreRuleReversal(tally: RuleReversalTally): RuleReversalScore {
  const accuracy = tally.relevant > 0 ? tally.correct / tally.relevant : 0;
  const falseAlarmRate = tally.totalWords > 0 ? tally.falseAlarms / tally.totalWords : 0;
  return {
    accuracy,
    falseAlarmRate,
    composite: Math.max(0, accuracy - falseAlarmRate),
  };
}

export function encouragementForRule(score: RuleReversalScore): string {
  if (score.accuracy >= 0.9 && score.falseAlarmRate <= 0.1) return '规则换了也没被绕晕，耳朵和手配合得真好！';
  if (score.accuracy >= 0.7) return '大部分都拍对啦，规则反转后慢半拍也没关系。';
  return '先听清是动物还是水果，再看横幅的颜色，稳稳地拍。';
}

export interface RuleReversalRecord extends FocusTelemetryEvent {
  correct: number;
  relevant: number;
  falseAlarms: number;
  accuracy: number;
  falseAlarmRate: number;
  score: number;
}

const telemetry = createFocusTelemetry<RuleReversalRecord>(
  E2_GAME_ID, E2_TELEMETRY_VERSION, E2_STORAGE_KEY,
);

export const initRuleReversalTelemetry = telemetry.init;
export const pushRuleReversalTelemetry = telemetry.push;
export const readRuleReversalRecord = (): FocusRecord<RuleReversalRecord> => telemetry.read();
export const saveRuleReversalTelemetry = telemetry.save;

export function makeRuleReversalEvent(input: {
  type: RuleReversalRecord['type'];
  levelIndex: number;
  tally: RuleReversalTally;
  elapsedMs: number;
}): RuleReversalRecord {
  const score = scoreRuleReversal(input.tally);
  return {
    type: input.type,
    timestamp: new Date().toISOString(),
    accuracy: score.accuracy,
    elapsedMs: input.elapsedMs,
    misses: input.tally.misses,
    correct: input.tally.correct,
    relevant: input.tally.relevant,
    falseAlarms: input.tally.falseAlarms,
    falseAlarmRate: score.falseAlarmRate,
    score: Math.round(score.composite * 100),
  };
}
