import { describe, expect, it } from 'vitest';
import {
  D5_GAME_ID, D5_LADDER, D5_STORAGE_KEY, D5_TELEMETRY_VERSION,
  adaptD5Level, averageD5Rt, buildD5Round, buildOptions, d5Accuracy, describeD5,
  emptyD5Tally, explainD5, judgeD5, makeD5Event, parseD5Config, recordD5Sample,
} from '@/features/play/d5-logic';

const specOf = (family: 'arith' | 'alternate' | 'square' | 'combo', max: number) => ({
  max,
  families: [family] as const,
});

describe('D5 配置与规律族', () => {
  it('默认 60 秒，数域按年级放大，规律族从等差扩到组合', () => {
    expect(parseD5Config('')).toMatchObject({ startLevel: 0, timeLimitSec: 60, autosolve: false });
    expect(D5_GAME_ID).toBe('D5');
    expect(D5_STORAGE_KEY).toBe('tt_d5');
    expect(D5_TELEMETRY_VERSION).toBe(1);
    expect(D5_LADDER.map(level => level.max)).toEqual([10, 20, 50, 100, 100]);
    expect(D5_LADDER.map(level => level.families.length)).toEqual([1, 2, 3, 4, 3]);
  });

  it('URL 覆盖并钳制 max 5–200、limit 20–300', () => {
    const parsed = parseD5Config('?level=3&max=30&limit=10&autosolve=1');
    expect(parsed.startLevel).toBe(3);
    expect(parsed.timeLimitSec).toBe(20);
    expect(parsed.levels.every(level => level.max === 30)).toBe(true);
    expect(parsed.autosolve).toBe(true);

    const clamped = parseD5Config('?level=99&max=999');
    expect(clamped.startLevel).toBe(4);
    expect(clamped.levels[0].max).toBe(200);
  });

  it('等差规律：相邻差恒定，答案往前再走一步', () => {
    const round = buildD5Round(1, specOf('arith', 50), 0);
    expect(round.family).toBe('arith');
    expect(round.terms).toHaveLength(4);
    const step = round.terms[1] - round.terms[0];
    expect(round.terms[2] - round.terms[1]).toBe(step);
    expect(round.terms[3] - round.terms[2]).toBe(step);
    expect(round.answer).toBe(round.terms[3] + step);
  });

  it('交替规律：加数一大一小轮换', () => {
    const round = buildD5Round(2, specOf('alternate', 50), 0);
    expect(round.family).toBe('alternate');
    const first = round.terms[1] - round.terms[0];
    const second = round.terms[2] - round.terms[1];
    expect(first).not.toBe(second);
    expect(round.terms[3] - round.terms[2]).toBe(first);
    expect(round.answer).toBe(round.terms[3] + second);
  });

  it('平方与组合规律：1/4/9/16 → 25，t(n) = 2·t(n−1) + 1', () => {
    const square = buildD5Round(0, specOf('square', 50), 0);
    expect(square.terms).toEqual([1, 4, 9, 16]);
    expect(square.answer).toBe(25);

    const combo = buildD5Round(0, specOf('combo', 100), 0.3);
    expect(combo.family).toBe('combo');
    for (let index = 1; index < combo.terms.length; index += 1) {
      expect(combo.terms[index]).toBe(combo.terms[index - 1] * 2 + 1);
    }
    expect(combo.answer).toBe(combo.terms[3] * 2 + 1);
  });

  it('四个选项互不相同且一定包含正确答案', () => {
    for (let index = 0; index < 12; index += 1) {
      const round = buildD5Round(index, D5_LADDER[3], index / 12);
      expect(round.options).toHaveLength(4);
      expect(new Set(round.options).size).toBe(4);
      expect(round.options).toContain(round.answer);
      expect(round.options.every(option => Number.isInteger(option) && option >= 0)).toBe(true);
      expect(judgeD5(round, round.answer)).toBe(true);
      const wrong = round.options.find(option => option !== round.answer);
      if (wrong !== undefined) expect(judgeD5(round, wrong)).toBe(false);
    }
  });

  it('选项补足使用邻近数，不重复', () => {
    const options = buildOptions(10, 2, 20);
    expect(options).toHaveLength(4);
    expect(new Set(options).size).toBe(4);
    expect(options).toContain(10);
  });
});

describe('D5 判分与埋点', () => {
  it('正确率 = 答对数 / 作答数，平均用时只算已答题目', () => {
    let tally = emptyD5Tally();
    tally = recordD5Sample(tally, true, 3000);
    tally = recordD5Sample(tally, false, 5000);
    expect(tally).toMatchObject({ correct: 1, total: 2, misses: 1 });
    expect(d5Accuracy(tally)).toBe(0.5);
    expect(averageD5Rt(tally)).toBe(4000);
    expect(averageD5Rt(emptyD5Tally())).toBeNull();
  });

  it('规律解释覆盖四种规律族', () => {
    expect(explainD5('arith')).toContain('等差');
    expect(explainD5('alternate')).toContain('交替');
    expect(explainD5('square')).toContain('平方');
    expect(explainD5('combo')).toContain('乘');
  });

  it('埋点带档位、试次、规律族与平均用时', () => {
    let tally = recordD5Sample(emptyD5Tally(), false, 6000);
    tally = recordD5Sample(tally, true, 4000);
    const config = parseD5Config('?level=2');
    const event = makeD5Event({
      type: 'end', config, levelIndex: 2, tally, elapsedMs: 30000,
    });
    expect(event).toMatchObject({
      type: 'end', accuracy: 0.5, elapsedMs: 30000, misses: 1,
      level: 3, trials: 2, families: 'arith|alternate|square', averageRtMs: 5000,
    });
  });

  it('自适应沿用最近三局 >90% 升档、<60% 降档', () => {
    expect(adaptD5Level([], 0)).toBe(0);
    expect(adaptD5Level([1, 1, 1], 0)).toBe(1);
    expect(adaptD5Level([0.1, 0.2, 0.3], 4)).toBe(3);
  });

  it('文案按平均用时区分快、稳、慢', () => {
    expect(describeD5(null)).toContain('相邻');
    expect(describeD5(3000)).toContain('又快又稳');
    expect(describeD5(6000)).toContain('速度');
    expect(describeD5(12000)).toContain('差值');
  });
});
