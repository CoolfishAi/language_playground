import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,render} from '@testing-library/react';
import type {ComponentProps} from 'react';
import type {Announcements,DragEndEvent} from '@dnd-kit/core';
import {StoryCards} from '@/features/story/cards';
import {exerciseSchema} from '@/lib/content/schema';
import questions from '../../../content/question-bank/story.json';

const captured=vi.hoisted(()=>({end:undefined as ((event:DragEndEvent)=>void)|undefined,announce:undefined as Announcements['onDragEnd']|undefined}));
vi.mock('@dnd-kit/core',async importOriginal=>{
 const actual=await importOriginal<typeof import('@dnd-kit/core')>();
 return {...actual,DndContext:(props:ComponentProps<typeof actual.DndContext>)=>{captured.end=props.onDragEnd;captured.announce=props.accessibility?.announcements?.onDragEnd;return <actual.DndContext {...props}/>;}};
});
afterEach(cleanup);
const question=exerciseSchema.parse(questions[0]);
if(question.type!=='picture_order')throw new Error('Expected story order fixture');
const cards=question.cards;
const order=cards.map(card=>card.id);
const images=Object.fromEntries(cards.map(card=>[card.imageKey,'/test.svg']));
function event(collisions:DragEndEvent['collisions'],overId:string|null=order[0]):DragEndEvent {
 return {active:{id:order[0],data:{current:{}},rect:{current:{initial:null,translated:null}}},collisions,over:overId?{id:overId,data:{current:{}},disabled:false,rect:{left:0,top:0,right:100,bottom:100,width:100,height:100}}:null,delta:{x:600,y:0},activatorEvent:new Event('pointerup')};
}
it('commits and announces the latest collision when WebKit has not committed its over state',()=>{
 const change=vi.fn();render(<StoryCards cards={cards} order={order} images={images} onChange={change}/>);
 const drop=event([{id:order[2]},{id:order[0]}]);captured.end?.(drop);
 expect(change).toHaveBeenCalledWith([order[1],order[2],order[0],order[3]]);
 expect(captured.announce?.(drop)).toContain('第 3 张，共 4 张');
});
it('uses over only when no collision calculation was supplied',()=>{
 const change=vi.fn();render(<StoryCards cards={cards} order={order} images={images} onChange={change}/>);
 captured.end?.(event(null,order[2]));expect(change).toHaveBeenCalledWith([order[1],order[2],order[0],order[3]]);
});
it.each([{name:'empty',collisions:[]},{name:'removed',collisions:[{id:'removed-card'}]},{name:'unchanged',collisions:[{id:order[0]}]}])('does not reorder for a $name collision target',({collisions})=>{
 const change=vi.fn();render(<StoryCards cards={cards} order={order} images={images} onChange={change}/>);
 captured.end?.(event(collisions,order[2]));expect(change).not.toHaveBeenCalled();
});
it('ignores a late pointer completion after the exercise disables sorting',()=>{
 const change=vi.fn();render(<StoryCards cards={cards} order={order} images={images} onChange={change} disabled/>);
 captured.end?.(event([{id:order[2]}],order[2]));expect(change).not.toHaveBeenCalled();
});
