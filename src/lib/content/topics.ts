import { z } from 'zod';
import { collectReferences } from './assets.ts';
import type { Exercise } from './schema.ts';

export const moduleIds = ['listen', 'speak', 'story'] as const;
export type TopicModuleId = (typeof moduleIds)[number];
export type TopicDifficulty = 1 | 2 | 3 | 4 | 5;
export type TopicMode = 'teaching' | 'generalization';
export type TopicStatus = 'draft' | 'review' | 'published';

export const topicCategorySchema = z.strictObject({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
});
export const topicSkillSchema = z.strictObject({
  id: z.string().trim().min(1),
  moduleId: z.enum(moduleIds),
  title: z.string().trim().min(1),
  categoryId: z.string().trim().min(1),
});
export const topicCatalogSchema = z.strictObject({
  version: z.number().int().positive(),
  categories: z.array(topicCategorySchema).min(1),
  skills: z.array(topicSkillSchema).min(1),
}).superRefine((catalog, ctx) => {
  const categoryIds = new Set(catalog.categories.map(category => category.id));
  if (categoryIds.size !== catalog.categories.length) ctx.addIssue({ code: 'custom', message: '分类 ID 重复' });
  if (new Set(catalog.skills.map(skill => skill.id)).size !== catalog.skills.length) ctx.addIssue({ code: 'custom', message: '技能主题 ID 重复' });
  for (const skill of catalog.skills) if (!categoryIds.has(skill.categoryId)) ctx.addIssue({ code: 'custom', message: `技能 ${skill.id} 引用了不存在的分类 ${skill.categoryId}` });
});
export type TopicCatalog = z.infer<typeof topicCatalogSchema>;
export type TopicCategory = z.infer<typeof topicCategorySchema>;
export type TopicSkill = z.infer<typeof topicSkillSchema>;

export function parseTopicCatalog(input: unknown): TopicCatalog { return topicCatalogSchema.parse(input); }

export const moduleTitles: Record<TopicModuleId, string> = {
  listen: '听一听',
  speak: '说一说',
  story: '讲故事',
};
export const modeTitles: Record<TopicMode, string> = {
  teaching: '教学模式',
  generalization: '泛化模式',
};
export const statusTitles: Record<TopicStatus, string> = {
  draft: '草稿',
  review: '待复核',
  published: '正式',
};
export const UNCATEGORIZED = 'uncategorized';

export interface TopicEntry {
  id: string;
  title: string;
  moduleId: TopicModuleId;
  moduleTitle: string;
  skillId: string;
  skillTitle: string;
  categoryId: string;
  categoryTitle: string;
  difficulty: TopicDifficulty;
  mode: TopicMode;
  type: string;
  objective: string;
  status: TopicStatus;
  version: number;
  imageCount: number;
  audioCount: number;
  availability: 'available' | 'other_level' | 'filtered_out' | 'paused';
}

export interface TopicPlan {
  moduleId?: TopicModuleId;
  difficulty?: TopicDifficulty;
  mode?: TopicMode;
  themes?: readonly string[];
  enabled?: boolean;
}
export interface TopicFilter {
  moduleId?: TopicModuleId;
  categoryId?: string;
  skillId?: string;
  difficulty?: TopicDifficulty;
  mode?: TopicMode;
  status?: TopicStatus;
  keyword?: string;
}
export interface TopicSummary {
  total: number;
  byModule: Record<string, number>;
  byCategory: Record<string, number>;
  byDifficulty: Record<string, number>;
  byMode: Record<string, number>;
  byStatus: Record<string, number>;
}
export interface TopicLibraryView {
  entries: TopicEntry[];
  total: number;
  matched: number;
  summary: TopicSummary;
  filters: TopicFilter;
}

export function summarizeTopicLibrary(entries: readonly TopicEntry[]): TopicSummary {
  const summary: TopicSummary = { total: entries.length, byModule: {}, byCategory: {}, byDifficulty: {}, byMode: {}, byStatus: {} };
  const bump = (bucket: Record<string, number>, key: string): void => { bucket[key] = (bucket[key] ?? 0) + 1; };
  for (const entry of entries) {
    bump(summary.byModule, entry.moduleId);
    bump(summary.byCategory, entry.categoryId);
    bump(summary.byDifficulty, `L${entry.difficulty}`);
    bump(summary.byMode, entry.mode);
    bump(summary.byStatus, entry.status);
  }
  return summary;
}

export function availabilityOf(question: Exercise, plan: TopicPlan = {}): TopicEntry['availability'] {
  if (plan.enabled === false) return 'paused';
  if (plan.moduleId && question.moduleId !== plan.moduleId) return 'filtered_out';
  if (plan.difficulty !== undefined && question.difficulty !== plan.difficulty) return 'other_level';
  if (plan.mode && question.mode !== plan.mode) return 'filtered_out';
  if (plan.themes?.length && !plan.themes.includes(question.skillId)) return 'filtered_out';
  return 'available';
}

