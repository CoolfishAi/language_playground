import { describe, expect, it } from 'vitest';
import { completedReferences, hasCoverage, type LevelQuestion, type LevelScope } from '@/features/child-app/completion';
import type { TrainingSession } from '@/types/database';
function completedCoverage(questions: LevelQuestion[], sessions: TrainingSession[], scope: LevelScope, theme = ''): boolean { return hasCoverage(questions,completedReferences(sessions,scope),theme); }
const scope = {childId:'child',moduleId:'listen' as const,difficulty:1 as const,mode:'teaching' as const};
const questions = [{id:'A',version:1,skillId:'animals',difficulty:1},{id:'B',version:2,skillId:'objects',difficulty:2}];
function session(refs:{id:string;version:number}[], overrides:Partial<TrainingSession> = {}):TrainingSession {
 return {...scope,id:'session',status:'completed',startedAt:'2026-01-01T00:00:00.000Z',activeDurationMs:0,questionRefs:refs,...overrides};
}
describe('当前关卡覆盖', () => {
 it('空题集不能算完成，可跨完成场次汇总精确题目版本', () => {
  expect(completedCoverage([],[],scope)).toBe(false);
  expect(completedCoverage(questions,[session([{id:'A',version:1}]),session([{id:'B',version:2}])],scope)).toBe(true);
  expect(completedCoverage(questions,[session([{id:'A',version:1},{id:'B',version:1}])],scope)).toBe(false);
 });
 it('不计未完成或其他儿童、模块、难度、模式的场次', () => {
  const refs = questions.map(({id,version}) => ({id,version}));
  for (const overrides of [{status:'in_progress' as const},{status:'abandoned' as const},{childId:'other'},{moduleId:'story' as const},{difficulty:2 as const},{mode:'generalization' as const}]) expect(completedCoverage(questions,[session(refs,overrides)],scope)).toBe(false);
 });
 it('按所选主题只比较该主题题目', () => {
  expect(completedCoverage(questions,[session([{id:'A',version:1}])],scope,'animals')).toBe(true);
  expect(completedCoverage(questions,[session([{id:'A',version:1}])],scope,'objects')).toBe(false);
  expect(completedCoverage(questions,[],scope,'unknown')).toBe(false);
 });
 it('不限定难度与模式时跨场次汇总', () => {
  const moduleScope = {childId:'child',moduleId:'listen' as const};
  const refs = questions.map(({id,version}) => ({id,version}));
  expect(completedCoverage(questions,[session(refs,{difficulty:3,mode:'generalization'})],moduleScope)).toBe(true);
  expect(completedCoverage(questions,[session([{id:'A',version:1},{id:'B',version:1}])],moduleScope)).toBe(false);
 });
});
