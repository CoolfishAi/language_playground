import { describe, expect, it } from 'vitest';
import {
  adaptReverseLevel, countRuleSwitches, createReverseBoard, orderedTargets,
  parseReverseSchulteConfig, REVERSE_SCHULTE_CONFIG, ruleForRound, scoreReverse,
} from '@/features/play/reverse-schulte-logic';

const fixedRandom = (values: number[]): (() => number) => {
  let index = 0;
  return () => values[index++ % values.length];
};

describe('倒序舒尔特题板', () => {
  it('从大到小生成完整目标序列', () => {
    expect(orderedTargets('desc', 3)).toEqual([9, 8, 7, 6, 5, 4, 3, 2, 1]);
  });

  it('先偶后奇：偶数降序在前，奇数降序在后', () => {
    expect(orderedTargets('evenOdd', 3)).toEqual([8, 6, 4, 2, 9, 7, 5, 3, 1]);
  });

  it('题板包含 1 到 N² 各一次且顺序被打乱', () => {
    const board = createReverseBoard(4, fixedRandom([0.2, 0.7, 0.4]));
    expect(board).toHaveLength(16);
    expect([...board].sort((a, b) => a - b)).toEqual(Array.from({ length: 16 }, (_, index) => index + 1));
  });

  it('非法尺寸直接报错', () => {
    expect(() => createReverseBoard(1)).toThrow();
    expect(() => orderedTargets('desc', 1)).toThrow();
  });
});

describe('倒序舒尔特规则切换', () => {
  it('每 N 轮在从大到小和先偶后奇之间切换', () => {
    expect(ruleForRound(1, 3)).toBe('desc');
    expect(ruleForRound(3, 3)).toBe('desc');
    expect(ruleForRound(4, 3)).toBe('evenOdd');
    expect(ruleForRound(6, 3)).toBe('evenOdd');
    expect(ruleForRound(7, 3)).toBe('desc');
    expect(() => ruleForRound(0, 3)).toThrow();
  });

  it('统计轮次之间实际发生的规则切换次数', () => {
    expect(countRuleSwitches(1, 3)).toBe(0);
    expect(countRuleSwitches(4, 3)).toBe(1);
    expect(countRuleSwitches(7, 3)).toBe(2);
    expect(countRuleSwitches(6, 2)).toBe(2);
  });
});

describe('倒序舒尔特参数与计分', () => {
  it('默认参数与 URL 覆盖', () => {
    expect(parseReverseSchulteConfig('')).toEqual(REVERSE_SCHULTE_CONFIG);
    expect(parseReverseSchulteConfig('?size=4&rounds=2&switchEvery=1&banner=0&limit=30')).toMatchObject({
      startSize: 4, rounds: 2, switchEvery: 1, bannerMs: 0, timeLimitSec: 30,
    });
    expect(parseReverseSchulteConfig('?size=9&rounds=999').startSize).toBe(5);
    expect(parseReverseSchulteConfig('?rounds=999').rounds).toBe(12);
  });

  it('自适应难度沿用最近三局正确率规则', () => {
    const sizes = [4, 5, 6, 7];
    expect(adaptReverseLevel([0.95, 0.92, 0.93], 1, sizes)).toBe(2);
    expect(adaptReverseLevel([0.4, 0.5, 0.55], 2, sizes)).toBe(1);
    expect(adaptReverseLevel([0.7, 0.8, 0.7], 1, sizes)).toBe(1);
  });

  it('成绩为用时、点错与换规则次数之和', () => {
    expect(scoreReverse(12.5, 2, 1)).toBe(15.5);
  });
});
