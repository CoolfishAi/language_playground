import { describe, expect, it } from 'vitest';
import {
  FIREFLY_CONFIG, FIREFLY_FIELD, FIREFLY_GAME_ID, FIREFLY_LADDER,
  FIREFLY_MAX_WANDER_RAD, FIREFLY_RADIUS, FIREFLY_STORAGE_KEY, FIREFLY_TELEMETRY_VERSION,
  accuracyFirefly, adaptFireflyLevel, createFireflies, emptyDetachState,
  emptyFireflyTally, judgeFirefly, keepRateFirefly, makeFireflyEvent,
  moveFireflies, parseFireflyConfig, scoreFirefly,
  type FireflyLevel, type FireflyTally,
} from '@/features/play/firefly-logic';

const fixedRandom = (values: number[]): (() => number) => {
  let index = 0;
  return () => values[index++ % values.length];
};

describe('萤火虫场景与运动', () => {
  it('目标恒为 f0，干扰物数量准确，id 唯一', () => {
    for (const level of FIREFLY_LADDER) {
      const flies = createFireflies(level, fixedRandom([0.1, 0.4, 0.7, 0.9, 0.2, 0.55]));
      expect(flies).toHaveLength(1 + level.distractors);
      expect(flies[0].isTarget).toBe(true);
      expect(flies[0].id).toBe('f0');
      expect(flies.slice(1).every(fly => !fly.isTarget)).toBe(true);
      expect(new Set(flies.map(fly => fly.id)).size).toBe(flies.length);
    }
  });

  it('初始位置在场内，速度模长严格等于档位速度', () => {
    const level = FIREFLY_LADDER[2];
    const flies = createFireflies(level, fixedRandom([0.1, 0.4, 0.7, 0.9, 0.2, 0.55]));
    for (const fly of flies) {
      expect(fly.x).toBeGreaterThanOrEqual(FIREFLY_RADIUS);
      expect(fly.x).toBeLessThanOrEqual(FIREFLY_FIELD.width - FIREFLY_RADIUS);
      expect(fly.y).toBeGreaterThanOrEqual(FIREFLY_RADIUS);
      expect(fly.y).toBeLessThanOrEqual(FIREFLY_FIELD.height - FIREFLY_RADIUS);
      expect(Math.hypot(fly.vx, fly.vy)).toBeCloseTo(level.speed, 5);
    }
  });

  it('moveFireflies 按 dt 位移，四边反弹后不越界且方向翻转', () => {
    const level: FireflyLevel = { ...FIREFLY_LADDER[0], speed: 100, wanderMs: 10000, ramp: 0 };
    const fly = {
      id: 'f0', x: FIREFLY_RADIUS + 5, y: 200, vx: -100, vy: 0,
      isTarget: true, wanderInMs: 10000,
    };
    const [moved] = moveFireflies([fly], 100, level, FIREFLY_FIELD, FIREFLY_RADIUS, () => 0.5);
    expect(moved.x).toBe(FIREFLY_RADIUS);
    expect(moved.vx).toBe(100);
    expect(moved.x).toBeGreaterThanOrEqual(FIREFLY_RADIUS);
    const [right] = moveFireflies(
      [{ ...fly, x: FIREFLY_FIELD.width - FIREFLY_RADIUS - 1, vx: 100 }],
      100, level, FIREFLY_FIELD, FIREFLY_RADIUS, () => 0.5,
    );
    expect(right.x).toBe(FIREFLY_FIELD.width - FIREFLY_RADIUS);
    expect(right.vx).toBe(-100);
  });

  it('游走后速度模长不变（同速），注入随机数结果可复现', () => {
    const level: FireflyLevel = { ...FIREFLY_LADDER[0], speed: 80, wanderMs: 100 };
    const flies = createFireflies(level, fixedRandom([0.3, 0.5, 0.7, 0.1, 0.9]));
    const a = moveFireflies(flies, 120, level, FIREFLY_FIELD, FIREFLY_RADIUS, fixedRandom([1]));
    const b = moveFireflies(flies, 120, level, FIREFLY_FIELD, FIREFLY_RADIUS, fixedRandom([1]));
    expect(a).toEqual(b);
    for (const fly of a) {
      expect(Math.hypot(fly.vx, fly.vy)).toBeCloseTo(level.speed, 5);
    }
    // A nudge of exactly +FIREFLY_MAX_WANDER_RAD is allowed and bounded.
    expect(FIREFLY_MAX_WANDER_RAD).toBeLessThan(Math.PI / 2);
  });
});

