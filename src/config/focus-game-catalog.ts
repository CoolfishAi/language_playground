import catalogJson from '../../content/play-game-catalog.json';
import { focusGameGroups, parseFocusGameCatalog, type FocusGame, type FocusGameGroup } from '@/lib/content/play-games-catalog';

/** Parsed once at module load; the JSON is the single source of truth for the catalog. */
export const focusGameCatalog = parseFocusGameCatalog(catalogJson);
export const focusGameList: FocusGame[] = focusGameCatalog.games;

export { focusGameGroups };
export type { FocusGame, FocusGameGroup };

export function filterFocusGames(group?: FocusGameGroup): FocusGame[] {
  return group ? focusGameList.filter(game => game.group === group) : focusGameList;
}

export function focusGameCount(group?: FocusGameGroup): number {
  return filterFocusGames(group).length;
}
