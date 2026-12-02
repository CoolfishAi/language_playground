import { describe, expect, it } from 'vitest';
import {
  FLASH_LADDER, FLASH_MIN_MS, accuracyFlash, adaptFlashLevel, createFlashBoard,
  emptyFlashTally, judgeFlashClick, makeFlashEvent, parseFlashConfig, roundAccuracy,
  scoreFlash, settleFlashRound, startFlashRound,
} from '@/features/play/flash-schulte-logic';

const seeded = (seed: number): (() => number) => {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
};

describe('C4 flash Schulte config', () => {
  it('goes 4×4→6×6 while flash shortens 400ms→150ms and never drops below 120ms', () => {
    expect(FLASH_LADDER).toHaveLength(6);
    expect(FLASH_LADDER[0]).toEqual({ size: 4, flashMs: 400 });
    expect(FLASH_LADDER[5]).toEqual({ size: 6, flashMs: 150 });
    for (const level of FLASH_LADDER) {
      expect(level.size).toBeGreaterThanOrEqual(4);
      expect(level.size).toBeLessThanOrEqual(6);
      expect(level.flashMs).toBeGreaterThanOrEqual(FLASH_MIN_MS);
    }
    for (let index = 1; index < FLASH_LADDER.length; index++) {
      expect(FLASH_LADDER[index].flashMs).toBeLessThanOrEqual(FLASH_LADDER[index - 1].flashMs);
    }
  });

  it('clamps level, grid and flash overrides', () => {
    const high = parseFlashConfig('?level=99&flash=10&size=99');
    expect(high.startLevel).toBe(FLASH_LADDER.length - 1);
    expect(high.levels[0].flashMs).toBe(FLASH_MIN_MS);
    expect(high.levels[0].size).toBe(8);
    const low = parseFlashConfig('?level=-3&flash=9999&size=1');
    expect(low.startLevel).toBe(0);
    expect(low.levels[0].flashMs).toBe(1200);
    expect(low.levels[0].size).toBe(3);
  });

  it('keeps the default 90 second limit and reads the E2E switches', () => {
    expect(parseFlashConfig('').timeLimitSec).toBe(90);
    expect(parseFlashConfig('?limit=12&autosolve=1&wrongfirst=1')).toMatchObject({
      timeLimitSec: 12, autosolve: true, wrongFirst: true,
    });
  });
});

describe('C4 board and taps', () => {
  it('fills every grid slot once with numbers 1..size²', () => {
    for (const size of [4, 5, 6]) {
      const board = createFlashBoard(size, seeded(size));
      expect(board).toHaveLength(size * size);
      expect(new Set(board.map(cell => cell.value)).size).toBe(size * size);
      expect(Math.min(...board.map(cell => cell.value))).toBe(1);
      expect(Math.max(...board.map(cell => cell.value))).toBe(size * size);
      for (const cell of board) {
        expect(cell.row).toBeGreaterThanOrEqual(0);
        expect(cell.row).toBeLessThan(size);
        expect(cell.col).toBeGreaterThanOrEqual(0);
        expect(cell.col).toBeLessThan(size);
      }
    }
  });

  it('requires 1→N order and a wrong tap never advances the sequence', () => {
    expect(judgeFlashClick([], 2, 9)).toEqual({ correct: false, completed: false });
    expect(judgeFlashClick([], 1, 9)).toEqual({ correct: true, completed: false });
    expect(judgeFlashClick([1, 2], 4, 9)).toEqual({ correct: false, completed: false });
    expect(judgeFlashClick([1, 2, 3], 4, 4)).toEqual({ correct: true, completed: true });
  });
});

describe('C4 scoring', () => {
  it('scores a round as correct taps over correct plus wrong taps', () => {
    expect(roundAccuracy(16, 0)).toBe(1);
    expect(roundAccuracy(16, 1)).toBeCloseTo(16 / 17);
    expect(roundAccuracy(0, 3)).toBe(0);
  });

  it('accumulates rounds, errors and accuracy; score is seconds plus errors', () => {
    let tally = emptyFlashTally();
    tally = startFlashRound(tally);
    tally = settleFlashRound(tally, 16, 0, true);
    tally = startFlashRound(tally);
    tally = settleFlashRound(tally, 16, 4, true);
    expect(tally.roundsStarted).toBe(2);
    expect(tally.roundsCompleted).toBe(2);
    expect(tally.errors).toBe(4);
    expect(accuracyFlash(tally)).toBeCloseTo((1 + 16 / 20) / 2);
    expect(scoreFlash(30_500, 4)).toBeCloseTo(34.5);
  });

  it('moves one level after three recorded rounds', () => {
    expect(adaptFlashLevel([], 0, 6)).toBe(0);
    expect(adaptFlashLevel([0.95, 0.92, 0.96], 2, 6)).toBe(3);
    expect(adaptFlashLevel([0.2, 0.4, 0.5], 3, 6)).toBe(2);
    expect(adaptFlashLevel([0.8, 0.8, 0.8], 2, 6)).toBe(2);
  });

  it('writes the prompt score and tap data into telemetry', () => {
    const config = parseFlashConfig('');
    const tally = settleFlashRound(startFlashRound(emptyFlashTally()), 16, 2, true);
    const event = makeFlashEvent({ type: 'end', config, levelIndex: 0, tally, elapsedMs: 45_600 });
    expect(event).toMatchObject({
      type: 'end', level: 1, size: 4, flashMs: 400, errors: 2, misses: 2,
      roundsStarted: 1, roundsCompleted: 1,
    });
    expect(event.accuracy).toBeCloseTo(16 / 18);
    expect(event.elapsedMs).toBe(45_600);
  });
});