describe('萤火虫参数与计分', () => {
  it('默认参数与 URL 覆盖、钳制，覆盖所有档位', () => {
    expect(parseFireflyConfig('')).toEqual(FIREFLY_CONFIG);
    const parsed = parseFireflyConfig(
      '?level=2&limit=2&mark=100&speed=40&distractors=6&detach=400&wander=200&ramp=0&grab=30&autohold=1',
    );
    expect(parsed.startLevel).toBe(2);
    expect(parsed.levels.every(level =>
      level.durationSec === 2 && level.markMs === 100 && level.speed === 40 &&
      level.distractors === 6 && level.detachGraceMs === 400 && level.wanderMs === 200 && level.ramp === 0,
    )).toBe(true);
    expect(parsed.grabMargin).toBe(30);
    expect(parsed.autohold).toBe(true);
    expect(parseFireflyConfig('?level=99').startLevel).toBe(4);
    expect(parseFireflyConfig('?speed=9999').levels[0].speed).toBe(400);
    expect(parseFireflyConfig('?mark=-1').levels[0].markMs).toBe(0);
    expect(parseFireflyConfig('?distractors=999').levels[0].distractors).toBe(40);
    expect(parseFireflyConfig('?ramp=999').levels[0].ramp).toBe(50);
  });

  it('保持率为 keep/(keep+fail+grace)，空 tally 为 1', () => {
    expect(keepRateFirefly(emptyFireflyTally())).toBe(1);
    expect(accuracyFirefly(emptyFireflyTally())).toBe(1);
    const tally: FireflyTally = { keepMs: 800, failMs: 100, graceMs: 100, detachCount: 1 };
    expect(keepRateFirefly(tally)).toBeCloseTo(0.8);
    expect(keepRateFirefly({ keepMs: 0, failMs: 500, graceMs: 500, detachCount: 2 })).toBe(0);
  });

  it('judgeFirefly 保持时只累加 keepMs 并重置 detach', () => {
    const result = judgeFirefly(
      emptyFireflyTally(), { active: true, elapsedMs: 1500, counted: false }, true, 100, 2000,
    );
    expect(result.tally.keepMs).toBe(100);
    expect(result.tally.graceMs).toBe(0);
    expect(result.detach).toEqual(emptyDetachState());
    expect(result.detachedNow).toBe(false);
  });

  it('judgeFirefly 短脱离只加 graceMs，不记 detachCount', () => {
    const result = judgeFirefly(emptyFireflyTally(), emptyDetachState(), false, 800, 2000);
    expect(result.tally.graceMs).toBe(800);
    expect(result.tally.failMs).toBe(0);
    expect(result.tally.detachCount).toBe(0);
    expect(result.detachedNow).toBe(false);
    expect(result.detach.active).toBe(true);
  });

  it('judgeFirefly 跨过宽限期记 1 次脱离并累加 failMs', () => {
    const first = judgeFirefly(emptyFireflyTally(), emptyDetachState(), false, 1800, 2000);
    expect(first.tally.graceMs).toBe(1800);
    expect(first.detachedNow).toBe(false);
    const second = judgeFirefly(first.tally, first.detach, false, 400, 2000);
    expect(second.tally.graceMs).toBe(2000);
    expect(second.tally.failMs).toBe(200);
    expect(second.tally.detachCount).toBe(1);
    expect(second.detachedNow).toBe(true);
  });

  it('judgeFirefly 同一 episode 不重复计数，重按后再脱离再记一次', () => {
    const a = judgeFirefly(emptyFireflyTally(), emptyDetachState(), false, 1000, 500);
    const b = judgeFirefly(a.tally, a.detach, false, 1000, 500);
    expect(b.tally.detachCount).toBe(1);
    const c = judgeFirefly(b.tally, b.detach, false, 1000, 500);
    expect(c.tally.detachCount).toBe(1);
    expect(c.detachedNow).toBe(false);
    const held = judgeFirefly(c.tally, c.detach, true, 100, 500);
    const d = judgeFirefly(held.tally, held.detach, false, 600, 500);
    expect(d.tally.detachCount).toBe(2);
    expect(d.detachedNow).toBe(true);
  });

  it('scoreFirefly 展示保持率与脱离次数', () => {
    const text = scoreFirefly({ keepMs: 920, failMs: 80, graceMs: 0, detachCount: 2 });
    expect(text).toContain('保持率 92%');
    expect(text).toContain('脱离 2 次');
  });
});

describe('萤火虫自适应与埋点', () => {
  it('最近三局 >90% 升档、<60% 降档、钳制，不足三局不变', () => {
    expect(adaptFireflyLevel([0.95, 0.92, 0.93], 0, 5)).toBe(1);
    expect(adaptFireflyLevel([0.4, 0.5, 0.55], 2, 5)).toBe(1);
    expect(adaptFireflyLevel([0.7, 0.8, 0.75], 2, 5)).toBe(2);
    expect(adaptFireflyLevel([0.99, 0.99, 0.99], 4, 5)).toBe(4);
    expect(adaptFireflyLevel([0.1, 0.1], 2, 5)).toBe(2);
  });

  it('makeFireflyEvent 的 misses 为脱离次数，accuracy 为保持率', () => {
    const tally: FireflyTally = { keepMs: 800, failMs: 100, graceMs: 100, detachCount: 2 };
    const event = makeFireflyEvent('end', tally, 1234, 3, keepRateFirefly(tally), 60);
    expect(event.misses).toBe(2);
    expect(event.accuracy).toBeCloseTo(0.8);
    expect(event.keepRate).toBeCloseTo(0.8);
    expect(event.detachCount).toBe(2);
    expect(event.keepMs).toBe(800);
    expect(event.failMs).toBe(100);
    expect(event.graceMs).toBe(100);
    expect(event.level).toBe(3);
    expect(event.durationSec).toBe(60);
    expect(event.elapsedMs).toBe(1234);
    expect(event.timestamp).toBeTruthy();
    expect(FIREFLY_STORAGE_KEY).toBe('tt_b3');
    expect(FIREFLY_GAME_ID).toBe('B3');
    expect(FIREFLY_TELEMETRY_VERSION).toBe(1);
  });
});
