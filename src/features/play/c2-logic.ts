import {
  CORSI_LADDER, adaptCorsiLevel, createCorsiTelemetry, makeCorsiConfig,
  makeCorsiEvent, parseCorsiConfig,
} from './corsi-logic';

export const C2_GAME_ID = 'C2';
export const C2_TELEMETRY_VERSION = 1;
export const C2_STORAGE_KEY = 'tt_c2';

/** Forward Corsi: sequence length 3 → 9, 60–90 second sessions. */
export const C2_CONFIG = makeCorsiConfig(CORSI_LADDER, 'forward', 75);

export function parseC2Config(search: string) {
  return parseCorsiConfig(search, C2_CONFIG, 'forward');
}

export function adaptC2Level(
  accuracies: readonly number[], currentIndex: number, levelCount: number,
): number {
  return adaptCorsiLevel(accuracies, currentIndex, levelCount);
}

export function makeC2Event(input: Parameters<typeof makeCorsiEvent>[0]) {
  return makeCorsiEvent(input);
}

const telemetry = createCorsiTelemetry(C2_GAME_ID, C2_TELEMETRY_VERSION, C2_STORAGE_KEY);

export const initC2Telemetry = telemetry.init;
export const pushC2Telemetry = telemetry.push;
export const readC2Record = telemetry.read;
export const saveC2Telemetry = telemetry.save;
