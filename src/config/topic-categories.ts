import catalogJson from '../../content/topic-catalog.json';
import { categoriesForModule, parseTopicCatalog, skillsForModule, type TopicModuleId } from '@/lib/content/topics';

/** Single source of truth for topic classification; parsed at module load, never cast. */
export const topicCatalog = parseTopicCatalog(catalogJson);
export const topicCategories = topicCatalog.categories;
export type { TopicCatalog, TopicCategory, TopicSkill, TopicEntry, TopicFilter, TopicModuleId } from '@/lib/content/topics';

export function categoryOfSkill(skillId: string): string {
  return topicCatalog.skills.find(skill => skill.id === skillId)?.categoryId ?? 'uncategorized';
}
export function categoryTitle(categoryId: string): string {
  return topicCatalog.categories.find(category => category.id === categoryId)?.title ?? '未分类';
}
export function skillTitle(skillId: string): string {
  return topicCatalog.skills.find(skill => skill.id === skillId)?.title ?? skillId;
}
export function categoriesOfModule(moduleId?: TopicModuleId) { return categoriesForModule(topicCatalog, moduleId); }
export function skillsOfModule(moduleId?: TopicModuleId, categoryId?: string) { return skillsForModule(topicCatalog, moduleId, categoryId); }