/** Availability computed against each question's own module plan (used by the parent topic library). */
export function availabilityForPlans(
  question: Exercise,
  plans: Partial<Record<TopicModuleId, TopicPlan>> = {},
): TopicEntry['availability'] {
  return availabilityOf(question, plans[question.moduleId] ?? {});
}

export function buildTopicLibrary(catalogInput: unknown, questions: readonly Exercise[], plan: TopicPlan = {}): TopicEntry[] {
  const catalog = parseTopicCatalog(catalogInput);
  const skills = new Map(catalog.skills.map(skill => [skill.id, skill]));
  const categories = new Map(catalog.categories.map(category => [category.id, category]));
  return questions.map((question): TopicEntry => {
    const skill = skills.get(question.skillId);
    const category = skill ? categories.get(skill.categoryId) : undefined;
    const refs = collectReferences(question);
    return {
      id: question.id,
      title: question.title,
      moduleId: question.moduleId,
      moduleTitle: moduleTitles[question.moduleId],
      skillId: question.skillId,
      skillTitle: skill?.title ?? question.skillId,
      categoryId: skill?.categoryId ?? UNCATEGORIZED,
      categoryTitle: category?.title ?? '未分类',
      difficulty: question.difficulty,
      mode: question.mode,
      type: question.type,
      objective: question.objective,
      status: question.status,
      version: question.version,
      imageCount: new Set(refs.filter(ref => ref.kind === 'images').map(ref => ref.key)).size,
      audioCount: new Set(refs.filter(ref => ref.kind === 'audio').map(ref => ref.key)).size,
      availability: availabilityOf(question, plan),
    };
  });
}

export function filterTopicLibrary(entries: readonly TopicEntry[], filters: TopicFilter = {}): TopicLibraryView {
  const keyword = filters.keyword?.trim().toLowerCase();
  const matched = entries.filter(entry =>
    (!filters.moduleId || entry.moduleId === filters.moduleId)
    && (!filters.categoryId || entry.categoryId === filters.categoryId)
    && (!filters.skillId || entry.skillId === filters.skillId)
    && (filters.difficulty === undefined || entry.difficulty === filters.difficulty)
    && (!filters.mode || entry.mode === filters.mode)
    && (!filters.status || entry.status === filters.status)
    && (!keyword || `${entry.id} ${entry.title} ${entry.skillTitle} ${entry.objective}`.toLowerCase().includes(keyword)));
  return { entries: matched, total: entries.length, matched: matched.length, summary: summarizeTopicLibrary(entries), filters };
}

export function categoriesForModule(catalogInput: unknown, moduleId?: TopicModuleId): TopicCategory[] {
  const catalog = parseTopicCatalog(catalogInput);
  const used = new Set(catalog.skills.filter(skill => !moduleId || skill.moduleId === moduleId).map(skill => skill.categoryId));
  return catalog.categories.filter(category => used.has(category.id));
}

export function skillsForModule(catalogInput: unknown, moduleId?: TopicModuleId, categoryId?: string): TopicSkill[] {
  const catalog = parseTopicCatalog(catalogInput);
  return catalog.skills.filter(skill => (!moduleId || skill.moduleId === moduleId) && (!categoryId || skill.categoryId === categoryId));
}

/** Catalog entries that the runtime bank needs but the catalog does not describe. */
export function missingTopicSkills(catalogInput: unknown, questions: readonly Exercise[]): string[] {
  const catalog = parseTopicCatalog(catalogInput);
  const known = new Set(catalog.skills.map(skill => skill.id));
  return [...new Set(questions.map(question => question.skillId))].filter(skillId => !known.has(skillId)).sort();
}

/** Idempotent catalog extension used when a workflow adds a brand-new skill theme. */
export function registerTopicSkill(catalogInput: unknown, skill: TopicSkill): TopicCatalog {
  const catalog = parseTopicCatalog(catalogInput);
  if (!catalog.categories.some(category => category.id === skill.categoryId)) throw new Error(`未知主题分类：${skill.categoryId}`);
  const existing = catalog.skills.find(item => item.id === skill.id);
  if (existing) {
    if (existing.moduleId !== skill.moduleId || existing.categoryId !== skill.categoryId || existing.title !== skill.title) throw new Error(`技能主题 ${skill.id} 已存在且定义冲突`);
    return catalog;
  }
  if (catalog.skills.some(item => item.moduleId === skill.moduleId && item.title === skill.title)) throw new Error(`同一模块下已存在同名主题：${skill.title}`);
  return { ...catalog, skills: [...catalog.skills, skill] };
}
