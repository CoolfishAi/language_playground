import {
  CORSI_LADDER, adaptCorsiLevel, createCorsiTelemetry, makeCorsiConfig,
  makeCorsiEvent, parseCorsiConfig,
} from './corsi-logic';

export const C3_GAME_ID = 'C3';
export const C3_TELEMETRY_VERSION = 1;
export const C3_STORAGE_KEY = 'tt_c3';

/** Reverse Corsi: sequence length 3 → 7, 60 second sessions, same board as C2. */
export const C3_LADDER = CORSI_LADDER.filter(level => level.span <= 7);
export const C3_CONFIG = makeCorsiConfig(C3_LADDER, 'reverse', 60);

export function parseC3Config(search: string) {
  return parseCorsiConfig(search, C3_CONFIG, 'reverse');
}

export function adaptC3Level(
  accuracies: readonly number[], currentIndex: number, levelCount: number,
): number {
  return adaptCorsiLevel(accuracies, currentIndex, levelCount);
}

export function makeC3Event(input: Parameters<typeof makeCorsiEvent>[0]) {
  return makeCorsiEvent(input);
}

const telemetry = createCorsiTelemetry(C3_GAME_ID, C3_TELEMETRY_VERSION, C3_STORAGE_KEY);

export const initC3Telemetry = telemetry.init;
export const pushC3Telemetry = telemetry.push;
export const readC3Record = telemetry.read;
export const saveC3Telemetry = telemetry.save;
