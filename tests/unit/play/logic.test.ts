import { describe, expect, it } from 'vitest';
import { createEmojiDeck, createFindBoard, createSchulteRound, formatDuration, playShapes, shapeLabels, shuffle } from '@/features/play/logic';
import { playIcons } from '@/features/play/icons';

const fixedRandom = (values: number[]): (() => number) => {
  let index = 0;
  return () => values[index++ % values.length];
};

describe('shuffle', () => {
  it('保留全部元素且不修改原数组', () => {
    const source = [1, 2, 3, 4, 5];
    const result = shuffle(source, fixedRandom([0.2, 0.7, 0.1, 0.9]));
    expect(source).toEqual([1, 2, 3, 4, 5]);
    expect([...result].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('createSchulteRound', () => {
  it('3×3 格子正好放下 1～9，每个数字只出现一次', () => {
    const round = createSchulteRound(3);
    expect(round.size).toBe(3);
    expect(round.values).toHaveLength(9);
    expect([...round.values].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('4×4 格子正好放下 1～16', () => {
    const round = createSchulteRound(4);
    expect(round.values).toHaveLength(16);
    expect(Math.max(...round.values)).toBe(16);
  });

  it('尺寸不合法时直接报错', () => {
    expect(() => createSchulteRound(1)).toThrow();
    expect(() => createSchulteRound(2.5)).toThrow();
  });
});

describe('createFindBoard', () => {
  it('目标数量准确，干扰项不会和目标图形相同', () => {
    const board = createFindBoard({ rows: 4, cols: 4, target: 'star', targetCount: 4 });
    expect(board).toHaveLength(16);
    expect(new Set(board.map(cell => cell.id)).size).toBe(16);
    const targets = board.filter(cell => cell.shape === 'star');
    expect(targets).toHaveLength(4);
    expect(targets.every(cell => cell.target)).toBe(true);
    expect(board.filter(cell => cell.shape !== 'star').every(cell => !cell.target)).toBe(true);
  });

  it('目标放不下或占满格子时报错', () => {
    expect(() => createFindBoard({ rows: 2, cols: 2, target: 'circle', targetCount: 4 })).toThrow();
    expect(() => createFindBoard({ rows: 2, cols: 2, target: 'circle', targetCount: 0 })).toThrow();
  });
});

describe('createEmojiDeck', () => {
  it('每种图标两张，卡片编号唯一', () => {
    const deck = createEmojiDeck(4);
    expect(deck).toHaveLength(8);
    expect(new Set(deck.map(card => card.id)).size).toBe(8);
    for (const icon of playIcons.slice(0, 4)) {
      expect(deck.filter(card => card.iconId === icon.id)).toHaveLength(2);
    }
  });

  it('第 4 关 8 对牌由 8 种不同图标组成，每种恰好两张', () => {
    const deck = createEmojiDeck(8);
    expect(deck).toHaveLength(16);
    expect(new Set(deck.map(card => card.id)).size).toBe(16);
    expect(new Set(deck.map(card => card.iconId)).size).toBe(8);
    for (const icon of playIcons.slice(0, 8)) {
      expect(deck.filter(card => card.iconId === icon.id)).toHaveLength(2);
    }
  });

  it('图标清单 id 与名称均无重复', () => {
    expect(playIcons).toHaveLength(12);
    expect(new Set(playIcons.map(icon => icon.id)).size).toBe(12);
    expect(new Set(playIcons.map(icon => icon.label)).size).toBe(12);
  });

  it('8 对是当前上限，超出范围报错', () => {
    expect(createEmojiDeck(8)).toHaveLength(16);
    expect(() => createEmojiDeck(playIcons.length + 1)).toThrow();
    expect(() => createEmojiDeck(0)).toThrow();
  });
});

describe('formatDuration', () => {
  it('按秒和分钟给出大概用时', () => {
    expect(formatDuration(1500)).toBe('2 秒');
    expect(formatDuration(60000)).toBe('1 分');
    expect(formatDuration(65000)).toBe('1 分 5 秒');
    expect(formatDuration(Number.NaN)).toBe('1 秒');
  });
});

describe('shapeLabels', () => {
  it('每个图形都有可读名称，游戏里不用颜色代替名称', () => {
    for (const shape of playShapes) expect(shapeLabels[shape].length).toBeGreaterThan(0);
  });
});
