import { describe, expect, it } from 'vitest';
import {
  AUDITORY_COUNT_CONFIG, AUDITORY_COUNT_LADDER, adaptAuditoryCountLevel,
  createDigitStream, encouragementForCount, judgeDigitCount, parseAuditoryCountConfig,
} from '@/features/play/auditory-count-logic';

describe('听数报数参数阶梯', () => {
  it('四档语速 1.0–1.6，目标数字和次数逐档变化', () => {
    expect(AUDITORY_COUNT_LADDER.map(level => level.rate)).toEqual([1.0, 1.2, 1.4, 1.6]);
    expect(AUDITORY_COUNT_LADDER.map(level => level.target)).toEqual([5, 2, 1, 3]);
    expect(AUDITORY_COUNT_LADDER.map(level => level.count)).toEqual([8, 9, 11, 13]);
    expect(AUDITORY_COUNT_CONFIG.seconds).toBe(60);
  });

  it('URL 可覆盖目标、次数、语速、秒数和自动作答', () => {
    expect(parseAuditoryCountConfig('?level=1&target=4&count=2&rate=1.3&seconds=8&seed=e1&voice=0&autosolve=1')).toMatchObject({
      startLevel: 1, seconds: 8, seed: 'e1', voice: false, autosolve: true,
    });
    expect(parseAuditoryCountConfig('?level=9&count=999')).toMatchObject({ startLevel: 3, seconds: 60 });
  });

  it('最近三局高于 0.9 升档，低于 0.6 降档', () => {
    expect(adaptAuditoryCountLevel([0.95, 0.96, 1], 1, 4)).toBe(2);
    expect(adaptAuditoryCountLevel([0.3, 0.4, 0.5], 2, 4)).toBe(1);
    expect(adaptAuditoryCountLevel([0.8], 0, 4)).toBe(0);
  });
});

describe('数字流与计数判定', () => {
  it('同一 seed 生成同一串数字，答案等于目标数字实际出现次数', () => {
    const level = { ...AUDITORY_COUNT_LADDER[0] };
    const first = createDigitStream(level, 60, 'seed-a');
    const second = createDigitStream(level, 60, 'seed-a');
    expect(first.tokens).toEqual(second.tokens);
    expect(first.answer).toBe(first.tokens.filter(digit => digit === first.target).length);
    expect(first.answer).toBe(8);
    expect(first.tokens).toHaveLength(36);
  });

  it('短测试按秒数缩短数字串，但至少保留一次目标数字', () => {
    const stream = createDigitStream({ ...AUDITORY_COUNT_LADDER[0], target: 7, count: 1 }, 8, 'short');
    expect(stream.tokens.length).toBeGreaterThanOrEqual(5);
    expect(stream.answer).toBe(stream.tokens.filter(digit => digit === 7).length);
    expect(stream.answer).toBeGreaterThanOrEqual(1);
  });

  it('成绩口径是计数误差绝对值，准确率只用于自适应', () => {
    expect(judgeDigitCount(5, 5)).toMatchObject({ error: 0, accuracy: 1, exact: true });
    expect(judgeDigitCount(7, 5)).toMatchObject({ error: 2, exact: false });
    expect(judgeDigitCount(0, 8).accuracy).toBe(0);
    expect(encouragementForCount(0)).toContain('一个都没数错');
  });
});
