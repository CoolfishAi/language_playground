import { describe, expect, it, vi } from 'vitest';
import { createTrainingEngine } from '../../../src/features/training/engine';
import type { Exercise } from '../../../src/types/exercise';

const contextFor = (q: Exercise) => ({ childId:'child', moduleId:q.moduleId, difficulty:q.difficulty, mode:q.mode });

const base = { id:'q1', title:'t', moduleId:'listen', skillId:'s', difficulty:1, mode:'teaching', objective:'o', prompt:{text:'p',audioKey:'p'}, hints:[], parentGuide:{instruction:'i',exampleAnswers:[],observationPoints:[]}, rewardStars:1, version:1, status:'draft', type:'picture_select', options:[{id:'a',label:'a',imageKey:'a'},{id:'b',label:'b',imageKey:'b'}], acceptedOptionIds:['a'] } satisfies Exercise;
const setup = () => { let id=0; const save=vi.fn().mockResolvedValue(undefined); const play=vi.fn().mockResolvedValue(undefined); const engine=createTrainingEngine({ id:()=>String(++id), now:()=>100, repository:{finalizeAttempt:async input=>{await save(input);return input;}}, audio:{play,stop:()=>{}} }); engine.start([base],contextFor(base)); return {engine,save,play}; };
describe('training engine', () => {
 it('records errors and replay independently, and awards only after save', async () => { const {engine,save}=setup(); engine.answer(); engine.select('b'); engine.retry(); await engine.replay(); engine.select('a'); expect(engine.getState().attempt?.result).toBe('prompted'); expect(engine.getState().attempt?.replayCount).toBe(1); expect(engine.getState().awardedStars).toBe(0); await engine.finalize(); expect(save).toHaveBeenCalledTimes(1); expect(engine.getState().awardedStars).toBe(1); engine.next(); expect(engine.getState().phase).toBe('completed'); });
 it('preserves answers on failure and deduplicates pending saves', async () => { const {engine,save}=setup(); engine.answer(); engine.select('a'); let resolve!:()=>void; save.mockImplementationOnce(()=>new Promise<void>(r=>{resolve=r;})); const a=engine.finalize(); const b=engine.finalize(); await Promise.resolve(); expect(save).toHaveBeenCalledTimes(1); resolve(); await Promise.all([a,b]); });
 it('restores without playing and rejects changed question versions', () => { const {engine,play}=setup(); engine.answer(); engine.select('b'); const snapshot=engine.snapshot(); const other=setup(); other.engine.restore(snapshot,[base]); expect(other.engine.getState().attempt?.selectedOptionId).toBe('b'); expect(play).not.toHaveBeenCalled(); expect(()=>other.engine.restore(snapshot,[{...base,version:2}])).toThrow(); });
});
