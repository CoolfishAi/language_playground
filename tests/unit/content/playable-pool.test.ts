import { describe, expect, it } from 'vitest';
import { effectiveLevel, playableCount, playablePool } from '@/lib/content/playable-pool';

const questions = [
 { id: 'A1', moduleId: 'listen', mode: 'teaching', skillId: 'animal_recognition', difficulty: 1, version: 1 },
 { id: 'A2', moduleId: 'listen', mode: 'generalization', skillId: 'animal_recognition', difficulty: 1, version: 1 },
 { id: 'B1', moduleId: 'listen', mode: 'generalization', skillId: 'object_recognition', difficulty: 2, version: 1 },
 { id: 'B2', moduleId: 'listen', mode: 'teaching', skillId: 'object_recognition', difficulty: 2, version: 1 },
 { id: 'S1', moduleId: 'speak', mode: 'teaching', skillId: 'picture_description', difficulty: 1, version: 1 },
];

describe('可玩池包含两种模式（2026-11-20）', () => {
 it('不再按训练模式过滤，另一模式的题仍可玩', () => {
  const pool = playablePool(questions, 'listen', { mode: 'teaching', themes: [] });
  expect(pool.map(question => question.id).sort()).toEqual(['A1', 'A2', 'B1', 'B2']);
  expect(playableCount(pool, 'animal_recognition', 1)).toBe(2);
 });

 it('同难度内计划模式的题排前，开局仍用计划模式', () => {
  const pool = playablePool(questions, 'listen', { mode: 'generalization', themes: [] });
  expect(pool.slice(0, 2).map(question => question.id)).toEqual(['A2', 'A1']);
  const animal = pool.filter(question => question.skillId === 'animal_recognition');
  expect(effectiveLevel(animal, 1)).toBe(1);
  expect(animal[0].mode).toBe('generalization');
 });

 it('主题白名单仍然生效', () => {
  const pool = playablePool(questions, 'listen', { mode: 'teaching', themes: ['object_recognition'] });
  expect(pool.map(question => question.id).sort()).toEqual(['B1', 'B2']);
 });
});
