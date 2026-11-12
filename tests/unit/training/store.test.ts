import { describe, expect, it, vi } from 'vitest';
import { createTrainingStore } from '../../../src/stores/training-store';
import type { Exercise } from '../../../src/types/exercise';
const q={id:'q',title:'t',moduleId:'listen',skillId:'s',difficulty:1,mode:'teaching',objective:'o',prompt:{text:'p',audioKey:'p'},hints:[],parentGuide:{instruction:'i',exampleAnswers:[],observationPoints:[]},rewardStars:1,version:1,status:'draft',type:'picture_select',options:[{id:'a',label:'a',imageKey:'a'}],acceptedOptionIds:['a']} satisfies Exercise;
describe('training store',()=>{
 it('publishes engine transitions and disposes its subscription and audio',()=>{const stop=vi.fn();const {store,engine,dispose}=createTrainingStore({id:()=> 'session',now:()=>1,repository:{finalizeAttempt:async input=>input},audio:{play:async()=>{},stop}});const phases:string[]=[];const unsubscribe=store.subscribe(state=>phases.push(state.phase));engine.start([q],{childId:'child',moduleId:'listen',difficulty:1,mode:'teaching'});engine.answer();expect(phases).toEqual(['presenting','answering']);const previous=store.getState();dispose();expect(stop).toHaveBeenCalledTimes(2);expect(()=>engine.select('a')).toThrow();expect(store.getState()).toBe(previous);expect(phases).toEqual(['presenting','answering']);unsubscribe();dispose();expect(stop).toHaveBeenCalledTimes(2);});
});
