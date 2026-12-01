import { describe, expect, it } from 'vitest';
import {
  adaptIceLevel, createIceBoard, ICE_SCHULTE_CONFIG, parseIceSchulteConfig,
} from '@/features/play/ice-schulte-logic';

const fixedRandom = (values: number[]): (() => number) => {
  let index = 0;
  return () => values[index++ % values.length];
};

describe('冰块舒尔特题板', () => {
  it('默认档 5×5 生成 1～25 各一次', () => {
    const board = createIceBoard(5, 0, fixedRandom([0.3, 0.8, 0.1]));
    expect(board).toHaveLength(25);
    const values = board.flatMap(cell => cell.value === null ? [] : [cell.value]);
    expect(values.sort((a, b) => a - b)).toEqual(Array.from({ length: 25 }, (_, index) => index + 1));
  });

  it('干扰项是冰封空格，不占用数字顺序', () => {
    const board = createIceBoard(3, 2, fixedRandom([0.2, 0.6, 0.9]));
    expect(board).toHaveLength(11);
    expect(board.filter(cell => cell.value === null)).toHaveLength(2);
    expect(board.filter(cell => cell.value !== null)).toHaveLength(9);
  });

  it('非法尺寸或干扰数量直接报错', () => {
    expect(() => createIceBoard(2, 0)).toThrow();
    expect(() => createIceBoard(3, -1)).toThrow();
  });
});

describe('冰块舒尔特参数与自适应', () => {
  it('URL 参数覆盖网格、干扰、限时与罚时', () => {
    expect(parseIceSchulteConfig('?size=3&distractors=2&limit=60&penalty=1')).toMatchObject({
      startSize: 3, distractors: 2, timeLimitSec: 60, mistakePenaltySec: 1,
    });
    expect(parseIceSchulteConfig('')).toEqual(ICE_SCHULTE_CONFIG);
  });

  it('8×8 只有高年级解锁参数才出现', () => {
    expect(parseIceSchulteConfig('?size=8').startSize).toBe(5);
    expect(parseIceSchulteConfig('?size=8&unlock8=1').startSize).toBe(8);
  });

  it('最近三局正确率高于 90% 升档、低于 60% 降档', () => {
    const sizes = [3, 4, 5, 6];
    expect(adaptIceLevel([0.95, 0.92, 0.93], 1, sizes)).toBe(2);
    expect(adaptIceLevel([0.4, 0.5, 0.55], 2, sizes)).toBe(1);
    expect(adaptIceLevel([0.7, 0.8, 0.7], 1, sizes)).toBe(1);
    expect(adaptIceLevel([0.95, 0.95], 1, sizes)).toBe(1);
    expect(adaptIceLevel([0.99, 0.99, 0.99], 3, sizes)).toBe(3);
  });
});
