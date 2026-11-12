'use client';
import Image from 'next/image';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ChildButton } from '@/components/ui';
import type { Exercise } from '@/types/exercise';
type Card = Extract<Exercise, {type:'picture_order'}>['cards'][number];
function SortableCard({ card, src, index, count, move, disabled }: {card:Card; src:string; index:number; count:number; move:(delta:number)=>void; disabled:boolean}): React.JSX.Element {
 const { attributes, listeners, setNodeRef, transform, transition } = useSortable({id:card.id, disabled});
 return <li ref={setNodeRef} style={{transform:CSS.Transform.toString(transform), transition}} className="rounded-3xl bg-white p-4 shadow-sm"><button type="button" {...attributes} {...listeners} aria-label={`拖动${card.description}`} className="min-h-12 px-4">↕ 拖动</button><Image unoptimized src={src} alt={card.description} width={220} height={220}/><p>{index + 1}. {card.description}</p><div className="flex flex-wrap gap-2"><ChildButton variant="secondary" disabled={disabled || index === 0} aria-label={`将${card.description}上移`} onClick={() => move(-1)}>上移</ChildButton><ChildButton variant="secondary" disabled={disabled || index === count - 1} aria-label={`将${card.description}下移`} onClick={() => move(1)}>下移</ChildButton></div></li>;
}
export function StoryCards({ cards, order, images, onChange, disabled = false }: {cards:Card[];order:string[];images:Record<string,string>;onChange:(ids:string[])=>void;disabled?:boolean}): React.JSX.Element {
 const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor,{coordinateGetter:sortableKeyboardCoordinates}));
 const end = ({active, over}:DragEndEvent):void => { if (over && active.id !== over.id) onChange(arrayMove(order,order.indexOf(String(active.id)),order.indexOf(String(over.id)))); };
 return <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={end}><SortableContext items={order} strategy={verticalListSortingStrategy}><ol className="grid gap-4 sm:grid-cols-2">{order.map((id,index) => { const card = cards.find(item => item.id === id); return card ? <SortableCard key={id} card={card} src={images[card.imageKey]} index={index} count={order.length} disabled={disabled} move={delta => onChange(arrayMove(order,index,index + delta))} /> : null; })}</ol></SortableContext></DndContext>;
}
