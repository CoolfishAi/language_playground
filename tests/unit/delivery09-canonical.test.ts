import { describe, expect, it } from 'vitest';
import { createTrainingEngine } from '../../src/features/training/engine';
import type { Exercise } from '../../src/types/exercise';
import type { TrainingSettlement } from '../../src/types/training';

const question = { id:'q', title:'q', moduleId:'listen', skillId:'s', difficulty:1, mode:'teaching', objective:'o', prompt:{text:'p',audioKey:'p'}, hints:[], parentGuide:{instruction:'i',exampleAnswers:[],observationPoints:[]}, rewardStars:1, version:1, status:'draft', type:'picture_select', options:[{id:'a',label:'a',imageKey:'a'}], acceptedOptionIds:['a'] } satisfies Exercise;

describe('canonical settlement', () => {
  it('uses the saved attempt and duration when another tab settled first', async () => {
    let now = 100;
    let canonical: TrainingSettlement | undefined;
    const repository = { finalizeAttempt: async (input: TrainingSettlement) => (canonical ??= input) };
    const ports = { id: () => 'session', now: () => now, repository, audio: { play: async () => {}, stop: () => {} } };
    const first = createTrainingEngine(ports);
    const second = createTrainingEngine(ports);
    first.start([question], { childId:'child', moduleId:'listen', difficulty:1, mode:'teaching' });
    second.restore(first.snapshot(), [question]);
    first.answer(); first.select('a');
    now = 110;
    await first.finalize();
    second.answer(); second.select('a');
    now = 200;
    await second.finalize();
    expect(second.getState().attempt).toEqual(canonical?.attempt);
    expect(second.getState().activeDurationMs).toBe(canonical?.checkpoint.activeDurationMs);
  });
});
