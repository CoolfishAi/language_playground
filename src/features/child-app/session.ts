import { createId } from '@/lib/id';
import type { StoreApi } from 'zustand/vanilla';
import { createTrainingStore } from '@/stores/training-store';
import type { TrainingEngine } from '@/features/training/engine';
import type { AppRepository } from '@/lib/db';
import type { Exercise, TrainingAudio, TrainingSessionContext, TrainingSnapshot, TrainingState } from '@/types/training';

function shuffle(ids: string[]): string[] {
 const result = [...ids];
 for (let i = result.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [result[i], result[j]] = [result[j], result[i]]; }
 return result;
}
export interface ChildSession {
 engine: TrainingEngine;
 store: StoreApi<TrainingState>;
 save(force?: boolean): Promise<void>;
 change(action: () => void): Promise<void>;
 finish(): Promise<void>;
 refresh(options?: { restore?: boolean }): Promise<'active' | 'completed' | 'missing'>;
 next(): Promise<void>;
 dispose(): void;
}
export async function createChildSession(repo: AppRepository, questions: Exercise[], context: TrainingSessionContext, audio: TrainingAudio, checkpoint?: TrainingSnapshot, sessionId?: string, planned?: { plannedDifficulty?: number; plannedMode?: string }): Promise<ChildSession> {
 const training = createTrainingStore({ repository: repo, audio, id: () => sessionId ?? createId(), now: () => Date.now() });
 const {engine, store} = training;
 const restore = (snapshot: TrainingSnapshot): void => {
  if (snapshot.childId !== context.childId || snapshot.moduleId !== context.moduleId || snapshot.difficulty !== context.difficulty || snapshot.mode !== context.mode || (sessionId && snapshot.sessionId !== sessionId)) throw new Error('Session context mismatch');
  engine.restore(snapshot, questions);
 };
 try {
  if (checkpoint) restore(checkpoint);
  else {
   const existing = sessionId ? await repo.getSession(sessionId) : undefined;
   if (existing) {
    if (existing.status !== 'in_progress' || !existing.checkpoint) throw new Error('Session unavailable');
    restore(existing.checkpoint);
   } else {
    engine.start(questions, context);
    const first = questions[0];
    if ('options' in first) engine.setOptionOrder(shuffle(first.options.map(o => o.id)));
    if (first.type === 'picture_order') engine.setCardOrder(shuffle(first.cards.map(c => c.id)));
    try { await repo.startSession(engine.snapshot(), planned); }
    catch (error) {
     const winner = sessionId ? await repo.getSession(sessionId) : undefined;
     if (!winner || winner.status !== 'in_progress' || !winner.checkpoint) throw error;
     restore(winner.checkpoint);
    }
   }
  }
 } catch (error) { training.dispose(); throw error; }
 let queue: Promise<void> = Promise.resolve();
 let savePending: {revision:number; promise:Promise<void>} | undefined;
 let finishPending: Promise<void> | undefined;
 let nextPending: Promise<void> | undefined;
 let advancing = false;
 const save = (force = false): Promise<void> => {
  const snap = engine.snapshot();
  if (!force && savePending?.revision === snap.revision) return savePending.promise;
  const promise = queue.catch(() => {}).then(() => repo.saveCheckpoint(snap));
  queue = promise;
  savePending = {revision:snap.revision,promise};
  void promise.finally(() => { if (savePending?.promise === promise) savePending = undefined; }).catch(() => {});
  return promise;
 };
 return {
  engine, store, save,
  async change(action: () => void): Promise<void> { if (advancing) { await save(); advancing = false; } action(); await save(); },
  finish(): Promise<void> {
   if (finishPending) return finishPending;
   const operation = (async ():Promise<void> => { if (engine.getState().settled) return; await save(); await engine.finalize(); })();
   finishPending = operation;
   void operation.finally(() => { if (finishPending === operation) finishPending = undefined; }).catch(() => {});
   return operation;
  },
  async refresh(options?: { restore?: boolean }): Promise<'active' | 'completed' | 'missing'> {
   await queue.catch(() => {});
   const current = engine.snapshot(); const stored = await repo.getSession(current.sessionId);
   if (!stored || stored.status === 'abandoned') return 'missing';
   if (stored.status === 'completed') return 'completed';
   if (!stored.checkpoint || stored.childId !== current.childId || stored.moduleId !== current.moduleId) return 'missing';
   // 忙碌时本地已有未提交作答，推迟覆盖（等下一次可见性刷新再恢复）。
   if (options?.restore === false) return 'active';
   if (stored.checkpoint.revision > current.revision) restore(stored.checkpoint);
   return 'active';
  },
  next(): Promise<void> {
   if (nextPending) return nextPending;
   const operation = (async ():Promise<void> => {
    if (!advancing) {
     if (engine.getState().phase !== 'completed') engine.next();
     advancing = true;
     const state = engine.getState();
     if (state.phase !== 'completed') {
      const current = questions[state.index];
      if ('options' in current) engine.setOptionOrder(shuffle(current.options.map(o => o.id)));
      if (current.type === 'picture_order') engine.setCardOrder(shuffle(current.cards.map(c => c.id)));
     }
    }
    const state = engine.getState();
    if (state.phase === 'completed') await repo.completeSession(state.sessionId);
    else await save();
    advancing = false;
   })();
   nextPending = operation;
   void operation.finally(() => { if (nextPending === operation) nextPending = undefined; }).catch(() => {});
   return operation;
  },
  dispose(): void { training.dispose(); },
 };
}
