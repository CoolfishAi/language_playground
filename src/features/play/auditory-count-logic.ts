import {
  adaptLevel, createFocusTelemetry, readBoundedInt, readBoundedNumber, readFlag,
  type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';
import { createSeededRandom, dateSeed, randomInt, shuffle } from './auditory-kit';

export const E1_GAME_ID = 'E1';
export const E1_TELEMETRY_VERSION = 1;
export const E1_STORAGE_KEY = 'tt_e1';

export interface AuditoryCountLevel {
  /** Speech rate 1.0 → 1.6; pitch is kept at 1. */
  rate: number;
  /** Target digit 0–9. */
  target: number;
  /** Target occurrences in a full 60-second round. */
  count: number;
  /** Background noise gain. */
  noise: number;
  /** One digit every slotMs. */
  slotMs: number;
  /** Digits that sound confusable with the target at this level. */
  similar: number[];
}

export const AUDITORY_COUNT_LADDER: readonly AuditoryCountLevel[] = [
  { rate: 1.0, target: 5, count: 8, noise: 0, slotMs: 1700, similar: [] },
  { rate: 1.2, target: 2, count: 9, noise: 0.1, slotMs: 1450, similar: [8] },
  { rate: 1.4, target: 1, count: 11, noise: 0.2, slotMs: 1200, similar: [7] },
  { rate: 1.6, target: 3, count: 13, noise: 0.32, slotMs: 1000, similar: [4] },
];

export interface AuditoryCountConfig {
  levels: AuditoryCountLevel[];
  startLevel: number;
  seconds: number;
  seed: string;
  voice: boolean;
  autosolve: boolean;
}

export const AUDITORY_COUNT_CONFIG: AuditoryCountConfig = {
  levels: AUDITORY_COUNT_LADDER.map(level => ({ ...level, similar: [...level.similar] })),
  startLevel: 0,
  seconds: 60,
  seed: '',
  voice: true,
  autosolve: false,
};

export function parseAuditoryCountConfig(search: string): AuditoryCountConfig {
  const params = new URLSearchParams(search);
  const levels = AUDITORY_COUNT_LADDER.map(level => ({ ...level, similar: [...level.similar] }));
  const level = readBoundedInt(params, 'level', AUDITORY_COUNT_CONFIG.startLevel, 0, levels.length - 1);
  const rate = params.has('rate')
    ? readBoundedNumber(params, 'rate', levels[level].rate, 0.9, 1.6) : null;
  const target = params.has('target')
    ? readBoundedInt(params, 'target', levels[level].target, 0, 9) : null;
  const count = params.has('count')
    ? readBoundedInt(params, 'count', levels[level].count, 1, 30) : null;
  const noise = params.has('noise')
    ? readBoundedNumber(params, 'noise', levels[level].noise, 0, 0.6) : null;
  const slot = params.has('slot')
    ? readBoundedInt(params, 'slot', levels[level].slotMs, 400, 3000) : null;
  for (const item of levels) {
    if (rate !== null) item.rate = rate;
    if (target !== null) item.target = target;
    if (count !== null) item.count = count;
    if (noise !== null) item.noise = noise;
    if (slot !== null) item.slotMs = slot;
  }
  const seconds = params.has('seconds')
    ? readBoundedInt(params, 'seconds', 60, 1, 180)
    : params.has('limit') ? readBoundedInt(params, 'limit', 60, 1, 180) : 60;
  return {
    levels,
    startLevel: level,
    seconds,
    seed: params.get('seed') || `${dateSeed()}e1`,
    voice: params.has('voice') ? readFlag(params, 'voice', true) : true,
    autosolve: readFlag(params, 'autosolve'),
  };
}

export function adaptAuditoryCountLevel(
  accuracies: readonly number[], currentIndex: number, levelCount: number,
): number {
  return adaptLevel(accuracies, currentIndex, Array.from({ length: levelCount }, (_, index) => index));
}

export interface DigitStream {
  target: number;
  tokens: number[];
  answer: number;
  seed: string;
}

/** Build a deterministic spoken digit stream and the exact target count inside it. */
export function createDigitStream(
  level: AuditoryCountLevel, seconds: number, seed: string,
): DigitStream {
  const random = createSeededRandom(seed);
  const tokenCount = Math.max(2, Math.ceil(seconds * 1000 / level.slotMs));
  const fullRatio = Math.min(1, seconds / 60);
  const targetTotal = Math.max(1, Math.min(
    tokenCount - 1,
    Math.round(level.count * fullRatio),
  ));
  const tokens: number[] = Array.from({ length: targetTotal }, () => level.target);
  while (tokens.length < tokenCount) {
    const useSimilar = level.similar.length > 0 && random() < 0.55;
    const similarChoices = level.similar.filter(digit => digit !== level.target);
    const choices = useSimilar && similarChoices.length > 0 ? similarChoices
      : Array.from({ length: 10 }, (_, index) => index)
        .filter(digit => digit !== level.target);
    if (choices.length === 0) {
      tokens.push(level.target);
      continue;
    }
    tokens.push(choices[randomInt(random, 0, choices.length - 1)]);
  }
  const order = shuffle(tokens, random);
  return {
    target: level.target,
    tokens: order,
    answer: order.filter(digit => digit === level.target).length,
    seed,
  };
}

export interface CountJudgement {
  error: number;
  accuracy: number;
  exact: boolean;
}

/** Score is the absolute counting error; accuracy is only used for the staircase. */
export function judgeDigitCount(input: number, answer: number): CountJudgement {
  const error = Math.abs(Math.round(input) - Math.round(answer));
  const base = Math.max(4, answer);
  return {
    error,
    accuracy: Math.max(0, Math.min(1, 1 - error / base)),
    exact: error === 0,
  };
}

export interface AuditoryCountRecord extends FocusTelemetryEvent {
  target: number;
  input: number;
  answer: number;
  error: number;
  score: number;
}

const telemetry = createFocusTelemetry<AuditoryCountRecord>(
  E1_GAME_ID, E1_TELEMETRY_VERSION, E1_STORAGE_KEY,
);

export const initAuditoryCountTelemetry = telemetry.init;
export const pushAuditoryCountTelemetry = telemetry.push;
export const readAuditoryCountRecord = (): FocusRecord<AuditoryCountRecord> => telemetry.read();
export const saveAuditoryCountTelemetry = telemetry.save;

export function makeAuditoryCountEvent(input: {
  type: AuditoryCountRecord['type'];
  levelIndex: number;
  target: number;
  answer: number;
  inputCount: number;
  elapsedMs: number;
}): AuditoryCountRecord {
  const judgement = judgeDigitCount(input.inputCount, input.answer);
  return {
    type: input.type,
    timestamp: new Date().toISOString(),
    accuracy: judgement.accuracy,
    elapsedMs: input.elapsedMs,
    misses: judgement.error,
    target: input.target,
    input: input.inputCount,
    answer: input.answer,
    error: judgement.error,
    score: judgement.error,
  };
}

export function encouragementForCount(error: number): string {
  if (error === 0) return '一个都没数错，你的小耳朵真灵！';
  if (error <= 2) return '差一点点就全对啦，再听一遍会更稳。';
  return '数字跑得有点快，先记住目标数字，再一个一个数。';
}
