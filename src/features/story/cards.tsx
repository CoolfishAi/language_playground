'use client';
import Image from 'next/image';
import { useLayoutEffect, useRef } from 'react';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ChildButton } from '@/components/ui';
import type { Exercise } from '@/types/exercise';
type Card = Extract<Exercise, {type:'picture_order'}>['cards'][number];
function SortableCard({ card, src, index, count, move, disabled }: {card:Card; src:string; index:number; count:number; move:(delta:-1|1, focused:boolean)=>void; disabled:boolean}): React.JSX.Element {
 const { attributes, listeners, setNodeRef, transform, transition } = useSortable({id:card.id, disabled});
 return <li ref={setNodeRef} data-card-id={card.id} style={{transform:CSS.Transform.toString(transform), transition}} className="rounded-3xl bg-white p-4 shadow-sm"><button type="button" {...attributes} {...listeners} aria-label={`拖动${card.description}`} className="min-h-12 px-4">↕ 拖动</button><Image unoptimized src={src} alt={card.description} width={800} height={600} className="w-full h-auto rounded-2xl"/><p>{index + 1}. {card.description}</p><div className="flex flex-wrap gap-2"><ChildButton data-direction="up" variant="secondary" disabled={disabled || index === 0} aria-label={`将${card.description}上移`} onClick={event => move(-1, document.activeElement === event.currentTarget)}>上移</ChildButton><ChildButton data-direction="down" variant="secondary" disabled={disabled || index === count - 1} aria-label={`将${card.description}下移`} onClick={event => move(1, document.activeElement === event.currentTarget)}>下移</ChildButton></div></li>;
}
export function StoryCards({ cards, order, images, onChange, disabled = false }: {cards:Card[];order:string[];images:Record<string,string>;onChange:(ids:string[])=>void;disabled?:boolean}): React.JSX.Element {
 const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor,{coordinateGetter:sortableKeyboardCoordinates}));
 const list = useRef<HTMLOListElement>(null);
 const pendingFocus = useRef<{id:string; direction:'up'|'down'} | null>(null);
 useLayoutEffect(() => {
  const pending = pendingFocus.current;
  if (!pending) return;
  if (disabled) return;
  const card = Array.from(list.current?.children ?? []).find(element => element.getAttribute('data-card-id') === pending.id);
  const button = card?.querySelector<HTMLButtonElement>(`[data-direction="${pending.direction}"]:not(:disabled)`);
  if (document.activeElement === document.body || card?.contains(document.activeElement)) button?.focus();
  pendingFocus.current = null;
 }, [order, disabled]);
 const end = ({active, over}:DragEndEvent):void => { if (over && active.id !== over.id) onChange(arrayMove(order,order.indexOf(String(active.id)),order.indexOf(String(over.id)))); };
 const moveCard = (id:string, index:number, delta:-1|1, focused:boolean):void => {
  if (focused) {
   const destination = index + delta;
   pendingFocus.current = {id, direction: destination === 0 ? 'down' : destination === order.length - 1 ? 'up' : delta === -1 ? 'up' : 'down'};
  }
  onChange(arrayMove(order,index,index + delta));
 };
 return <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={end}><SortableContext items={order} strategy={verticalListSortingStrategy}><ol ref={list} className="grid gap-4 sm:grid-cols-2">{order.map((id,index) => { const card = cards.find(item => item.id === id); return card ? <SortableCard key={id} card={card} src={images[card.imageKey]} index={index} count={order.length} disabled={disabled} move={(delta,focused) => moveCard(id,index,delta,focused)} /> : null; })}</ol></SortableContext></DndContext>;
}
