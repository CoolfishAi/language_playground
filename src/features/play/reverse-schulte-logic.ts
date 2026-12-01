import {
  adaptLevel, createFocusTelemetry, readBoundedInt,
  type FocusRecord, type FocusTelemetryEvent,
} from './focus-game-kit';
import { createSchulteRound } from './logic';

export const REVERSE_GAME_ID = 'A2';
export const REVERSE_TELEMETRY_VERSION = 1;
export const REVERSE_STORAGE_KEY = 'tt_a2';

export type ReverseRule = 'desc' | 'evenOdd';

export interface ReverseSchulteConfig {
  sizes: number[];
  startSize: number;
  rounds: number;
  switchEvery: number;
  bannerMs: number;
  timeLimitSec: number;
}

const ALL_SIZES = [4, 5, 6, 7] as const;

export const REVERSE_SCHULTE_CONFIG: ReverseSchulteConfig = {
  sizes: [4, 5, 6, 7],
  startSize: 5,
  rounds: 6,
  switchEvery: 3,
  bannerMs: 1500,
  timeLimitSec: 0,
};

export function parseReverseSchulteConfig(search: string): ReverseSchulteConfig {
  const params = new URLSearchParams(search);
  const requested = Number(params.get('size'));
  const startSize = ALL_SIZES.includes(requested as (typeof ALL_SIZES)[number]) ? requested : REVERSE_SCHULTE_CONFIG.startSize;
  return {
    sizes: [...ALL_SIZES],
    startSize,
    rounds: readBoundedInt(params, 'rounds', REVERSE_SCHULTE_CONFIG.rounds, 1, 12),
    switchEvery: readBoundedInt(params, 'switchEvery', REVERSE_SCHULTE_CONFIG.switchEvery, 1, 6),
    bannerMs: readBoundedInt(params, 'banner', REVERSE_SCHULTE_CONFIG.bannerMs, 0, 5000),
    timeLimitSec: readBoundedInt(params, 'limit', REVERSE_SCHULTE_CONFIG.timeLimitSec, 0, 300),
  };
}

export function adaptReverseLevel(accuracies: readonly number[], currentIndex: number, sizes: readonly number[]): number {
  return adaptLevel(accuracies, currentIndex, sizes);
}

/** Rules alternate every N rounds: descending first, then even-before-odd. */
export function ruleForRound(round: number, switchEvery: number): ReverseRule {
  if (!Number.isInteger(round) || round < 1) throw new Error('Round must be a positive integer');
  if (!Number.isInteger(switchEvery) || switchEvery < 1) throw new Error('Switch interval must be a positive integer');
  return Math.floor((round - 1) / switchEvery) % 2 === 0 ? 'desc' : 'evenOdd';
}

/** desc: N²→1. evenOdd: even numbers descending, then odd numbers descending. */
export function orderedTargets(rule: ReverseRule, size: number): number[] {
  if (!Number.isInteger(size) || size < 2) throw new Error('Schulte size must be an integer of at least 2');
  const total = size * size;
  if (rule === 'desc') return Array.from({ length: total }, (_, index) => total - index);
  const evens: number[] = [];
  const odds: number[] = [];
  for (let value = 1; value <= total; value++) (value % 2 === 0 ? evens : odds).push(value);
  return [...evens.reverse(), ...odds.reverse()];
}

export function createReverseBoard(size: number, random: () => number = Math.random): number[] {
  return createSchulteRound(size, random).values;
}

export function countRuleSwitches(rounds: number, switchEvery: number): number {
  let switches = 0;
  for (let round = 1; round < rounds; round++) if (round % switchEvery === 0) switches++;
  return switches;
}

export function scoreReverse(seconds: number, misses: number, switches: number): number {
  return seconds + misses + switches;
}

export interface ReverseTelemetryEvent extends FocusTelemetryEvent {
  size: number;
  round: number;
  rule: ReverseRule;
  switches: number;
}

export type ReverseRecord = FocusRecord<ReverseTelemetryEvent>;

const telemetry = createFocusTelemetry<ReverseTelemetryEvent>(
  REVERSE_GAME_ID, REVERSE_TELEMETRY_VERSION, REVERSE_STORAGE_KEY,
);

export const initReverseTelemetry = telemetry.init;
export const pushReverseTelemetry = telemetry.push;
export const readReverseRecord = telemetry.read;
export const saveReverseRecord = telemetry.save;
