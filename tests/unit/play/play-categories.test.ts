import { describe, expect, it } from 'vitest';
import { focusGameGroups } from '@/config/focus-game-catalog';
import { playableGameCards, playGameCategories } from '@/config/play-games';

describe('玩一玩首页分组分类', () => {
  it('分成先热身一组加六个训练方向，共七组', () => {
    expect(playGameCategories).toHaveLength(focusGameGroups.length + 1);
    expect(playGameCategories[0].id).toBe('warmup');
    expect(playGameCategories.slice(1).map(group => group.group)).toEqual([...focusGameGroups]);
  });

  it('全部分组覆盖所有可玩卡片，不重不漏', () => {
    const grouped = playGameCategories.flatMap(group => group.cards);
    expect(grouped).toHaveLength(playableGameCards.length);
    expect(new Set(grouped.map(card => card.id)).size).toBe(playableGameCards.length);
    expect(new Set(grouped.map(card => card.id))).toEqual(new Set(playableGameCards.map(card => card.id)));
  });

  it('先热身组只含三个内置小游戏', () => {
    expect(playGameCategories[0].cards.map(card => card.id)).toEqual(['schulte', 'find', 'memory']);
    for (const card of playGameCategories[0].cards) expect(card.group).toBeUndefined();
  });

  it('选题卡片按各自训练方向归入对应分组', () => {
    for (const group of playGameCategories.slice(1)) {
      expect(group.cards.length).toBeGreaterThan(0);
      for (const card of group.cards) expect(card.group).toBe(group.group);
    }
  });

  it('每组都有非空标题与说明', () => {
    for (const group of playGameCategories) {
      expect(group.title.trim().length, `${group.id}.title`).toBeGreaterThan(0);
      expect(group.description.trim().length, `${group.id}.description`).toBeGreaterThan(0);
    }
  });
});
