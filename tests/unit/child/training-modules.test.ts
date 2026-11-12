import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { trainingModules } from '@/config/training-modules';

describe('共享训练主题目录', () => {
 it('覆盖题库中每个模块的 skillId，且标签非空无重复', () => {
  for (const [moduleId, module] of Object.entries(trainingModules)) {
   expect(module.id).toBe(moduleId);
   expect(module.title).toBeTruthy();
   expect(module.description).toBeTruthy();
   expect(new Set(module.skills.map(skill => skill.id)).size).toBe(module.skills.length);
   expect(module.skills.every(skill => skill.title.trim())).toBe(true);
   const files = readdirSync('content/question-bank').filter(file => file.endsWith('.json'));
   const questions = files.flatMap(file => JSON.parse(readFileSync(`content/question-bank/${file}`, 'utf8')) as {moduleId:string;skillId:string}[]);
   expect([...new Set(questions.filter(question => question.moduleId === moduleId).map(question => question.skillId))].sort()).toEqual(module.skills.map(skill => skill.id).sort());
  }
 });
});
