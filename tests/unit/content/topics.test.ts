import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { validateBank } from '@/lib/content/schema';
import { availabilityOf, buildTopicLibrary, categoriesForModule, filterTopicLibrary, missingTopicSkills, parseTopicCatalog, registerTopicSkill, summarizeTopicLibrary } from '@/lib/content/topics';

const catalog = parseTopicCatalog(JSON.parse(readFileSync('content/topic-catalog.json', 'utf8')));
const questions = validateBank(JSON.parse(readFileSync('public/content/published.json', 'utf8')).questions);

// 正式包基线：2026-11-17 全量汇总后，三批次题目（原 88 + 11-16 批 30 + 11-17 批 90）共 208 题。
// 内容扩充只需更新本常量；筛选类断言由题库独立计算，避免把内容变更误判为逻辑回归。
const BASELINE = { total: 208, listen: 78, speak: 70, story: 60 } as const;
const skillCategories = new Map(catalog.skills.map(skill => [skill.id, skill.categoryId]));
const countQuestions = (predicate: (question: (typeof questions)[number]) => boolean): number => questions.filter(predicate).length;

describe('主题库分类台账', () => {
 it('台账通过 Zod 校验，覆盖正式题库全部技能主题', () => {
  expect(catalog.categories).toHaveLength(6);
  expect(catalog.skills).toHaveLength(24);
  expect(missingTopicSkills(catalog, questions)).toEqual([]);
  expect(categoriesForModule(catalog, 'listen').map(category => category.id)).toContain('instruction');
  expect(categoriesForModule(catalog, 'story').map(category => category.id)).toContain('sequence');
 });

 it('拒绝重复技能与不存在的分类引用', () => {
  expect(() => parseTopicCatalog({ ...catalog, skills: [...catalog.skills, catalog.skills[0]] })).toThrow();
  expect(() => parseTopicCatalog({ ...catalog, skills: [{ id: 'new_skill', moduleId: 'listen', title: '新主题', categoryId: 'not-exist' }] })).toThrow();
 });

 it('幂等注册新技能主题，冲突定义不静默覆盖', () => {
  const skill = { id: 'custom_skill', moduleId: 'listen' as const, title: '安全过马路', categoryId: 'instruction' };
  const extended = registerTopicSkill(catalog, skill);
  expect(extended.skills).toHaveLength(25);
  expect(registerTopicSkill(extended, skill).skills).toHaveLength(25);
  expect(() => registerTopicSkill(extended, { ...skill, title: '另一个名字' })).toThrow(/冲突/);
 });
});

describe('主题库全量展示与筛选', () => {
 const entries = buildTopicLibrary(catalog, questions);

 it('默认全量展示 208 个主题条目，字段与素材引用完整', () => {
  expect(entries).toHaveLength(BASELINE.total);
  expect(filterTopicLibrary(entries).matched).toBe(BASELINE.total);
  const first = entries[0];
  expect(first.categoryTitle).not.toBe('未分类');
  expect(first.moduleTitle).toBe('听一听');
  expect(first.imageCount).toBeGreaterThan(0);
  expect(first.audioCount).toBeGreaterThan(0);
  expect(summarizeTopicLibrary(entries).byModule).toEqual({ listen: BASELINE.listen, speak: BASELINE.speak, story: BASELINE.story });
 });

 it('按分类、难度、模块、模式组合筛选并保留全量计数', () => {
  const expectedCombined = countQuestions(question => question.moduleId === 'listen' && question.difficulty === 3 && skillCategories.get(question.skillId) === 'instruction');
  const expectedGeneralization = countQuestions(question => question.mode === 'generalization');
  const expectedL5 = countQuestions(question => question.difficulty === 5);
  const view = filterTopicLibrary(entries, { moduleId: 'listen', categoryId: 'instruction', difficulty: 3 });
  expect(expectedCombined).toBeGreaterThan(0);
  expect(view.matched).toBe(expectedCombined);
  expect(view.total).toBe(BASELINE.total);
  expect(view.summary.byModule.listen).toBe(BASELINE.listen);
  expect(view.entries.every(entry => entry.moduleId === 'listen' && entry.categoryId === 'instruction' && entry.difficulty === 3)).toBe(true);
  expect(filterTopicLibrary(entries, { mode: 'generalization' }).matched).toBe(expectedGeneralization);
  expect(expectedL5).toBeGreaterThan(0);
  expect(filterTopicLibrary(entries, { difficulty: 5 }).matched).toBe(expectedL5);
  expect(filterTopicLibrary(entries, { keyword: '洗手' }).matched).toBeGreaterThan(0);
 });

 it('可玩状态按当前计划计算，不隐藏任何主题', () => {
  const plan = { moduleId: 'listen' as const, difficulty: 1 as const, mode: 'teaching' as const };
  const planned = buildTopicLibrary(catalog, questions, plan);
  expect(planned).toHaveLength(BASELINE.total);
  expect(planned.filter(entry => entry.availability === 'available')).toHaveLength(
   countQuestions(question => question.moduleId === 'listen' && question.difficulty === 1 && question.mode === 'teaching'));
  expect(availabilityOf(questions[0], { difficulty: 5 })).toBe('other_level');
  expect(availabilityOf(questions[0], { themes: ['other_skill'] })).toBe('filtered_out');
 });
});
