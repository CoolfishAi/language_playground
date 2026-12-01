import { describe, expect, it } from 'vitest';
import catalogJson from '../../../content/play-game-catalog.json';
import { filterFocusGames, focusGameCatalog, focusGameCount, focusGameGroups, focusGameList } from '@/config/focus-game-catalog';
import { parseFocusGameCatalog } from '@/lib/content/play-games-catalog';

describe('专注力游戏清单', () => {
  it('来源清单共 30 项，编号和名称都不重复', () => {
    expect(focusGameList).toHaveLength(30);
    expect(new Set(focusGameList.map(game => game.id)).size).toBe(30);
    expect(new Set(focusGameList.map(game => game.name)).size).toBe(30);
  });

  it('每项都登记了游戏名称、简短介绍、训练重点、预计时长和适合场景', () => {
    for (const game of focusGameList) {
      for (const field of ['name', 'intro', 'focus', 'duration', 'scenario'] as const) {
        expect(game[field].trim().length).toBeGreaterThan(0);
      }
      expect(focusGameGroups).toContain(game.group);
    }
  });

  it('方向分组数量与来源表汇总一致', () => {
    const expected = [6, 5, 6, 5, 4, 4];
    expect(focusGameGroups.map(group => focusGameCount(group))).toEqual(expected);
    expect(focusGameCount()).toBe(30);
  });

  it('优先级数量与来源表汇总一致', () => {
    const counts = { P0: 0, P1: 0, P2: 0 };
    for (const game of focusGameList) counts[game.priority] += 1;
    expect(counts).toEqual({ P0: 9, P1: 16, P2: 5 });
  });

  it('按方向筛选只返回该方向的选题', () => {
    const memory = filterFocusGames('工作记忆');
    expect(memory).toHaveLength(6);
    expect(memory.every(game => game.group === '工作记忆')).toBe(true);
    expect(filterFocusGames()).toBe(focusGameList);
  });

  it('保留来源表原文的首尾条目和时长', () => {
    expect(focusGameList[0]).toMatchObject({ id: 'A1', name: '冰块舒尔特', duration: '60-90 秒' });
    expect(focusGameList[29]).toMatchObject({ id: 'F4', name: '专注小树·番茄钟', duration: '25 分钟' });
    expect(focusGameCatalog.version).toBe(1);
  });
});

describe('专注力游戏清单校验', () => {
  it('编号重复或字段为空时校验失败', () => {
    const duplicate = structuredClone(catalogJson);
    duplicate.games[1].id = duplicate.games[0].id;
    expect(() => parseFocusGameCatalog(duplicate)).toThrow();

    const empty = structuredClone(catalogJson);
    empty.games[0].scenario = '';
    expect(() => parseFocusGameCatalog(empty)).toThrow();
  });

  it('未知方向分组或多余字段时校验失败', () => {
    const wrongGroup = structuredClone(catalogJson) as unknown as { games: Record<string, unknown>[] };
    wrongGroup.games[0].group = '未分组';
    expect(() => parseFocusGameCatalog(wrongGroup)).toThrow();

    const extra = structuredClone(catalogJson) as unknown as { games: Record<string, unknown>[] };
    extra.games[0].unexpected = true;
    expect(() => parseFocusGameCatalog(extra)).toThrow();
  });
});
