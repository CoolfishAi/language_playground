import { describe, expect, it } from 'vitest';
import {
  accuracyHanzi, adaptHanziLevel, createHanziBoard, HANZI_CANCEL_CONFIG,
  HANZI_PAIRS, parseHanziCancelConfig, scoreHanzi, tallyHanzi,
} from '@/features/play/hanzi-cancel-logic';

const fixedRandom = (values: number[]): (() => number) => {
  let index = 0;
  return () => values[index++ % values.length];
};

describe('形近字字表', () => {
  it('三个年级档各有目标字与预校验形近干扰', () => {
    expect(HANZI_PAIRS.g12[0]).toMatchObject({ target: '木' });
    expect(HANZI_PAIRS.g34[0]).toMatchObject({ target: '未', distractors: ['末', '木', '体'] });
    expect(HANZI_PAIRS.g56[0]).toMatchObject({ target: '辩' });
    for (const pairs of Object.values(HANZI_PAIRS)) {
      for (const pair of pairs) {
        expect(pair.distractors.length).toBeGreaterThan(0);
        expect(pair.distractors).not.toContain(pair.target);
      }
    }
  });
});

describe('形近字划消题板', () => {
  const pair = HANZI_PAIRS.g34[0];

  it('矩形题板含目标与干扰，数量符合目标占比', () => {
    const board = createHanziBoard(6, 8, pair, 0.25, fixedRandom([0.1, 0.5, 0.9]));
    expect(board).toHaveLength(48);
    expect(board.filter(cell => cell.isTarget)).toHaveLength(12);
    expect(board.every(cell => cell.isTarget ? cell.char === '未' : pair.distractors.includes(cell.char))).toBe(true);
    expect(new Set(board.map(cell => cell.id)).size).toBe(48);
  });

  it('非法尺寸直接报错', () => {
    expect(() => createHanziBoard(1, 8, pair, 0.25)).toThrow();
    expect(() => createHanziBoard(6, 1, pair, 0.25)).toThrow();
  });
});

describe('形近字判分', () => {
  const board = createHanziBoard(4, 5, HANZI_PAIRS.g34[0], 0.25, fixedRandom([0.1, 0.5, 0.9]));

  it('漏划与误划分别统计', () => {
    const targets = board.filter(cell => cell.isTarget);
    const distractors = board.filter(cell => !cell.isTarget);
    const tally = tallyHanzi(board, [targets[0].id, distractors[0].id]);
    expect(tally.correct).toBe(1);
    expect(tally.omissions).toBe(targets.length - 1);
    expect(tally.falseAlarms).toBe(1);
    expect(scoreHanzi(tally)).toBe(tally.omissions + tally.falseAlarms);
  });

  it('全对时无错误且正确率为 1', () => {
    const marked = board.filter(cell => cell.isTarget).map(cell => cell.id);
    const tally = tallyHanzi(board, marked);
    expect(tally.omissions).toBe(0);
    expect(tally.falseAlarms).toBe(0);
    expect(accuracyHanzi(tally)).toBe(1);
  });
});

describe('形近字参数与自适应', () => {
  it('默认参数与 URL 覆盖，矩形档位从 6×8 起', () => {
    expect(parseHanziCancelConfig('')).toEqual(HANZI_CANCEL_CONFIG);
    expect(parseHanziCancelConfig('?rows=4&cols=5&limit=0&grade=g56&ratio=0.4')).toMatchObject({
      grade: 'g56', timeLimitSec: 0, targetRatio: 0.4,
    });
    expect(parseHanziCancelConfig('?rows=4&cols=5').levels[0]).toEqual({ rows: 4, cols: 5 });
    expect(parseHanziCancelConfig('?rows=6&cols=8').levels[0]).toEqual({ rows: 6, cols: 8 });
    expect(parseHanziCancelConfig('?grade=g12').grade).toBe('g12');
    expect(parseHanziCancelConfig('?ratio=9').targetRatio).toBe(0.6);
  });

  it('自适应难度沿用最近三局正确率规则', () => {
    expect(adaptHanziLevel([0.95, 0.92, 0.93], 0, 4)).toBe(1);
    expect(adaptHanziLevel([0.4, 0.5, 0.55], 2, 4)).toBe(1);
  });
});
