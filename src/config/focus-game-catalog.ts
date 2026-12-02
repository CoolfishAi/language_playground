import catalogJson from '../../content/play-game-catalog.json';
import { focusGameGroups, parseFocusGameCatalog, type FocusGame, type FocusGameGroup } from '@/lib/content/play-games-catalog';

/** Parsed once at module load; the JSON is the single source of truth for the catalog. */
export const focusGameCatalog = parseFocusGameCatalog(catalogJson);
export const focusGameList: FocusGame[] = focusGameCatalog.games;

/** 已按开发提示词接入的选题：编号 → 路由，清单卡片据此显示可玩入口。 */
export const focusGameRoutes: Record<string, string> = {
  A1: '/child/play/a1',
  A2: '/child/play/a2',
  A3: '/child/play/a3',
  A4: '/child/play/a4',
  A5: '/child/play/a5',
  A6: '/child/play/a6',
  B1: '/child/play/b1',
  B2: '/child/play/b2',
  B3: '/child/play/b3',
  B4: '/child/play/b4',
  B5: '/child/play/b5',
  C1: '/child/play/c1',
  C2: '/child/play/c2',
  C3: '/child/play/c3',
  C4: '/child/play/c4',
  C5: '/child/play/c5',
  D1: '/child/play/d1',
  D2: '/child/play/d2',
  D3: '/child/play/d3',
  D4: '/child/play/d4',
  D5: '/child/play/d5',
  E1: '/child/play/e1',
  E2: '/child/play/e2',
  E3: '/child/play/e3',
  E4: '/child/play/e4',
  F1: '/child/play/f1',
  F2: '/child/play/f2',
  F3: '/child/play/f3',
  F4: '/child/play/f4',
};

export { focusGameGroups };
export type { FocusGame, FocusGameGroup };

export function filterFocusGames(group?: FocusGameGroup): FocusGame[] {
  return group ? focusGameList.filter(game => game.group === group) : focusGameList;
}

export function focusGameCount(group?: FocusGameGroup): number {
  return filterFocusGames(group).length;
}
