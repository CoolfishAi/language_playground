/** Shared perfect-maze generator for F2 and F3: recursive backtracker, unique solution. */

export type Direction = 'n' | 'e' | 's' | 'w';

export interface MazeWalls {
  n: boolean;
  e: boolean;
  s: boolean;
  w: boolean;
}

export interface MazeCell {
  index: number;
  x: number;
  y: number;
  walls: MazeWalls;
}

export interface Maze {
  cols: number;
  rows: number;
  seed: number;
  cells: MazeCell[];
  /** Entrance is always the top-left cell. */
  start: number;
  /** Exit is always the bottom-right cell. */
  end: number;
}

const OPPOSITE: Record<Direction, Direction> = { n: 's', s: 'n', e: 'w', w: 'e' };
const DELTA: Record<Direction, { dx: number; dy: number }> = {
  n: { dx: 0, dy: -1 }, e: { dx: 1, dy: 0 }, s: { dx: 0, dy: 1 }, w: { dx: -1, dy: 0 },
};

/** Small, seedable PRNG so the daily maze is identical for everyone. */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** YYYYMMDD number for the local date: the prompt's "same map for the whole class". */
export function dailySeed(date: Date = new Date()): number {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return Number(`${year}${month}${day}`);
}

function indexOf(cols: number, x: number, y: number): number {
  return y * cols + x;
}

export function generateMaze(cols: number, rows: number, seed: number): Maze {
  if (!Number.isInteger(cols) || !Number.isInteger(rows) || cols < 2 || rows < 2) {
    throw new Error('Maze must be at least 2×2');
  }
  const random = mulberry32(seed);
  const cells: MazeCell[] = Array.from({ length: cols * rows }, (_, index) => ({
    index,
    x: index % cols,
    y: Math.floor(index / cols),
    walls: { n: true, e: true, s: true, w: true },
  }));
  const visited = new Uint8Array(cells.length);
  const start = indexOf(cols, 0, 0);
  const stack: number[] = [start];
  visited[start] = 1;

  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const cell = cells[current];
    const options: { dir: Direction; next: number }[] = [];
    for (const dir of ['n', 'e', 's', 'w'] as const) {
      const { dx, dy } = DELTA[dir];
      const x = cell.x + dx;
      const y = cell.y + dy;
      if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
      const next = indexOf(cols, x, y);
      if (!visited[next]) options.push({ dir, next });
    }
    if (options.length === 0) { stack.pop(); continue; }
    const pick = options[Math.floor(random() * options.length)];
    cells[current].walls[pick.dir] = false;
    cells[pick.next].walls[OPPOSITE[pick.dir]] = false;
    visited[pick.next] = 1;
    stack.push(pick.next);
  }

  return { cols, rows, seed, cells, start, end: indexOf(cols, cols - 1, rows - 1) };
}

export function openNeighbors(maze: Maze, index: number): number[] {
  const cell = maze.cells[index];
  if (!cell) return [];
  const result: number[] = [];
  for (const dir of ['n', 'e', 's', 'w'] as const) {
    if (cell.walls[dir]) continue;
    const { dx, dy } = DELTA[dir];
    const x = cell.x + dx;
    const y = cell.y + dy;
    if (x >= 0 && y >= 0 && x < maze.cols && y < maze.rows) result.push(indexOf(maze.cols, x, y));
  }
  return result;
}

export function shortestPath(maze: Maze, from: number, to: number): number[] {
  if (!maze.cells[from] || !maze.cells[to]) return [];
  if (from === to) return [from];
  const parents = new Map<number, number>([[from, -1]]);
  const queue = [from];
  while (queue.length > 0) {
    const current = queue.shift() as number;
    for (const next of openNeighbors(maze, current)) {
      if (parents.has(next)) continue;
      parents.set(next, current);
      if (next === to) {
        const path = [next];
        let cursor = current;
        while (cursor !== -1) { path.push(cursor); cursor = parents.get(cursor) ?? -1; }
        return path.reverse();
      }
      queue.push(next);
    }
  }
  return [];
}

/** Degree of openness (0-4); dead ends have exactly one open side. */
export function openDegree(maze: Maze, index: number): number {
  return openNeighbors(maze, index).length;
}

export function deadEnds(maze: Maze): number[] {
  return maze.cells
    .filter(cell => cell.index !== maze.start && cell.index !== maze.end && openDegree(maze, cell.index) === 1)
    .map(cell => cell.index);
}

/**
 * Treasures go on non-shortest-path cells, dead ends first, spread out so the
 * child has to plan a detour instead of walking the shortest route.
 */
export function placeTreasures(
  maze: Maze,
  path: readonly number[],
  count: number,
  random: () => number = mulberry32(maze.seed + 17),
): number[] {
  const onPath = new Set(path);
  const candidates = maze.cells
    .filter(cell => !onPath.has(cell.index) && cell.index !== maze.start && cell.index !== maze.end)
    .filter(cell => openDegree(maze, cell.index) === 1)
    .map(cell => cell.index);
  if (candidates.length < count) {
    for (const cell of maze.cells) {
      if (onPath.has(cell.index) || cell.index === maze.start || cell.index === maze.end) continue;
      if (!candidates.includes(cell.index)) candidates.push(cell.index);
    }
  }
  const chosen: number[] = [];
  const pool = [...candidates];
  let attempts = 0;
  while (chosen.length < count && pool.length > 0 && attempts < 80) {
    attempts += 1;
    const pick = Math.floor(random() * pool.length);
    const candidate = pool.splice(pick, 1)[0];
    const spread = chosen.length === 0
      || chosen.every(item => Math.abs(maze.cells[item].x - maze.cells[candidate].x)
        + Math.abs(maze.cells[item].y - maze.cells[candidate].y) >= 3);
    if (spread || pool.length < count - chosen.length || attempts >= 80) chosen.push(candidate);
    else pool.push(candidate);
  }
  return chosen;
}

/** Visit every treasure, then the exit; used by F2 autosolve and hint routes. */
export function collectRoute(maze: Maze, treasures: readonly number[]): number[] {
  const remaining = [...treasures];
  const route: number[] = [maze.start];
  let current = maze.start;
  while (remaining.length > 0) {
    remaining.sort((a, b) => {
      const da = shortestPath(maze, current, a).length;
      const db = shortestPath(maze, current, b).length;
      return da - db;
    });
    const next = remaining.shift() as number;
    route.push(...shortestPath(maze, current, next).slice(1));
    current = next;
  }
  route.push(...shortestPath(maze, current, maze.end).slice(1));
  return route;
}

/** True when every step is an open neighbouring cell. */
export function isValidRoute(maze: Maze, route: readonly number[]): boolean {
  for (let index = 1; index < route.length; index += 1) {
    if (!openNeighbors(maze, route[index - 1]).includes(route[index])) return false;
  }
  return true;
}
