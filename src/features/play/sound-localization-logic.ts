import {
  adaptLevel, createFocusTelemetry, readBoundedInt, readBoundedNumber, readFlag,
  type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';
import { circularDistance, createSeededRandom, dateSeed, normalizeAngle, randomInt } from './auditory-kit';

export const E3_GAME_ID = 'E3';
export const E3_TELEMETRY_VERSION = 1;
export const E3_STORAGE_KEY = 'tt_e3';

export interface SoundLocalizationLevel {
  /** Angular separation between source positions: 90° → 15°. */
  precisionDeg: number;
  /** One trial window. */
  trialMs: number;
  noise: number;
}

export const SOUND_LOCALIZATION_LADDER: readonly SoundLocalizationLevel[] = [
  { precisionDeg: 90, trialMs: 3200, noise: 0.05 },
  { precisionDeg: 45, trialMs: 2900, noise: 0.14 },
  { precisionDeg: 30, trialMs: 2500, noise: 0.24 },
  { precisionDeg: 15, trialMs: 2200, noise: 0.34 },
];

export interface SoundLocalizationConfig {
  levels: SoundLocalizationLevel[];
  startLevel: number;
  seconds: number;
  seed: string;
  headphones: boolean;
  mute: boolean;
  autosolve: boolean;
}

export const SOUND_LOCALIZATION_CONFIG: SoundLocalizationConfig = {
  levels: SOUND_LOCALIZATION_LADDER.map(level => ({ ...level })),
  startLevel: 0,
  seconds: 45,
  seed: '',
  headphones: false,
  mute: false,
  autosolve: false,
};

export function parseSoundLocalizationConfig(search: string): SoundLocalizationConfig {
  const params = new URLSearchParams(search);
  const levels = SOUND_LOCALIZATION_LADDER.map(level => ({ ...level }));
  const level = readBoundedInt(params, 'level', 0, 0, levels.length - 1);
  const precision = params.has('precision')
    ? readBoundedInt(params, 'precision', levels[level].precisionDeg, 10, 90) : null;
  const trial = params.has('trial')
    ? readBoundedInt(params, 'trial', levels[level].trialMs, 1200, 5000) : null;
  const noise = params.has('noise')
    ? readBoundedNumber(params, 'noise', levels[level].noise, 0, 0.6) : null;
  for (const item of levels) {
    if (precision !== null) item.precisionDeg = precision;
    if (trial !== null) item.trialMs = trial;
    if (noise !== null) item.noise = noise;
  }
  const seconds = params.has('seconds')
    ? readBoundedInt(params, 'seconds', 45, 1, 180)
    : params.has('limit') ? readBoundedInt(params, 'limit', 45, 1, 180) : 45;
  return {
    levels,
    startLevel: level,
    seconds,
    seed: params.get('seed') || `${dateSeed()}e3`,
    headphones: params.has('headphones') ? readFlag(params, 'headphones') : false,
    mute: readFlag(params, 'mute'),
    autosolve: readFlag(params, 'autosolve'),
  };
}

export function adaptSoundLocalizationLevel(
  accuracies: readonly number[], currentIndex: number, levelCount: number,
): number {
  return adaptLevel(accuracies, currentIndex, Array.from({ length: levelCount }, (_, index) => index));
}

export interface LocalizationTrial {
  index: number;
  angle: number;
  sector: number;
}

/** Angles sit on the level's angular grid; 0° is front, 90° right, 180° back, 270° left. */
export function createLocalizationTrials(
  level: SoundLocalizationLevel, seconds: number, seed: string,
): LocalizationTrial[] {
  const random = createSeededRandom(seed);
  const sectors = Math.max(1, Math.round(360 / level.precisionDeg));
  const count = Math.max(2, Math.ceil(seconds * 1000 / level.trialMs));
  return Array.from({ length: count }, (_, index) => {
    const sector = randomInt(random, 0, sectors - 1);
    return { index, angle: normalizeAngle(sector * level.precisionDeg), sector };
  });
}

export const DIRECTION_SHORTCUTS = [
  { angle: 0, label: '前' },
  { angle: 45, label: '右前' },
  { angle: 90, label: '右' },
  { angle: 135, label: '右后' },
  { angle: 180, label: '后' },
  { angle: 225, label: '左后' },
  { angle: 270, label: '左' },
  { angle: 315, label: '左前' },
] as const;

export function directionLabel(angle: number): string {
  let closest: (typeof DIRECTION_SHORTCUTS)[number] = DIRECTION_SHORTCUTS[0];
  for (const item of DIRECTION_SHORTCUTS) {
    if (circularDistance(angle, item.angle) < circularDistance(angle, closest.angle)) closest = item;
  }
  return closest.label;
}

export interface LocalizationJudgement {
  errorDeg: number;
  correct: boolean;
}

export function judgeLocalization(
  selectedAngle: number, targetAngle: number, precisionDeg: number,
): LocalizationJudgement {
  const errorDeg = circularDistance(selectedAngle, targetAngle);
  return { errorDeg, correct: errorDeg <= precisionDeg };
}

export interface SoundLocalizationTally {
  correct: number;
  trials: number;
  totalError: number;
  answers: number;
}

export const emptyLocalizationTally = (): SoundLocalizationTally => ({
  correct: 0, trials: 0, totalError: 0, answers: 0,
});

export function tallyLocalization(
  tally: SoundLocalizationTally, judgement: LocalizationJudgement | null,
): SoundLocalizationTally {
  if (!judgement) return { ...tally, trials: tally.trials + 1 };
  return {
    correct: tally.correct + (judgement.correct ? 1 : 0),
    trials: tally.trials + 1,
    totalError: tally.totalError + judgement.errorDeg,
    answers: tally.answers + 1,
  };
}

export function localizationAccuracy(tally: SoundLocalizationTally): number {
  return tally.trials > 0 ? tally.correct / tally.trials : 0;
}

export function encouragementForLocalization(accuracy: number): string {
  if (accuracy >= 0.9) return '闭着眼睛也能找到声音，方向感真棒！';
  if (accuracy >= 0.7) return '大部分方向都找对啦，再听一次会更清楚。';
  return '先别急着点，听三下，让声音在耳朵里停一会儿。';
}

export interface SoundLocalizationRecord extends FocusTelemetryEvent {
  correct: number;
  trials: number;
  accuracy: number;
  totalError: number;
  score: number;
}

const telemetry = createFocusTelemetry<SoundLocalizationRecord>(
  E3_GAME_ID, E3_TELEMETRY_VERSION, E3_STORAGE_KEY,
);

export const initSoundLocalizationTelemetry = telemetry.init;
export const pushSoundLocalizationTelemetry = telemetry.push;
export const readSoundLocalizationRecord = (): FocusRecord<SoundLocalizationRecord> => telemetry.read();
export const saveSoundLocalizationTelemetry = telemetry.save;

export function makeSoundLocalizationEvent(input: {
  type: SoundLocalizationRecord['type'];
  levelIndex: number;
  tally: SoundLocalizationTally;
  elapsedMs: number;
}): SoundLocalizationRecord {
  const accuracy = localizationAccuracy(input.tally);
  return {
    type: input.type,
    timestamp: new Date().toISOString(),
    accuracy,
    elapsedMs: input.elapsedMs,
    misses: Math.max(0, input.tally.trials - input.tally.correct),
    correct: input.tally.correct,
    trials: input.tally.trials,
    totalError: Math.round(input.tally.totalError),
    score: Math.round(accuracy * 100),
  };
}
