/** Playable-pool helpers shared by the child module page and the E2E acceptance spec (single source of truth). */

export interface PoolQuestion {
 id: string;
 version: number;
 skillId: string;
 difficulty: number;
}

export interface PoolConfig {
 /** 计划模式：新一局优先出这一模式的题，另一种模式紧随其后，不再被过滤掉。 */
 mode: string;
 themes: readonly string[];
}

/**
 * Questions the child can actually play for a module (theme whitelist only, any difficulty).
 * 2026-11-20 用户要求「所有题目进入三个模块」：计划模式不再作为硬过滤，只决定同难度内的出题顺序
 * （计划模式排前，另一模式随后），因此泛化题与教学题都能在模块里玩到。
 */
export function playablePool<T extends { moduleId: string; mode: string; skillId: string; difficulty: number }>(
 questions: readonly T[],
 moduleId: string,
 config: PoolConfig,
): T[] {
 return questions
  .filter(question => question.moduleId === moduleId && (!config.themes.length || config.themes.includes(question.skillId)))
  .sort((a, b) => a.difficulty - b.difficulty || Number(b.mode === config.mode) - Number(a.mode === config.mode));
}

/** Distinct difficulties of a skill's playable questions, ascending. */
export function skillLevels(pool: readonly PoolQuestion[], skillId: string): number[] {
 return [...new Set(pool.filter(question => question.skillId === skillId).map(question => question.difficulty))].sort((a, b) => a - b);
}

/** Level a new session starts at: the plan preference when available, otherwise the lowest available. */
export function effectiveLevel(pool: readonly PoolQuestion[], preferredLevel?: number): number | undefined {
 const levels = [...new Set(pool.map(question => question.difficulty))].sort((a, b) => a - b);
 if (!levels.length) return undefined;
 if (preferredLevel !== undefined && levels.includes(preferredLevel)) return preferredLevel;
 return levels[0];
}

/** Number of questions playable for a skill at a given level. */
export function playableCount(pool: readonly PoolQuestion[], skillId: string, level: number): number {
 return pool.filter(question => question.skillId === skillId && question.difficulty === level).length;
}
