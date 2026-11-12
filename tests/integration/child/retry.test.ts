import 'fake-indexeddb/auto';
import { describe, it, expect, vi } from 'vitest';
import { createChildSession } from '@/features/child-app/session';
import { createLocalRepository } from '@/lib/db/repository';
import { exerciseSchema } from '@/lib/content/schema';
import questions from '../../../content/question-bank/listen.json';
const audio = {play: async ():Promise<void> => {}, stop: ():void => {}};
async function setup() {
 const repo = createLocalRepository({name:`recovery-${crypto.randomUUID()}`});
 const profile = await repo.getOrCreateProfile();
 const items = questions.slice(0,2).map(q => exerciseSchema.parse(q));
 const context = {childId:profile.id,moduleId:'listen' as const,difficulty:1 as const,mode:'teaching' as const};
 const session = await createChildSession(repo,items,context,audio);
 return {repo,profile,items,context,session};
}
describe('保存恢复', () => {
 it('checkpoint 失败后原答案可直接重试完成，双击只结算一次', async () => {
  const {repo,session} = await setup();
  await session.change(() => session.engine.answer());
  const save = vi.spyOn(repo,'saveCheckpoint').mockRejectedValueOnce(new Error('offline'));
  await expect(session.change(() => session.engine.select('option1'))).rejects.toThrow();
  const id = session.engine.snapshot().attempt!.id;
  const finalize = vi.spyOn(repo,'finalizeAttempt');
  await Promise.all([session.finish(),session.finish()]);
  expect(save).toHaveBeenCalledTimes(2);
  expect(finalize).toHaveBeenCalledTimes(1);
  expect(session.engine.snapshot().attempt).toMatchObject({id,result:'independent'});
  session.dispose();
 });
 it('推进后保存失败重试只保存同一题，不跳题', async () => {
  const {repo,session} = await setup();
  await session.change(() => {session.engine.answer();session.engine.select('option1');}); await session.finish();
  vi.spyOn(repo,'saveCheckpoint').mockRejectedValueOnce(new Error('offline'));
  await expect(session.next()).rejects.toThrow();
  const attempt = session.engine.snapshot().attempt!;
  await session.next();
  expect(session.engine.snapshot().attempt).toMatchObject({id:attempt.id,exerciseId:'L002'});
  expect((await repo.getSession(attempt.sessionId))?.checkpoint?.attempt?.id).toBe(attempt.id);
  session.dispose();
 });
});
it('同一场次 ID 重复创建恢复首次快照，隔离其他场次', async () => {
 const {repo,profile,items,context,session} = await setup();
 const id = crypto.randomUUID();
 const first = await createChildSession(repo,items,context,audio,undefined,id);
 const firstAttempt = first.engine.snapshot().attempt!;
 const again = await createChildSession(repo,items,context,audio,undefined,id);
 expect(again.engine.snapshot().attempt).toMatchObject({id:firstAttempt.id,optionOrder:firstAttempt.optionOrder});
 expect(again.engine.snapshot().sessionId).not.toBe(session.engine.snapshot().sessionId);
 await expect(createChildSession(repo,items,{...context,childId:'other'},audio,undefined,id)).rejects.toThrow();
 expect((await repo.listHistory(profile.id)).length).toBe(2);
 first.dispose(); again.dispose(); session.dispose();
});
it('结算已落盘但响应丢失时复用首次结果且不重复奖励', async () => {
 const {repo,profile,session} = await setup();
 await session.change(() => {session.engine.answer();session.engine.select('option1');});
 const real = repo.finalizeAttempt.bind(repo); let calls = 0;
 vi.spyOn(repo,'finalizeAttempt').mockImplementation(async input => { const result = await real(input); if (++calls === 1) throw new Error('response lost'); return result; });
 await expect(session.finish()).rejects.toThrow();
 await session.finish();
 expect(session.engine.snapshot().settled).toBe(true);
 expect(await repo.totalStars(profile.id)).toBe(1);
 session.dispose();
});
it('恢复前检查场次完成与清除状态，store同步引擎', async () => {
 const {repo,session} = await setup();
 let updates = 0; const off = session.store.subscribe(() => updates++);
 await session.change(() => session.engine.answer());
 expect(updates).toBeGreaterThan(0); expect(session.store.getState().phase).toBe('answering');
 await repo.clearLocalData();
 expect(await session.refresh()).toBe('missing');
 off(); session.dispose();
});
it('在途保存和推进重复请求只执行一次', async () => {
 const {repo,session} = await setup();
 let release!: () => void; const gate = new Promise<void>(resolve => {release = resolve;});
 const realSave = repo.saveCheckpoint.bind(repo); const save = vi.spyOn(repo,'saveCheckpoint').mockImplementation(async snap => {await gate; await realSave(snap);});
 const one = session.save(); const two = session.save(); expect(one).toBe(two); release(); await Promise.all([one,two]); expect(save).toHaveBeenCalledTimes(1);
 await session.change(() => {session.engine.answer();session.engine.select('option1');}); await session.finish();
 await Promise.all([session.next(),session.next()]); expect(session.engine.snapshot().index).toBe(1); session.dispose();
});
it('另一标签完成同一场次后返回已完成状态', async () => {
 const {repo,profile,items,context,session} = await setup();
 const id = session.engine.snapshot().sessionId;
 const other = await createChildSession(repo,items,context,audio,(await repo.getSession(id))!.checkpoint,id);
 await other.change(() => {other.engine.answer();other.engine.select('option1');}); await other.finish(); await other.next();
 await other.change(() => {other.engine.answer();other.engine.select('option1');}); await other.finish(); await other.next();
 expect((await repo.getSession(id))?.status).toBe('completed'); expect(await session.refresh()).toBe('completed');
 expect(await repo.totalStars(profile.id)).toBe(2); other.dispose(); session.dispose();
});
it('失败的保存队列不会阻塞后续场次补查', async () => {
 const {repo,session} = await setup();
 vi.spyOn(repo,'saveCheckpoint').mockRejectedValueOnce(new Error('offline'));
 await expect(session.change(() => session.engine.answer())).rejects.toThrow();
 expect(await session.refresh()).toBe('active');
 expect(session.engine.getState().phase).toBe('answering');
 await session.save(); session.dispose();
});
