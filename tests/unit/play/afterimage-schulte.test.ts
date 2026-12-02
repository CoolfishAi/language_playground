import { describe, expect, it } from 'vitest';
import {
  accuracyAfterimage, adaptAfterimageLevel, AFTERIMAGE_SCHULTE_CONFIG,
  boardSizeForLevel, createAfterimageBoard, fadeForLevel,
  parseAfterimageSchulteConfig, scoreAfterimage,
} from '@/features/play/afterimage-schulte-logic';

const fixedRandom = (values: number[]): (() => number) => {
  let index = 0;
  return () => values[index++ % values.length];
};

describe('残影舒尔特题板', () => {
  it('题板包含 1 到 N² 各一次且顺序被打乱', () => {
    const board = createAfterimageBoard(4, fixedRandom([0.2, 0.7, 0.4]));
    expect(board).toHaveLength(16);
    expect([...board].sort((a, b) => a - b)).toEqual(Array.from({ length: 16 }, (_, index) => index + 1));
  });

  it('非法尺寸直接报错', () => {
    expect(() => createAfterimageBoard(1)).toThrow();
  });
});

describe('残影舒尔特参数与渐隐', () => {
  it('默认参数与 URL 覆盖', () => {
    expect(parseAfterimageSchulteConfig('')).toEqual(AFTERIMAGE_SCHULTE_CONFIG);
    expect(parseAfterimageSchulteConfig('?size=4&fade=200&gray=1&limit=5')).toMatchObject({
      startSize: 4, fadeMs: 200, fadeOverride: true, grayMode: true, timeLimitSec: 5,
      sizes: [4, 5, 6, 7],
    });
  });

  it('非法值被钳制到合法范围', () => {
    const parsed = parseAfterimageSchulteConfig('?size=9&fade=9999&limit=999&gray=0');
    expect(parsed.startSize).toBe(5);
    expect(parsed.fadeMs).toBe(800);
    expect(parsed.timeLimitSec).toBe(300);
    expect(parsed.grayMode).toBe(false);
    expect(parseAfterimageSchulteConfig('?fade=100').fadeMs).toBe(200);
  });

  it('渐隐时长随档位从 800ms 收紧到 200ms，显式 fade 覆盖一切', () => {
    const config = AFTERIMAGE_SCHULTE_CONFIG;
    expect(fadeForLevel(config, 0)).toBe(800);
    expect(fadeForLevel(config, 1)).toBe(500);
    expect(fadeForLevel(config, 2)).toBe(200);
    expect(boardSizeForLevel(config, 0)).toBe(5);
    expect(boardSizeForLevel(config, 2)).toBe(7);
    expect(fadeForLevel({ ...config, fadeOverride: true, fadeMs: 300 }, 1)).toBe(300);
  });

  it('自适应难度沿用最近三局正确率规则', () => {
    const sizes = [5, 6, 7];
    expect(adaptAfterimageLevel([0.95, 0.92, 0.93], 0, sizes)).toBe(1);
    expect(adaptAfterimageLevel([0.4, 0.5, 0.55], 2, sizes)).toBe(1);
    expect(adaptAfterimageLevel([0.7, 0.8, 0.7], 1, sizes)).toBe(1);
  });

  it('成绩为用时加错误次数，正确率按命中与错误计算', () => {
    expect(scoreAfterimage(12.5, 2)).toBe(14.5);
    expect(accuracyAfterimage(23, 2)).toBeCloseTo(23 / 25);
    expect(accuracyAfterimage(0, 0)).toBe(0);
  });
});
