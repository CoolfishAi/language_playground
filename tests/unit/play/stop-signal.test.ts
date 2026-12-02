import { describe, expect, it } from 'vitest';
import {
  STOP_CONFIG, STOP_LADDER, STOP_MAX_CONSECUTIVE, STOP_STORAGE_KEY,
  accuracyStop, adaptStopLevel, averageRT, averageSSD, createStopSequence,
  emptyStopTally, judgeStop, makeStopEvent, nextSSD, parseStopConfig,
  scoreStop, ssrtStop, stopSuccessRate,
  type StopTally, type StopTrial,
} from '@/features/play/stop-signal-logic';

const fixedRandom = (values: number[]): (() => number) => {
  let index = 0;
  return () => values[index++ % values.length];
};

const goTrial: StopTrial = { id: 'g', index: 0, isStop: false, expectedAction: 'go' };
const stopTrial: StopTrial = { id: 's', index: 1, isStop: true, expectedAction: 'stop' };

describe('急刹车试次序列', () => {
  it('每档试次数准确，stop 数量按比例四舍五入且两类分母均非零', () => {
    for (const level of STOP_LADDER) {
      const seq = createStopSequence(level, fixedRandom([0.1, 0.4, 0.7, 0.9, 0.2, 0.55]));
      expect(seq.trials).toHaveLength(level.trials);
      const stops = seq.trials.filter(trial => trial.isStop).length;
      expect(stops).toBe(Math.round(level.trials * level.stopRatio));
      expect(stops).toBeGreaterThan(0);
      expect(stops).toBeLessThan(seq.trials.length);
    }
  });

  it('连续 stop 试次不超过 2 次', () => {
    const dense = { ...STOP_LADDER[4], stopRatio: 0.6, trials: 40 };
    for (const seed of [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]) {
      const seq = createStopSequence(dense, fixedRandom([seed, 0.35, 0.65, 0.85, 0.15]));
      let run = 0;
      for (const trial of seq.trials) {
        run = trial.isStop ? run + 1 : 0;
        expect(run).toBeLessThanOrEqual(STOP_MAX_CONSECUTIVE);
      }
    }
  });

  it('stop/go 映射一致，序列不携带 X 时机字段', () => {
    const seq = createStopSequence(STOP_LADDER[0], fixedRandom([0.1, 0.4, 0.7, 0.9]));
    for (const trial of seq.trials) {
      expect(trial.expectedAction).toBe(trial.isStop ? 'stop' : 'go');
      expect('ssd' in trial).toBe(false);
    }
  });

  it('非法试次数与比例被钳制，不抛错', () => {
    const seq = createStopSequence(
      { stopRatio: 2, trials: 1, isiMs: 500, goWindowMs: 1000 },
      fixedRandom([0.5]),
    );
    expect(seq.trials.length).toBe(2);
    expect(seq.trials.filter(t => t.isStop)).toHaveLength(1);
  });
});

