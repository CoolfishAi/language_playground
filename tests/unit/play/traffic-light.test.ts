import { describe, expect, it } from 'vitest';
import {
  TRAFFIC_CONFIG, TRAFFIC_LADDER, TRAFFIC_MAX_CONSECUTIVE_NO_GO,
  accuracyTraffic, adaptTrafficLevel, createTrafficSequence, emptyTrafficTally,
  falseAlarmRateTraffic, isReverseActive, judgeTraffic, makeTrafficEvent,
  missRateTraffic, parseTrafficConfig, scoreTraffic,
  type TrafficTally,
} from '@/features/play/traffic-light-logic';

const fixedRandom = (values: number[]): (() => number) => {
  let index = 0;
  return () => values[index++ % values.length];
};

describe('红绿灯试次序列', () => {
  it('每档试次数准确，No-Go 数量按比例四舍五入且两类分母均非零', () => {
    for (const level of TRAFFIC_LADDER) {
      const seq = createTrafficSequence(level, false, fixedRandom([0.1, 0.4, 0.7, 0.9, 0.2, 0.55]));
      expect(seq.trials).toHaveLength(level.trials);
      const noGo = seq.trials.filter(trial => trial.isNoGo).length;
      expect(noGo).toBe(Math.round(level.trials * level.noGoRatio));
      expect(noGo).toBeGreaterThan(0);
      expect(noGo).toBeLessThan(seq.trials.length);
    }
  });

  it('连续 No-Go 不超过 2 次', () => {
    const dense = { ...TRAFFIC_LADDER[4], noGoRatio: 0.6, trials: 40 };
    for (const seed of [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]) {
      const seq = createTrafficSequence(dense, false, fixedRandom([seed, 0.35, 0.65, 0.85, 0.15]));
      let run = 0;
      for (const trial of seq.trials) {
        run = trial.isNoGo ? run + 1 : 0;
        expect(run).toBeLessThanOrEqual(TRAFFIC_MAX_CONSECUTIVE_NO_GO);
      }
    }
  });

  it('普通灯：红灯=停(No-Go)、绿灯=走(Go)', () => {
    const seq = createTrafficSequence(TRAFFIC_LADDER[0], false, fixedRandom([0.1, 0.4, 0.7, 0.9]));
    for (const trial of seq.trials) {
      expect(trial.light).toBe(trial.isNoGo ? 'red' : 'green');
      expect(trial.expectedAction).toBe(trial.isNoGo ? 'stop' : 'go');
    }
  });

  it('反向灯由最高档或 reverse=1 开启，绿灯变 No-Go、红灯变 Go', () => {
    expect(TRAFFIC_LADDER[4].reverse).toBe(true);
    expect(isReverseActive(TRAFFIC_LADDER[0], false)).toBe(false);
    expect(isReverseActive(TRAFFIC_LADDER[0], true)).toBe(true);
    const seq = createTrafficSequence(TRAFFIC_LADDER[0], true, fixedRandom([0.1, 0.4, 0.7, 0.9]));
    expect(seq.reverse).toBe(true);
    for (const trial of seq.trials) {
      expect(trial.light).toBe(trial.isNoGo ? 'green' : 'red');
      expect(trial.expectedAction).toBe(trial.isNoGo ? 'stop' : 'go');
    }
  });

  it('非法试次数与比例被钳制，不抛错', () => {
    const seq = createTrafficSequence(
      { intervalMs: 500, noGoRatio: 2, trials: 1, reverse: false },
      false, fixedRandom([0.5]),
    );
    expect(seq.trials.length).toBe(2);
    expect(seq.trials.filter(t => t.isNoGo)).toHaveLength(1);
  });
});

