'use client';
import Image from 'next/image';
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { DndContext, PointerSensor, closestCenter, useSensor, useSensors, type Announcements, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, rectSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ChildButton } from '@/components/ui';
import type { Exercise } from '@/types/exercise';
import styles from './cards.module.css';
type Card = Extract<Exercise, {type:'picture_order'}>['cards'][number];
function SortableCard({ card, src, index, count, move, disabled, motionEnabled, keyboardActive, keyboardLabel, instructionsId, onKeyboard }: {card:Card; src:string; index:number; count:number; move:(delta:-1|1, focused:boolean)=>void; disabled:boolean; motionEnabled:boolean; keyboardActive:boolean; keyboardLabel?:string; instructionsId:string; onKeyboard:(event:KeyboardEvent<HTMLButtonElement>,id:string)=>void}): React.JSX.Element {
 const { attributes, listeners, setNodeRef, transform, transition } = useSortable({id:card.id, disabled});
 return <li ref={setNodeRef} data-card-id={card.id} style={{transform:CSS.Transform.toString(transform), transition:motionEnabled ? transition : 'none'}} className={`${styles.card} rounded-3xl bg-white p-4 shadow-sm`}><button type="button" {...attributes} {...listeners} data-drag-handle disabled={disabled} aria-pressed={keyboardActive || attributes['aria-pressed']} aria-describedby={instructionsId} aria-roledescription="可排序图片" aria-label={keyboardLabel ?? `拖动${card.description}`} onKeyDown={event=>onKeyboard(event,card.id)} className="min-h-12 px-4 focus-visible:outline-3 focus-visible:outline-offset-2">↕ 拖动</button><Image unoptimized src={src} alt={card.description} width={800} height={600} className="w-full h-auto rounded-2xl"/><p>{index + 1}. {card.description}</p><div className="flex flex-wrap gap-2"><ChildButton data-direction="up" variant="secondary" disabled={disabled || index === 0} aria-label={`将${card.description}上移`} onClick={event => move(-1, document.activeElement === event.currentTarget)}><span aria-hidden="true">↑ </span>上移</ChildButton><ChildButton data-direction="down" variant="secondary" disabled={disabled || index === count - 1} aria-label={`将${card.description}下移`} onClick={event => move(1, document.activeElement === event.currentTarget)}><span aria-hidden="true">↓ </span>下移</ChildButton></div></li>;
}
export function StoryCards({ cards, order, images, onChange, disabled = false, motionEnabled = true }: {cards:Card[];order:string[];images:Record<string,string>;onChange:(ids:string[])=>void;disabled?:boolean;motionEnabled?:boolean}): React.JSX.Element {
 const sensors = useSensors(useSensor(PointerSensor));
 const instructionsId=useId();
 const keyboard=useRef<{id:string;target:string}|null>(null);
 const pointerDropTarget=useRef<string|undefined>(undefined);
 const [keyboardView,setKeyboardView]=useState<{id:string;target:string}|null>(null);
 const [keyboardMessage,setKeyboardMessage]=useState('');
 useEffect(()=>{
  const cancelWhenHidden=():void=>{if(document.hidden && keyboard.current){keyboard.current=null;setKeyboardView(null);setKeyboardMessage('已取消移动。');}};
  document.addEventListener('visibilitychange',cancelWhenHidden);
  return ()=>{document.removeEventListener('visibilitychange',cancelWhenHidden);keyboard.current=null;};
 },[]);
 const list = useRef<HTMLOListElement>(null);
 const keyboardFocus = useRef<string | null>(null);
 const pendingFocus = useRef<{id:string; direction:'up'|'down'} | null>(null);
 const [moved, setMoved] = useState<{id:string; imageKey:string; destination:number} | null>(null);
 const movedCard = moved && cards.find(card=>card.id===moved.id && card.imageKey===moved.imageKey);
 const message = moved && movedCard && order[moved.destination]===moved.id ? `已将“${movedCard.description}”移到第 ${moved.destination + 1} 张，共 ${order.length} 张。` : '';
 const description = (id:string | number):string => cards.find(card=>card.id===String(id))?.description ?? '这张图片';
 const position = (id:string | number):string => `第 ${order.indexOf(String(id)) + 1} 张，共 ${order.length} 张`;
 const cancelKeyboard = ():void => { const active=keyboard.current;if(!active)return;keyboard.current=null;setKeyboardView(null);setKeyboardMessage(`已取消移动“${description(active.id)}”，位置未改变。`); };
 const keyAction = (event:KeyboardEvent<HTMLButtonElement>,id:string):void => {
  if (disabled) return;
  if (event.repeat && (event.code === 'Space' || event.code === 'Enter')) { event.preventDefault(); return; }
  const active=keyboard.current;
  if (!active) {
   if (event.code !== 'Space' && event.code !== 'Enter') return;
   event.preventDefault(); const next={id,target:id};keyboard.current=next;setKeyboardView(next);setMoved(null);setKeyboardMessage(`已拿起“${description(id)}”，${position(id)}。`);return;
  }
  if (active.target !== id) return;
  if (event.code === 'Escape' || event.code === 'Tab') { if (event.code === 'Escape') {event.preventDefault();keyboardFocus.current=active.id;} keyboard.current=null;setKeyboardView(null);setKeyboardMessage(`已取消移动“${description(active.id)}”，位置未改变。`);return; }
  if (event.code === 'Space' || event.code === 'Enter') {
   event.preventDefault();keyboardFocus.current=active.id;keyboard.current=null;setKeyboardView(null);const from=order.indexOf(active.id);const to=order.indexOf(active.target);
   if (from >= 0 && to >= 0 && from !== to) onChange(arrayMove(order,from,to));
   setKeyboardMessage(`已将“${description(active.id)}”移到${position(active.target)}。`);return;
  }
  if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.code)) return;
  event.preventDefault();
  const nodes=Array.from(list.current?.children ?? []).filter((node):node is HTMLElement=>node instanceof HTMLElement);
  const current=nodes.find(node=>node.dataset.cardId===active.target);if(!current)return;
  const from=current.getBoundingClientRect();const center={x:from.left+from.width/2,y:from.top+from.height/2};
  const candidates=nodes.filter(node=>node!==current).map(node=>{const rect=node.getBoundingClientRect();const dx=rect.left+rect.width/2-center.x;const dy=rect.top+rect.height/2-center.y;return {node,dx,dy};}).filter(({dx,dy})=>event.code==='ArrowDown'?dy>1:event.code==='ArrowUp'?dy< -1:event.code==='ArrowRight'?dx>1:dx< -1);
  candidates.sort((a,b)=>Math.hypot(a.dx,a.dy)-Math.hypot(b.dx,b.dy));const target=candidates[0]?.node;if(!target?.dataset.cardId)return;
  const next={id:active.id,target:target.dataset.cardId};keyboard.current=next;setKeyboardView(next);setKeyboardMessage(`“${description(active.id)}”将移到${position(next.target)}。`);target.scrollIntoView({block:'nearest',inline:'nearest',behavior:'auto'});target.querySelector<HTMLButtonElement>('[data-drag-handle]')?.focus({preventScroll:true});
 };
 const dropTarget = ({collisions,over}:Pick<DragEndEvent,'collisions'|'over'>):string|undefined => {
  // WebKit can deliver pointerup before dnd-kit's effect commits the newest `over`.
  // Collision results already belong to the latest measured pointer position.
  const id=collisions ? collisions[0]?.id : over?.id;
  return !disabled && id != null && order.includes(String(id)) ? String(id) : undefined;
 };
 const announcements: Announcements = {
  onDragStart: ({active})=>`已拿起“${description(active.id)}”，${position(active.id)}。`,
  onDragOver: ({active,over})=>over && active.id !== over.id ? `“${description(active.id)}”将移到${position(over.id)}。` : undefined,
  onDragEnd: ({active})=>{const target=pointerDropTarget.current;pointerDropTarget.current=undefined;return target ? `已将“${description(active.id)}”移到${position(target)}。` : `“${description(active.id)}”的位置未改变。`;},
  onDragCancel: ({active})=>{pointerDropTarget.current=undefined;return `已取消移动“${description(active.id)}”，位置未改变。`;},
 };
 useLayoutEffect(() => {
  if (keyboardFocus.current && !disabled) {
   const card=Array.from(list.current?.children ?? []).find(element=>element.getAttribute('data-card-id')===keyboardFocus.current);
   card?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'auto'});
   card?.querySelector<HTMLButtonElement>('[data-drag-handle]')?.focus({preventScroll:true});
   keyboardFocus.current=null;
  }
  const pending = pendingFocus.current;
  if (!pending) return;
  if (disabled) return;
  const card = Array.from(list.current?.children ?? []).find(element => element.getAttribute('data-card-id') === pending.id);
  const button = card?.querySelector<HTMLButtonElement>(`[data-direction="${pending.direction}"]:not(:disabled)`);
  if (document.activeElement === document.body || card?.contains(document.activeElement)) button?.focus();
  pendingFocus.current = null;
 }, [order, disabled, keyboardView]);
 const end = (event:DragEndEvent):void => { const target=dropTarget(event);pointerDropTarget.current=target;if(!target)return;const from=order.indexOf(String(event.active.id));const to=order.indexOf(target);if(from>=0 && from!==to)onChange(arrayMove(order,from,to)); };
 const moveCard = (id:string, index:number, delta:-1|1, focused:boolean):void => {
  if (disabled || index + delta < 0 || index + delta >= order.length) return;
  if (focused) {
   const destination = index + delta;
   pendingFocus.current = {id, direction: destination === 0 ? 'down' : destination === order.length - 1 ? 'up' : delta === -1 ? 'up' : 'down'};
  }
  onChange(arrayMove(order,index,index + delta));
  const card = cards.find(card=>card.id===id);
  if (card) setMoved({id, imageKey:card.imageKey, destination:index + delta});
 };
 return <><p role="status" aria-live="polite" aria-atomic="true" className="sr-only">{keyboardMessage || message}</p><p id={instructionsId} className="sr-only">按空格键拿起图片，用方向键调整位置，再按空格键放下；按 Escape 键取消。也可以使用上移、下移按钮。</p><DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={()=>{pointerDropTarget.current=undefined;keyboard.current=null;setKeyboardView(null);setMoved(null);setKeyboardMessage('');}} onDragEnd={end} accessibility={{announcements, screenReaderInstructions:{draggable:'按空格键拿起图片，用方向键调整位置，再按空格键放下；按 Escape 键取消。也可以使用上移、下移按钮。'}}}><SortableContext items={order} strategy={rectSortingStrategy}><ol ref={list} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))cancelKeyboard();}}>{order.map((id,index) => { const card = cards.find(item => item.id === id); return card ? <SortableCard key={id} card={card} src={images[card.imageKey]} index={index} count={order.length} disabled={disabled} motionEnabled={motionEnabled} keyboardActive={keyboardView?.target===id} keyboardLabel={keyboardView?.target===id && keyboardView.id!==id ? `拖动${description(keyboardView.id)}，目标${card.description}` : undefined} instructionsId={instructionsId} onKeyboard={keyAction} move={(delta,focused) => {cancelKeyboard();setKeyboardMessage('');moveCard(id,index,delta,focused);}} /> : null; })}</ol></SortableContext></DndContext></>;
}
