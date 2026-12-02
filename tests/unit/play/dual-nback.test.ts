import { describe, expect, it } from 'vitest';
import {
  NBACK_LADDER, NBACK_LETTERS, adaptNbackLevel, answerIsCorrect, createNbackTrials,
  emptyNbackTally, letterAccuracy, makeNbackEvent, overallAccuracy, parseNbackConfig,
  positionAccuracy, tallyNback, trialCount, truthFor, type NbackAnswer, type NbackTrial,
} from '@/features/play/dual-nback-logic';

const makeTrial = (
  index: number, position: number, letter: number, posMatch: boolean, letterMatch: boolean,
): NbackTrial => ({ index, position, letter, posMatch, letterMatch });

describe('C5 n-back config', () => {
  it('goes single-stream N=1→3 and only the last level defaults to dual', () => {
    expect(NBACK_LADDER).toHaveLength(6);
    expect(NBACK_LADDER[0]).toMatchObject({ n: 1, trialMs: 2600, dual: false });
    expect(NBACK_LADDER[5]).toMatchObject({ n: 3, trialMs: 1400, dual: true });
    expect(NBACK_LETTERS).toHaveLength(6);
  });

  it('uses 20+N trials per stream unless overridden', () => {
    const base = parseNbackConfig('');
    expect(trialCount(base, base.levels[0])).toBe(21);
    expect(trialCount(base, base.levels[4])).toBe(23);
    const short = parseNbackConfig('?level=2&trials=6');
    expect(trialCount(short, short.levels[2])).toBe(6);
  });

  it('clamps N, trial duration, level and limit; reads dual/voice/autosolve switches', () => {
    const config = parseNbackConfig('?level=99&n=9&trialms=99&limit=999&dual=1&voice=0&autosolve=1&wrongfirst=1');
    expect(config.startLevel).toBe(NBACK_LADDER.length - 1);
    expect(config.levels[0].n).toBe(3);
    expect(config.levels[0].trialMs).toBe(800);
    expect(config.timeLimitSec).toBe(300);
    expect(config.dualAllowed).toBe(true);
    expect(config.voice).toBe(false);
    expect(config.autosolve).toBe(true);
    expect(config.wrongFirst).toBe(true);
    const loose = parseNbackConfig('?level=-1&n=0&trialms=9999&limit=0');
    expect(loose.startLevel).toBe(0);
    expect(loose.levels[0].n).toBe(1);
    expect(loose.levels[0].trialMs).toBe(4000);
    expect(loose.timeLimitSec).toBe(1);
    expect(loose.voice).toBe(true);
    expect(loose.dualAllowed).toBe(false);
  });
});

describe('C5 trial stream', () => {
  it('is deterministic for a seed and compares with N steps back', () => {
    const first = createNbackTrials(2, 22, 'seed-c5');
    const second = createNbackTrials(2, 22, 'seed-c5');
    expect(first).toEqual(second);
    expect(first).toHaveLength(22);
    for (const trial of first) {
      expect(trial.position).toBeGreaterThanOrEqual(0);
      expect(trial.position).toBeLessThan(9);
      expect(trial.letter).toBeGreaterThanOrEqual(0);
      expect(trial.letter).toBeLessThan(6);
      if (trial.index < 2) {
        expect(trial.posMatch).toBe(false);
        expect(trial.letterMatch).toBe(false);
        expect(truthFor(trial, 2, 'position')).toBeNull();
      } else {
        expect(trial.posMatch).toBe(trial.position === first[trial.index - 2].position);
        expect(trial.letterMatch).toBe(trial.letter === first[trial.index - 2].letter);
      }
    }
  });

  it('keeps both streams active and leaves room for matches', () => {
    const trials = createNbackTrials(1, 21, 'seed-match');
    const scorable = trials.slice(1);
    const posMatches = scorable.filter(trial => trial.posMatch).length;
    const letterMatches = scorable.filter(trial => trial.letterMatch).length;
    expect(posMatches).toBeGreaterThan(0);
    expect(letterMatches).toBeGreaterThan(0);
    expect(posMatches).toBeLessThan(scorable.length);
    expect(letterMatches).toBeLessThan(scorable.length);
  });

  it('maps answers to truth', () => {
    expect(answerIsCorrect(true, 'same')).toBe(true);
    expect(answerIsCorrect(true, 'diff')).toBe(false);
    expect(answerIsCorrect(false, 'diff')).toBe(true);
    expect(truthFor(makeTrial(0, 0, 0, false, false), 1, 'position')).toBeNull();
    expect(truthFor(makeTrial(3, 0, 0, true, false), 1, 'letter')).toBe(false);
  });
});

describe('C5 scoring', () => {
  const trials = [
    makeTrial(0, 0, 0, false, false),
    makeTrial(1, 4, 4, true, false),
    makeTrial(2, 2, 2, false, true),
  ];

  it('ignores the first N warm-up trials', () => {
    const tally = tallyNback(trials, 1, 1, [null, null, null], [null, null, null], true);
    expect(tally.scorable).toBe(0);
    expect(positionAccuracy(tally)).toBe(0);
  });

  it('scores position and letter separately, counting misses as wrong', () => {
    const pos: (NbackAnswer | null)[] = [null, 'same', 'same'];
    const letter: (NbackAnswer | null)[] = [null, 'same', null];
    const tally = tallyNback(trials, 1, 3, pos, letter, true);
    expect(tally.scorable).toBe(2);
    expect(tally.correctPos).toBe(1);
    expect(tally.wrongPos).toBe(1);
    expect(tally.correctLetter).toBe(0);
    expect(tally.wrongLetter).toBe(1);
    expect(tally.missedLetter).toBe(1);
    expect(positionAccuracy(tally)).toBe(0.5);
    expect(letterAccuracy(tally)).toBe(0);
    expect(overallAccuracy(tally)).toBe(0.25);
  });

  it('treats single-stream score as position accuracy only', () => {
    const pos: (NbackAnswer | null)[] = [null, 'same', 'diff'];
    const tally = tallyNback(trials, 1, 3, pos, [null, null, null], false);
    expect(overallAccuracy(tally)).toBe(1);
    expect(letterAccuracy(tally)).toBe(0);
  });

  it('moves one level after three recorded sessions', () => {
    expect(adaptNbackLevel([], 0, 6)).toBe(0);
    expect(adaptNbackLevel([0.95, 0.91, 0.93], 2, 6)).toBe(3);
    expect(adaptNbackLevel([0.3, 0.4, 0.5], 4, 6)).toBe(3);
    expect(adaptNbackLevel([0.8, 0.8, 0.8], 2, 6)).toBe(2);
  });

  it('writes stream accuracies and misses into telemetry', () => {
    const config = parseNbackConfig('?level=5&n=2&trials=22&dual=1');
    const tally = tallyNback(trials, 1, 3, [null, 'same', 'same'], [null, 'same', null], true);
    const event = makeNbackEvent({
      type: 'end', config, levelIndex: 5, dual: true, trials: 22, presented: 3, tally, elapsedMs: 42_000,
    });
    expect(event).toMatchObject({
      type: 'end', level: 6, n: 2, dual: true, trials: 22, presented: 3, scorable: 2, misses: 3,
    });
    expect(event.accuracy).toBe(0.25);
  });

  it('keeps the empty tally shape stable for start events', () => {
    expect(emptyNbackTally(true)).toMatchObject({ scorable: 0, dual: true });
  });
});