describe('红绿灯参数与计分', () => {
  it('默认参数与 URL 覆盖、钳制', () => {
    expect(parseTrafficConfig('')).toEqual(TRAFFIC_CONFIG);
    const parsed = parseTrafficConfig('?level=2&trials=6&interval=0&nogo=0.5&limit=0&stimulus=1200&brake=0&reverse=1');
    expect(parsed.startLevel).toBe(2);
    expect(parsed.levels.every(level => level.trials === 6 && level.intervalMs === 0 && level.noGoRatio === 0.5)).toBe(true);
    expect(parsed.timeLimitSec).toBe(0);
    expect(parsed.stimulusMs).toBe(1200);
    expect(parsed.brakeMs).toBe(0);
    expect(parsed.reverseForced).toBe(true);
    expect(parseTrafficConfig('?level=99').startLevel).toBe(4);
    expect(parseTrafficConfig('?nogo=99').levels[0].noGoRatio).toBe(0.6);
    expect(parseTrafficConfig('?reverse=0').reverseForced).toBe(false);
  });

  it('虚警率 = 1 − accuracy，漏报率独立，空 tally 全部为 0/1', () => {
    const tally: TrafficTally = { goTotal: 8, goHits: 7, noGoTotal: 2, noGoHits: 1 };
    expect(falseAlarmRateTraffic(tally)).toBeCloseTo(0.5);
    expect(accuracyTraffic(tally)).toBeCloseTo(0.5);
    expect(missRateTraffic(tally)).toBeCloseTo(0.125);
    const empty = emptyTrafficTally();
    expect(falseAlarmRateTraffic(empty)).toBe(0);
    expect(missRateTraffic(empty)).toBe(0);
    expect(accuracyTraffic(empty)).toBe(1);
  });

  it('judgeTraffic 四种判定与超时分支', () => {
    const go = createTrafficSequence(TRAFFIC_LADDER[0], false, fixedRandom([0.5])) // guarantee both? override below
      .trials;
    const goTrial = { id: 'g', index: 0, light: 'green' as const, isNoGo: false, expectedAction: 'go' as const };
    const noGoTrial = { id: 'n', index: 1, light: 'red' as const, isNoGo: true, expectedAction: 'stop' as const };
    expect(go.length).toBeGreaterThan(0);
    expect(judgeTraffic(emptyTrafficTally(), goTrial, 'go')).toEqual({
      tally: { goTotal: 1, goHits: 1, noGoTotal: 0, noGoHits: 0 }, judgement: 'goHit',
    });
    expect(judgeTraffic(emptyTrafficTally(), goTrial, null).judgement).toBe('goMiss');
    expect(judgeTraffic(emptyTrafficTally(), goTrial, 'stop').judgement).toBe('goMiss');
    expect(judgeTraffic(emptyTrafficTally(), noGoTrial, 'stop')).toEqual({
      tally: { goTotal: 0, goHits: 0, noGoTotal: 1, noGoHits: 1 }, judgement: 'noGoCorrect',
    });
    expect(judgeTraffic(emptyTrafficTally(), noGoTrial, null).judgement).toBe('noGoCorrect');
    expect(judgeTraffic(emptyTrafficTally(), noGoTrial, 'go')).toEqual({
      tally: { goTotal: 0, goHits: 0, noGoTotal: 1, noGoHits: 0 }, judgement: 'falseAlarm',
    });
  });

  it('scoreTraffic 展示虚警与漏报百分比', () => {
    const text = scoreTraffic({ goTotal: 8, goHits: 7, noGoTotal: 2, noGoHits: 1 });
    expect(text).toContain('虚警 50%');
    expect(text).toContain('漏报 13%');
  });
});

describe('红绿灯自适应', () => {
  it('最近三局 >90% 升档、<60% 降档、钳制 0..4，不足三局不变', () => {
    expect(adaptTrafficLevel([0.95, 0.92, 0.93], 0, 5)).toBe(1);
    expect(adaptTrafficLevel([0.4, 0.5, 0.55], 2, 5)).toBe(1);
    expect(adaptTrafficLevel([0.7, 0.8, 0.75], 2, 5)).toBe(2);
    expect(adaptTrafficLevel([0.99, 0.99, 0.99], 4, 5)).toBe(4);
    expect(adaptTrafficLevel([0.1, 0.1], 2, 5)).toBe(2);
  });

  it('makeTrafficEvent 的 misses 字段填虚警次数', () => {
    const event = makeTrafficEvent('end', true, { goTotal: 8, goHits: 7, noGoTotal: 2, noGoHits: 1 }, 1234);
    expect(event.misses).toBe(1);
    expect(event.falseAlarmRate).toBeCloseTo(0.5);
    expect(event.missRate).toBeCloseTo(0.125);
    expect(event.reverse).toBe(true);
    expect(event.accuracy).toBeCloseTo(0.5);
    expect(event.elapsedMs).toBe(1234);
  });
});
