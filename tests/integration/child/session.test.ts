import 'fake-indexeddb/auto';
import { describe, it, expect } from 'vitest';
import { createChildSession } from '@/features/child-app/session';
import { createLocalRepository } from '@/lib/db/repository';
import { exerciseSchema } from '@/lib/content/schema';
import questions from '../../../content/question-bank/listen.json';

describe('儿童训练会话', () => {
 it('保存选择并恢复同一题和顺序，结算只奖励一次', async () => {
  const repo = createLocalRepository({ name: `child-${crypto.randomUUID()}` });
  const profile = await repo.getOrCreateProfile();
  const question = exerciseSchema.parse(questions[0]);
  const context = { childId: profile.id, moduleId: 'listen' as const, difficulty: 1 as const, mode: 'teaching' as const };
  const first = await createChildSession(repo, [question], context, { play: async () => {}, stop: () => {} });
  const order = first.engine.snapshot().attempt!.optionOrder;
  await first.change(() => first.engine.answer());
  first.dispose();
  const saved = await repo.findResumableSession(profile.id, 'listen');
  const restored = await createChildSession(repo, [question], context, { play: async () => {}, stop: () => {} }, saved!.checkpoint);
  expect(restored.engine.snapshot().attempt!.optionOrder).toEqual(order);
  await restored.change(() => restored.engine.select('option1'));
  await restored.finish();
  expect((await repo.listRewards({childId:profile.id})).reduce((n, reward) => n + reward.stars, 0)).toBe(1);
  restored.dispose();
 });
});
