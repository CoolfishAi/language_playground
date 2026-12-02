import { describe, expect, it } from 'vitest';
import {
  D2_CONFIG, D2_GAME_ID, D2_LADDER, D2_SHIFT_TRIALS, D2_STORAGE_KEY, D2_TELEMETRY_VERSION,
  D2_WARMUP_TRIALS, adaptD2Level, d2RuleAt, d2SwitchCount, d2TrialKind, initialD2Window,
  isD2Warmup, makeD2Event, parseD2Config, registerD2Answer, ruleHint, ruleLabel, toggleD2Rule,
} from '@/features/play/d2-logic';
import {
  accuracyStroop, createTrial, emptyStroopTally, judgeStroop, recordStroopSample,
  switchCostStroop, type StroopSample,
} from '@/features/play/stroop-logic';

const fixedRandom = (values: number[]): (() => number) => {
  let index = 0;
  return () => values[index++ % values.length];
};

const sample = (overrides: Partial<StroopSample>): StroopSample => ({
  congruent: false, correct: true, rtMs: 600, scored: true, kind: 'repeat', ...overrides,
});

describe('D2 参数与规则窗口', () => {
  it('默认 60 秒、每 10 秒换规则，四档字义干扰 40%→70%', () => {
    expect(parseD2Config('')).toEqual(D2_CONFIG);
    expect(D2_CONFIG.switchEverySec).toBe(10);
    expect(D2_LADDER.map(level => level.palette)).toEqual([4, 4, 5, 6]);
    expect(D2_LADDER.map(level => Math.round(level.incongruent * 100))).toEqual([40, 55, 70, 70]);
    expect(D2_GAME_ID).toBe('D2');
    expect(D2_STORAGE_KEY).toBe('tt_d2');
    expect(D2_TELEMETRY_VERSION).toBe(1);
  });

  it('URL 覆盖并钳制，选项不超过调色板', () => {
    const parsed = parseD2Config('?level=3&limit=1&switch=5&palette=4&options=6&incongruent=0.8&labels=1&autosolve=1&wrongfirst=1');
    expect(parsed.startLevel).toBe(3);
    expect(parsed.timeLimitSec).toBe(1);
    expect(parsed.switchEverySec).toBe(5);
    expect(parsed.levels.every(level => level.palette === 4 && level.options === 4)).toBe(true);
    expect(parsed.levels.every(level => level.incongruent === 0.8)).toBe(true);
    expect(parsed).toMatchObject({ labels: true, autosolve: true, wrongFirst: true });

    const clamped = parseD2Config('?level=99&limit=0&switch=999&palette=9&options=1');
    expect(clamped.startLevel).toBe(3);
    expect(clamped.timeLimitSec).toBe(1);
    expect(clamped.switchEverySec).toBe(60);
    expect(clamped.levels[0].palette).toBe(6);
    expect(clamped.levels[0].options).toBe(2);
  });

  it('规则在字色与字义之间来回切换，切换即清空本窗口作答计数', () => {
    const start = initialD2Window();
    expect(start).toEqual({ rule: 'ink', answered: 0, switches: 0 });
    const first = toggleD2Rule(start);
    expect(first).toEqual({ rule: 'meaning', answered: 0, switches: 1 });
    const answered = registerD2Answer(registerD2Answer(first));
    expect(answered.answered).toBe(2);
    expect(toggleD2Rule(answered)).toEqual({ rule: 'ink', answered: 0, switches: 2 });
    expect(d2RuleAt(0)).toBe('ink');
    expect(d2RuleAt(1)).toBe('meaning');
    expect(ruleLabel('ink')).toBe('看字色');
    expect(ruleLabel('meaning')).toBe('看字义');
    expect(ruleHint('meaning')).toBe('按字写的意思点');
  });

  it('切换后前两个试次是热身，其后五个计分试次算切换期', () => {
    let window = initialD2Window();
    expect(isD2Warmup(window)).toBe(true);
    window = registerD2Answer(window);
    expect(isD2Warmup(window)).toBe(true);
    window = registerD2Answer(window);
    expect(isD2Warmup(window)).toBe(false);
    expect(d2TrialKind(window)).toBe('switch');
    for (let index = 0; index < D2_SHIFT_TRIALS - 1; index += 1) {
      window = registerD2Answer(window);
    }
    expect(window.answered).toBe(D2_WARMUP_TRIALS + D2_SHIFT_TRIALS - 1);
    expect(d2TrialKind(window)).toBe('switch');
    window = registerD2Answer(window);
    expect(d2TrialKind(window)).toBe('repeat');
  });

  it('按整段间隔统计已发生的切换次数', () => {
    expect(d2SwitchCount(0, 10)).toBe(0);
    expect(d2SwitchCount(9500, 10)).toBe(0);
    expect(d2SwitchCount(10000, 10)).toBe(1);
    expect(d2SwitchCount(31500, 10)).toBe(3);
    expect(d2SwitchCount(20000, 5)).toBe(4);
    expect(d2SwitchCount(-100, 10)).toBe(0);
    expect(d2SwitchCount(20000, 0)).toBe(0);
  });
});

describe('D2 判分与切换代价', () => {
  it('「看字义」按字写的意思作答，字色是干扰', () => {
    const trial = createTrial(fixedRandom([0.2, 0.7, 0.9]), D2_LADDER[0], 0, false);
    expect(judgeStroop(trial, 'meaning', trial.word)).toBe(true);
    expect(judgeStroop(trial, 'meaning', trial.ink)).toBe(false);
    expect(judgeStroop(trial, 'ink', trial.ink)).toBe(true);
  });

  it('切换期与稳定期的正确反应时之差即切换代价', () => {
    let tally = emptyStroopTally();
    tally = recordStroopSample(tally, sample({ kind: 'switch', rtMs: 900 }));
    tally = recordStroopSample(tally, sample({ kind: 'switch', rtMs: 1100 }));
    tally = recordStroopSample(tally, sample({ kind: 'repeat', rtMs: 700 }));
    expect(switchCostStroop(tally)).toBe(300);
    expect(accuracyStroop(tally)).toBe(1);
    const onlyWarmupLike = recordStroopSample(emptyStroopTally(), sample({ kind: 'repeat' }));
    expect(switchCostStroop(onlyWarmupLike)).toBeNull();
  });

  it('埋点带规则、切换间隔、切换次数与试次', () => {
    const config = parseD2Config('?level=1&switch=8');
    let tally = recordStroopSample(emptyStroopTally(), sample({ kind: 'switch', rtMs: 900 }));
    tally = recordStroopSample(tally, sample({ correct: false }));
    const window = { rule: 'meaning' as const, answered: 4, switches: 2 };
    const event = makeD2Event({
      type: 'end', config, levelIndex: 1, tally, window, elapsedMs: 8000,
    });
    expect(event).toMatchObject({
      type: 'end', accuracy: 0.5, elapsedMs: 8000, misses: 1,
      level: 2, palette: 4, options: 4, switchEverySec: 8, switches: 2, trials: 2,
    });
    expect(event.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('自适应沿用最近三局 >90% 升档、<60% 降档', () => {
    expect(adaptD2Level([], 0)).toBe(0);
    expect(adaptD2Level([1, 1, 1], 0)).toBe(1);
    expect(adaptD2Level([0.1, 0.2, 0.3], 3)).toBe(2);
  });
});