describe('急刹车参数与计分', () => {
  it('默认参数与 URL 覆盖、钳制，覆盖所有档位', () => {
    expect(parseStopConfig('')).toEqual(STOP_CONFIG);
    const parsed = parseStopConfig(
      '?level=2&trials=6&isi=0&go=2500&stopratio=0.5&limit=0&ssd=300&ssdstep=50&ssdmin=50&ssdmax=800&stopwait=150&brake=0',
    );
    expect(parsed.startLevel).toBe(2);
    expect(parsed.levels.every(level =>
      level.trials === 6 && level.isiMs === 0 && level.goWindowMs === 2500 && level.stopRatio === 0.5,
    )).toBe(true);
    expect(parsed.timeLimitSec).toBe(0);
    expect(parsed.ssdStartMs).toBe(300);
    expect(parsed.ssdStepMs).toBe(50);
    expect(parsed.ssdMinMs).toBe(50);
    expect(parsed.ssdMaxMs).toBe(800);
    expect(parsed.stopWaitMs).toBe(150);
    expect(parsed.brakeMs).toBe(0);
    expect(parseStopConfig('?level=99').startLevel).toBe(4);
    expect(parseStopConfig('?stopratio=99').levels[0].stopRatio).toBe(0.6);
  });

  it('accuracy=Go 命中率、stop 成功率独立，空 tally 为 1/0', () => {
    const tally: StopTally = {
      goTotal: 8, goHits: 7, stopTotal: 4, stopHits: 2, rtSamples: [400, 500], ssdSamples: [250, 300], falseStarts: 0, failedStops: 2,
    };
    expect(accuracyStop(tally)).toBeCloseTo(0.875);
    expect(stopSuccessRate(tally)).toBeCloseTo(0.5);
    const empty = emptyStopTally();
    expect(accuracyStop(empty)).toBe(1);
    expect(stopSuccessRate(empty)).toBe(0);
  });

  it('judgeStop 五种判定与超时分支，采集 RT/SSD 样本', () => {
    expect(judgeStop(emptyStopTally(), goTrial, { xShown: false, timedOut: false, rtMs: 420 })).toEqual({
      tally: { goTotal: 1, goHits: 1, stopTotal: 0, stopHits: 0, rtSamples: [420], ssdSamples: [], falseStarts: 0, failedStops: 0 },
      judgement: 'goHit',
    });
    expect(judgeStop(emptyStopTally(), goTrial, { xShown: false, timedOut: true }).judgement).toBe('goMiss');
    expect(judgeStop(emptyStopTally(), stopTrial, { xShown: true, timedOut: true, ssdMs: 300 })).toEqual({
      tally: { goTotal: 0, goHits: 0, stopTotal: 1, stopHits: 1, rtSamples: [], ssdSamples: [300], falseStarts: 0, failedStops: 0 },
      judgement: 'stopCorrect',
    });
    const failed = judgeStop(emptyStopTally(), stopTrial, { xShown: true, timedOut: false, ssdMs: 300 });
    expect(failed.judgement).toBe('failedStop');
    expect(failed.tally.failedStops).toBe(1);
    expect(failed.tally.falseStarts).toBe(0);
    const early = judgeStop(emptyStopTally(), stopTrial, { xShown: false, timedOut: false, ssdMs: 300 });
    expect(early.judgement).toBe('falseStart');
    expect(early.tally.falseStarts).toBe(1);
    expect(early.tally.failedStops).toBe(0);
    expect(judgeStop(emptyStopTally(), stopTrial, { xShown: false, timedOut: false }).tally.ssdSamples)
      .toEqual([]);
  });

  it('nextSSD 1-up-1-down 收敛并钳制 50..1000', () => {
    expect(nextSSD(250, true, STOP_CONFIG)).toBe(300);
    expect(nextSSD(250, false, STOP_CONFIG)).toBe(200);
    expect(nextSSD(1000, true, STOP_CONFIG)).toBe(1000);
    expect(nextSSD(50, false, STOP_CONFIG)).toBe(50);
  });

  it('averageRT / averageSSD / ssrtStop 计算，空样本返回 0', () => {
    const tally: StopTally = {
      goTotal: 2, goHits: 2, stopTotal: 2, stopHits: 1, rtSamples: [400, 600], ssdSamples: [250, 350], falseStarts: 0, failedStops: 1,
    };
    expect(averageRT(tally)).toBeCloseTo(500);
    expect(averageSSD(tally)).toBeCloseTo(300);
    expect(ssrtStop(tally)).toBeCloseTo(200);
    expect(averageRT(emptyStopTally())).toBe(0);
    expect(averageSSD(emptyStopTally())).toBe(0);
    expect(ssrtStop(emptyStopTally())).toBe(0);
  });

  it('scoreStop 展示 Go 命中、成功抑制与 SSRT', () => {
    const text = scoreStop({
      goTotal: 8, goHits: 7, stopTotal: 4, stopHits: 2, rtSamples: [400, 500], ssdSamples: [250, 300], falseStarts: 0, failedStops: 2,
    });
    expect(text).toContain('Go 命中 88%');
    expect(text).toContain('成功抑制 50%');
    expect(text).toContain('SSRT 175ms');
  });
});

describe('急刹车自适应与埋点', () => {
  it('最近三局 >90% 升档、<60% 降档、钳制 0..4，不足三局不变', () => {
    expect(adaptStopLevel([0.95, 0.92, 0.93], 0, 5)).toBe(1);
    expect(adaptStopLevel([0.4, 0.5, 0.55], 2, 5)).toBe(1);
    expect(adaptStopLevel([0.7, 0.8, 0.75], 2, 5)).toBe(2);
    expect(adaptStopLevel([0.99, 0.99, 0.99], 4, 5)).toBe(4);
    expect(adaptStopLevel([0.1, 0.1], 2, 5)).toBe(2);
  });

  it('makeStopEvent 的 misses 为冲过头次数，accuracy 为 Go 命中率', () => {
    const tally: StopTally = {
      goTotal: 8, goHits: 7, stopTotal: 4, stopHits: 2, rtSamples: [400, 500], ssdSamples: [250, 300], falseStarts: 0, failedStops: 2,
    };
    const event = makeStopEvent('end', tally, 1234, 300);
    expect(event.misses).toBe(2);
    expect(event.accuracy).toBeCloseTo(0.875);
    expect(event.stopSuccessRate).toBeCloseTo(0.5);
    expect(event.averageRT).toBeCloseTo(450);
    expect(event.averageSSD).toBeCloseTo(275);
    expect(event.ssrt).toBeCloseTo(175);
    expect(event.ssdMs).toBe(300);
    expect(event.elapsedMs).toBe(1234);
    expect(STOP_STORAGE_KEY).toBe('tt_b2');
  });
});
