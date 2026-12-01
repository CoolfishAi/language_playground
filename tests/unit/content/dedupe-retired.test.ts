// @vitest-environment node
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { z } from 'zod';
import { validateBank, type Exercise } from '../../../src/lib/content/schema';
import { parseRetiredExercises } from '../../../src/lib/content/retired';

const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
const bank = validateBank(['listen', 'speak', 'story'].flatMap(module => {
 const data = read(`content/question-bank/${module}.json`);
 if (!Array.isArray(data)) throw new Error(`Invalid question bank: ${module}`);
 return data as unknown[];
}));
const retired = parseRetiredExercises(read('content/demo/retired.json'));
const selection = z.array(z.string()).parse((read('content/demo/courses.json') as { exerciseIds: string[] }).exerciseIds);
const byId = new Map(bank.map(question => [question.id, question]));

// 同一句话 + 同一目标图片/同一组故事卡片 + 同一判定规则 = 同一道题。
// 只改写措辞（“请找到香蕉” / “请找到香蕉。”）或换一批干扰图片，仍视为同一任务。
const normalize = (text: string): string => text.replace(/[\s，。！？、,.!?（）()]/g, '');
const targetOf = (question: Exercise): string => {
 if (question.type === 'picture_select') {
  return 'choice:' + question.options.filter(option => question.acceptedOptionIds.includes(option.id)).map(option => option.imageKey).sort().join('|');
 }
 if (question.type === 'sequence_select') {
  return 'sequence:' + question.options.filter(option => question.acceptedOptionIds.includes(option.id)).flatMap(option => option.frames.map(frame => frame.imageKey)).sort().join('|');
 }
 if (question.type === 'picture_order') return 'order:' + question.cards.map(card => card.imageKey).sort().join('|') + ':' + JSON.stringify(question.orderRule);
 if (question.type === 'story_recall') return 'recall:' + question.cards.map(card => card.imageKey).sort().join('|');
 return 'scene:' + question.sceneImageKey;
};
const signatureOf = (question: Exercise): string => [question.moduleId, question.skillId, normalize(question.prompt.text), targetOf(question)].join('::');
const picturesOf = (question: Exercise): string => question.type === 'picture_order' || question.type === 'story_recall'
 ? question.cards.map(card => card.imageKey).sort().join('|')
 : targetOf(question).replace(/:{[\s\S]*$/, '');

it('正式包不再出现“同一句话 + 同一目标图”的重复题', () => {
 const shipped = selection.map(id => {
  const question = byId.get(id);
  if (!question) throw new Error(`正式题不在源题库: ${id}`);
  return question;
 });
 expect(shipped).toHaveLength(167);
 const groups = new Map<string, string[]>();
 for (const question of shipped) groups.set(signatureOf(question), [...(groups.get(signatureOf(question)) ?? []), question.id]);
 const duplicates = [...groups].filter(([, ids]) => ids.length > 1);
 expect(duplicates).toEqual([]);
 // 用户点名的例子：同一条指令不再重复出现三次
 expect(shipped.filter(question => normalize(question.prompt.text) === '请找到香蕉').map(question => question.id)).toEqual(['L005']);
});

it('退役清单就是源题库与正式包的差额，每条都指向仍在使用的代表题', () => {
 const retiredIds = retired.entries.map(entry => entry.id);
 const notSelected = bank.map(question => question.id).filter(id => !selection.includes(id)).sort();
 expect(retiredIds.slice().sort()).toEqual(notSelected);
 expect(retiredIds.some(id => selection.includes(id))).toBe(false);
 expect(new Set(retiredIds).size).toBe(retiredIds.length);
 for (const entry of retired.entries) {
  const kept = byId.get(entry.duplicateOf);
  expect(kept, `${entry.id}: 代表题 ${entry.duplicateOf} 不存在`).toBeDefined();
  expect(selection).toContain(entry.duplicateOf);
  expect(entry.reason).toContain(entry.duplicateOf);
  // 登记理由必须属实：退役题与代表题用的是同一套图片与同一个正确目标
  const drop = byId.get(entry.id);
  expect(drop, `${entry.id}: 退役题不在源题库`).toBeDefined();
  expect(picturesOf(drop!)).toBe(picturesOf(kept!));
 }
});
