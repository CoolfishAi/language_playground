import { describe, expect, it } from 'vitest';
import {
  CATCH_CONFIG, CATCH_FIELD, CATCH_GAME_ID, CATCH_LADDER, CATCH_STORAGE_KEY,
  CATCH_TELEMETRY_VERSION, accuracyCatch, adaptCatchBallLevel, boostAfterCatch,
  createCatchBall, describeCatch, emptyCatchTally, judgeCatchBall,
  makeCatchBallEvent, moveCatchBalls, parseCatchBallConfig, registerCatch, scoreCatch,
  type CatchBallConfig,
} from '@/features/play/catch-ball-logic';

const fixedRandom = (values: number[]): (() => number) => {
  let index = 0;
  return () => values[index++ % values.length];
};

describe('接住小球参数与运动', () => {
  it('默认三档速度为 1/1.6/2.5，最高档双球，漏球上限 3', () => {
    expect(parseCatchBallConfig('')).toEqual(CATCH_CONFIG);
    expect(CATCH_LADDER.map(level => level.speedMul)).toEqual([1, 1.6, 2.5]);
    expect(CATCH_LADDER.map(level => level.balls)).toEqual([1, 1, 2]);
    expect(CATCH_CONFIG.maxMisses).toBe(3);
    expect(CATCH_GAME_ID).toBe('B5');
    expect(CATCH_STORAGE_KEY).toBe('tt_b5');
    expect(CATCH_TELEMETRY_VERSION).toBe(1);
  });

  it('URL 覆盖所有档位并钳制，E2E 自动接/漏只在显式开启时生效', () => {
    const parsed = parseCatchBallConfig('?level=2&limit=2&speed=3&radius=30&balls=3&base=400&boost=4&step=0.2&shrink=0.1&maxmiss=5&paddle=120&autocatch=1');
    expect(parsed.startLevel).toBe(2);
    expect(parsed.levels.every(level =>
      level.durationSec === 2 && level.speedMul === 3 && level.radius === 30 && level.balls === 3)).toBe(true);
    expect(parsed).toMatchObject({
      baseSpeed: 400, paddleWidth: 120, boostEvery: 4,
      speedStep: 0.2, radiusStep: 0.1, maxMisses: 5, autocatch: true, automiss: false,
    });
    expect(parseCatchBallConfig('?level=99&limit=999&speed=0&radius=1&balls=9&maxmiss=0')).toMatchObject({
      startLevel: 2,
      maxMisses: 1,
    });
    expect(parseCatchBallConfig('?autocatch=0').autocatch).toBe(false);
  });

  it('小球从上方生成，速度模长与半径来自当前档位', () => {
    const ball = createCatchBall({ speed: 200, radius: 18 }, 7, CATCH_FIELD, fixedRandom([0.5, 1]));
    expect(ball.id).toBe('ball-7');
    expect(ball.radius).toBe(18);
    expect(ball.speed).toBe(200);
    expect(ball.y).toBe(-18);
    expect(ball.x).toBeGreaterThanOrEqual(18);
    expect(ball.x).toBeLessThanOrEqual(CATCH_FIELD.width - 18);
  });

  it('下落到场底不钳制，左右漂移在边界反弹', () => {
    const config: CatchBallConfig = { ...CATCH_CONFIG, field: { ...CATCH_FIELD } };
    const [left] = moveCatchBalls([{
      id: 'b', x: 15, y: 100, vx: -80, speed: 200, radius: 20,
    }], 100, config, CATCH_FIELD);
    expect(left.x).toBe(20);
    expect(left.vx).toBe(80);
    expect(left.y).toBe(120);
    const [right] = moveCatchBalls([{
      id: 'b', x: CATCH_FIELD.width - 19, y: 400, vx: 80, speed: 200, radius: 20,
    }], 100, config, CATCH_FIELD);
    expect(right.vx).toBe(-80);
    expect(right.y).toBe(420);
  });

  it('接球判定同时要求到达拍线和水平重叠', () => {
    const ball = { id: 'b', x: 100, y: 390, vx: 0, speed: 200, radius: 20 };
    expect(judgeCatchBall(ball, 100, CATCH_CONFIG, CATCH_FIELD)).toBe(true);
    expect(judgeCatchBall({ ...ball, y: 100 }, 100, CATCH_CONFIG, CATCH_FIELD)).toBe(false);
    expect(judgeCatchBall(ball, 20, CATCH_CONFIG, CATCH_FIELD)).toBe(false);
  });
});

describe('接住小球判分与埋点', () => {
  it('每接 5 球加速 10% 缩径 5%，并有速度/半径下限', () => {
    expect(boostAfterCatch(4, { speed: 200, radius: 20 }, CATCH_CONFIG)).toEqual({ speed: 200, radius: 20 });
    const boosted = boostAfterCatch(5, { speed: 200, radius: 20 }, CATCH_CONFIG);
    expect(boosted.speed).toBeCloseTo(220, 5);
    expect(boosted.radius).toBe(19);
    const capped = boostAfterCatch(10, { speed: 700, radius: 10 }, CATCH_CONFIG);
    expect(capped.speed).toBeLessThanOrEqual(CATCH_CONFIG.baseSpeed * 4);
    expect(capped.radius).toBe(10);
  });

  it('接住/漏球更新连击，漏球清零连击', () => {
    let tally = emptyCatchTally();
    tally = registerCatch(tally, true);
    tally = registerCatch(tally, true);
    tally = registerCatch(tally, false);
    tally = registerCatch(tally, true);
    expect(tally).toEqual({ catches: 3, misses: 1, streak: 1, bestStreak: 2 });
    expect(accuracyCatch(tally)).toBeCloseTo(0.75, 5);
    expect(scoreCatch(tally)).toBeCloseTo(0.77, 5);
    expect(describeCatch(tally)).toContain('最长连击 2');
    expect(accuracyCatch(emptyCatchTally())).toBe(0);
  });

  it('自适应沿用最近三局 >90% 升档、<60% 降档', () => {
    expect(adaptCatchBallLevel([], 0, 3)).toBe(0);
    expect(adaptCatchBallLevel([1, 1, 1], 0, 3)).toBe(1);
    expect(adaptCatchBallLevel([0, 0, 0], 2, 3)).toBe(1);
    expect(adaptCatchBallLevel([1, 1, 1], 2, 3)).toBe(2);
  });

  it('埋点事件含档位、球速、球径、球数与两类计数', () => {
    const config = parseCatchBallConfig('?level=2&balls=3');
    const tally = { catches: 5, misses: 2, streak: 1, bestStreak: 4 };
    const event = makeCatchBallEvent({
      type: 'end', config, levelIndex: 2, tally, elapsedMs: 1500, speed: 260, radius: 20,
    });
    expect(event).toMatchObject({
      type: 'end', accuracy: 5 / 7, elapsedMs: 1500, misses: 2,
      level: 3, catches: 5, bestStreak: 4, speed: 260, radius: 20, balls: 3,
    });
    expect(event.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});
