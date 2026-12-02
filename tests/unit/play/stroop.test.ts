import { describe, expect, it } from 'vitest';
import {
  STROOP_COLORS, STROOP_LADDER, accuracyStroop, colorName, createTrial, createTrialBlock,
  describeStroop, emptyStroopTally, expectedColor, formatMs, interferenceStroop, judgeStroop,
  meanRt, paletteIds, planCongruentFlags, recordStroopSample, switchCostStroop,
  type StroopSample,
} from '@/features/play/stroop-logic';
import {
  D1_CONFIG, D1_GAME_ID, D1_STORAGE_KEY, D1_TELEMETRY_VERSION, adaptD1Level, makeD1Event,
  parseD1Config,
} from '@/features/play/d1-logic';

const fixedRandom = (values: number[]): (() => number) => {
  let index = 0;
  return () => values[index++ % values.length];
};

const sample = (overrides: Partial<StroopSample>): StroopSample => ({
  congruent: true, correct: true, rtMs: 500, scored: true, kind: 'repeat', ...overrides,
});

describe('Stroop 调色板与阶梯', () => {
  it('六个颜色、逐档解锁，选项不超过调色板', () => {
    expect(STROOP_COLORS.map(color => color.id)).toEqual(['red', 'yellow', 'blue', 'green', 'purple', 'orange']);
    expect(paletteIds(3)).toEqual(['red', 'yellow', 'blue']);
    expect(paletteIds(9)).toHaveLength(6);
    expect(colorName('blue')).toBe('蓝色');
    expect(STROOP_LADDER.map(level => level.palette)).toEqual([3, 4, 5, 6]);
    expect(STROOP_LADDER.map(level => Math.round(level.incongruent * 100))).toEqual([30, 45, 60, 70]);
    expect(STROOP_LADDER.map(level => level.options)).toEqual([3, 4, 5, 6]);
  });

  it('不一致比例按块取整，且不会连续三个不一致', () => {
    const low = planCongruentFlags(fixedRandom([0.2, 0.9, 0.4, 0.7]), STROOP_LADDER[0], 8);
    expect(low.filter(flag => !flag)).toHaveLength(2);
    const high = planCongruentFlags(fixedRandom([0.6, 0.1, 0.8, 0.3]), STROOP_LADDER[3], 8);
    expect(high.filter(flag => !flag)).toHaveLength(6);
    for (let index = 2; index < high.length; index += 1) {
      expect(high[index] || high[index - 1] || high[index - 2]).toBe(true);
    }
    expect(planCongruentFlags(() => 0.5, STROOP_LADDER[0], 1)).toHaveLength(1);
  });

  it('一致试次字义等于字色，不一致试次不同，选项唯一且含正确色', () => {
    const level = STROOP_LADDER[2];
    const congruent = createTrial(fixedRandom([0.4, 0.2, 0.8]), level, 0, true);
    expect(congruent.word).toBe(congruent.ink);
    const incongruent = createTrial(fixedRandom([0.4, 0.2, 0.8]), level, 1, false);
    expect(incongruent.word).not.toBe(incongruent.ink);
    for (const trial of [congruent, incongruent]) {
      expect(trial.options).toHaveLength(level.options);
      expect(new Set(trial.options).size).toBe(level.options);
      expect(trial.options).toContain(trial.ink);
      expect(trial.options.every(id => paletteIds(level.palette).includes(id))).toBe(true);
    }
  });

  it('整块试次长度与不一致数量符合档位，随机可复现', () => {
    const level = STROOP_LADDER[1];
    const a = createTrialBlock(fixedRandom([0.9, 0.1, 0.6, 0.2, 0.35]), level, 8);
    const b = createTrialBlock(fixedRandom([0.9, 0.1, 0.6, 0.2, 0.35]), level, 8);
    expect(a).toEqual(b);
    expect(a).toHaveLength(8);
    expect(a.filter(trial => !trial.congruent)).toHaveLength(Math.round(8 * level.incongruent));
    expect(a.map(trial => trial.index)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });
});

describe('D1 参数与判分', () => {
  it('默认 D1 配置与 URL 覆盖、钳制', () => {
    expect(parseD1Config('')).toEqual(D1_CONFIG);
    expect(D1_CONFIG.timeLimitSec).toBe(60);
    expect(D1_GAME_ID).toBe('D1');
    expect(D1_STORAGE_KEY).toBe('tt_d1');
    expect(D1_TELEMETRY_VERSION).toBe(1);

    const parsed = parseD1Config('?level=3&limit=1&palette=3&options=6&incongruent=0.9&labels=1&autosolve=1&wrongfirst=1');
    expect(parsed.startLevel).toBe(3);
    expect(parsed.timeLimitSec).toBe(1);
    expect(parsed.levels.every(level => level.palette === 3 && level.options === 3)).toBe(true);
    expect(parsed.levels.every(level => level.incongruent === 0.9)).toBe(true);
    expect(parsed).toMatchObject({ labels: true, autosolve: true, wrongFirst: true });

    const clamped = parseD1Config('?level=99&limit=0&palette=1&options=9&incongruent=2');
    expect(clamped.startLevel).toBe(3);
    expect(clamped.timeLimitSec).toBe(1);
    expect(clamped.levels[0]).toMatchObject({ palette: 2, options: 2, incongruent: 1 });
  });

  it('D1 按字的颜色作答，答错不计正确', () => {
    const trial = createTrial(fixedRandom([0.1, 0.5, 0.9]), STROOP_LADDER[1], 0, false);
    expect(expectedColor(trial, 'ink')).toBe(trial.ink);
    expect(expectedColor(trial, 'meaning')).toBe(trial.word);
    expect(judgeStroop(trial, 'ink', trial.ink)).toBe(true);
    expect(judgeStroop(trial, 'ink', trial.word)).toBe(false);
    expect(judgeStroop(trial, 'meaning', trial.word)).toBe(true);
  });

  it('样本累计正确率、错误数与两类反应时，未计分热身被忽略', () => {
    let tally = emptyStroopTally();
    tally = recordStroopSample(tally, sample({ congruent: true, rtMs: 400 }));
    tally = recordStroopSample(tally, sample({ congruent: false, rtMs: 700 }));
    tally = recordStroopSample(tally, sample({ congruent: true, correct: false, rtMs: 900 }));
    const untouched = recordStroopSample(tally, sample({ correct: false, scored: false }));
    expect(untouched).toBe(tally);
    expect(tally).toMatchObject({ total: 3, correct: 2, misses: 1 });
    expect(accuracyStroop(tally)).toBeCloseTo(2 / 3, 5);
    expect(tally.congruentRt).toEqual([400]);
    expect(tally.incongruentRt).toEqual([700]);
    expect(interferenceStroop(tally)).toBe(300);
    expect(formatMs(300)).toBe('300 毫秒');
    expect(describeStroop(tally)).toContain('300 毫秒');
  });

  it('样本不足时干扰量与切换代价返回空，不用 0 冒充', () => {
    const onlyCongruent = recordStroopSample(emptyStroopTally(), sample({ congruent: true }));
    expect(interferenceStroop(onlyCongruent)).toBeNull();
    expect(formatMs(null)).toBe('样本不足');
    const onlyRepeat = recordStroopSample(emptyStroopTally(), sample({ kind: 'repeat', rtMs: 500 }));
    expect(switchCostStroop(onlyRepeat)).toBeNull();
    const mixed = recordStroopSample(onlyRepeat, sample({ kind: 'switch', rtMs: 800 }));
    expect(switchCostStroop(mixed)).toBe(300);
    expect(accuracyStroop(emptyStroopTally())).toBe(0);
    expect(meanRt([])).toBe(0);
  });

  it('埋点事件带档位、调色板、选项、干扰比例与试次', () => {
    const config = parseD1Config('?level=2&palette=4&options=4');
    let tally = emptyStroopTally();
    tally = recordStroopSample(tally, sample({ congruent: true, rtMs: 400 }));
    tally = recordStroopSample(tally, sample({ congruent: false, rtMs: 700 }));
    tally = recordStroopSample(tally, sample({ correct: false }));
    const event = makeD1Event({ type: 'end', config, levelIndex: 2, tally, elapsedMs: 3200 });
    expect(event).toMatchObject({
      type: 'end', accuracy: accuracyStroop(tally), elapsedMs: 3200, misses: 1,
      level: 3, palette: 4, options: 4, incongruent: config.levels[2].incongruent, trials: 3,
    });
    expect(event.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('自适应沿用最近三局 >90% 升档、<60% 降档', () => {
    expect(adaptD1Level([], 0)).toBe(0);
    expect(adaptD1Level([1, 1, 1], 0)).toBe(1);
    expect(adaptD1Level([0.2, 0.1, 0.3], 3)).toBe(2);
    expect(adaptD1Level([1, 1, 1], 3)).toBe(3);
  });
});
