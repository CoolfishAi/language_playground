import { describe, expect, it } from 'vitest';
import {
  RHYTHM_CONFIG, RHYTHM_LADDER, adaptRhythmLevel, createRhythm,
  encouragementForRhythm, estimateLatency, expectedTapTimes, judgeRhythm,
  parseRhythmConfig, roundLevelIndices,
} from '@/features/play/rhythm-recall-logic';

describe('节奏模仿参数阶梯', () => {
  it('四档 4 → 12 拍，拍间隔逐渐缩短，默认 45 秒', () => {
    expect(RHYTHM_LADDER.map(level => level.beats)).toEqual([4, 6, 9, 12]);
    expect(RHYTHM_LADDER.map(level => level.intervalMs)).toEqual([460, 390, 330, 270]);
    expect(RHYTHM_LADDER.map(level => level.meter)).toEqual([2, 3, 4, 4]);
    expect(RHYTHM_CONFIG.seconds).toBe(45);
    expect(RHYTHM_CONFIG.rounds).toBe(4);
  });

  it('URL 可覆盖拍数、间隔、轮数、容差、校准和自动拍', () => {
    expect(parseRhythmConfig('?level=3&beats=3&interval=300&rounds=1&seconds=8&tolerance=120&calibrate=0&latency=40&autotap=1')).toMatchObject({
      startLevel: 3, rounds: 1, seconds: 8, toleranceMs: 120,
      calibrate: false, latencyMs: 40, autotap: true,
    });
    expect(parseRhythmConfig('?beats=3&interval=300').levels.every(level => level.beats === 3)).toBe(true);
  });

  it('每轮逐档变长，最多到最后一档', () => {
    expect(roundLevelIndices(0, 4, 4)).toEqual([0, 1, 2, 3]);
    expect(roundLevelIndices(2, 4, 4)).toEqual([2, 3, 3, 3]);
    expect(roundLevelIndices(3, 1, 4)).toEqual([3]);
  });

  it('最近三局命中率高升档、低降档', () => {
    expect(adaptRhythmLevel([0.95, 0.96, 1], 1, 4)).toBe(2);
    expect(adaptRhythmLevel([0.2, 0.3, 0.4], 2, 4)).toBe(1);
  });
});

describe('节奏生成与拍点判定', () => {
  it('生成的音符数等于序列长度，拍点递增且音轨长度可计算', () => {
    const pattern = createRhythm({ beats: 6, intervalMs: 390, meter: 3, syncopated: false }, 'rhythm-seed');
    expect(pattern.onsetsMs).toHaveLength(6);
    expect(pattern.accents.filter(Boolean)).toHaveLength(2);
    expect(pattern.onsetsMs.every((value, index) => index === 0 || value > pattern.onsetsMs[index - 1])).toBe(true);
    expect(pattern.lengthMs).toBeGreaterThan(pattern.onsetsMs.at(-1) ?? 0);
    expect(expectedTapTimes(pattern, 10)[0]).toBeCloseTo(10, 2);
  });

  it('±120ms 内命中，超出算漏拍，多拍的算额外拍', () => {
    const expected = [0, 0.4, 0.8, 1.2];
    const perfect = judgeRhythm(expected, [0.001, 0.399, 0.81, 1.199], 120);
    expect(perfect).toMatchObject({ hits: 4, longestStreak: 4, extraTaps: 0 });
    expect(perfect.score).toBe(104);
    const late = judgeRhythm(expected, [0, 0.55, 0.8, 1.2], 120);
    expect(late.matched).toEqual([true, false, true, true]);
    expect(late.longestStreak).toBe(2);
    const extra = judgeRhythm(expected, [0, 0.1, 0.4, 0.8, 1.2], 120);
    expect(extra.hits).toBe(4);
    expect(extra.extraTaps).toBe(1);
  });

  it('延迟校准取中位数并限制在 0–250ms', () => {
    expect(estimateLatency([0.05, 0.12, 0.08], [0, 0.05, 0.1])).toBe(50);
    expect(estimateLatency([], [])).toBe(0);
    expect(estimateLatency([2], [0])).toBe(250);
    expect(judgeRhythm([0, 0.4], [0.05, 0.45], 30, 50).hits).toBe(2);
    expect(encouragementForRhythm(0.95)).toContain('小鼓手');
  });
});
