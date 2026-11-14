'use client';

import {useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent} from 'react';
import styles from './controls.module.css';

export type ParentSelectOption={value:string;label:string};
type SelectProps={id:string;label:string;value:string;options:readonly ParentSelectOption[];onChange:(value:string)=>void;disabled?:boolean;plain?:boolean};
type Popup={signature:string;active:number;keyboard:boolean};

/** Select-only combobox: exploration is provisional until the user confirms. */
export function ParentSelect({id,label,value,options,onChange,disabled=false,plain=false}:SelectProps):React.JSX.Element {
 const signature=JSON.stringify([value,options,disabled]);
 const [view,setView]=useState<{signature:string;popup:Popup|null}>({signature,popup:null});
 const popupRef=useRef<Popup|null>(null);
 const root=useRef<HTMLDivElement>(null);
 const trigger=useRef<HTMLButtonElement>(null);
 const typed=useRef({text:'',time:0});
 // Reset provisional selection when the caller replaces options/value or disables the field.
 if(view.signature!==signature)setView({signature,popup:null});
 const popup=view.signature===signature?view.popup:null;
 const open=!!popup && !disabled && options.length>0;
 const current=options.findIndex(option=>option.value===value);
 const listId=`${id}-listbox`;
 const optionId=(index:number):string=>`${id}-option-${index}`;
 useLayoutEffect(()=>{popupRef.current=null;typed.current={text:'',time:0};},[signature]);
 function show(active:number,keyboard:boolean):void {
  if(disabled || !options.length)return;
  const next={signature,active:Math.max(0,Math.min(options.length-1,active)),keyboard};
  popupRef.current=next;setView({signature,popup:next});
 }
 function close(accept:boolean,restoreFocus=false):void {
  const pending=popupRef.current;
  popupRef.current=null;typed.current={text:'',time:0};setView({signature,popup:null});
  if(accept && !disabled && pending?.signature===signature){const option=options[pending.active];if(option && option.value!==value)onChange(option.value);}
  if(restoreFocus){trigger.current?.focus({preventScroll:true});trigger.current?.scrollIntoView?.({block:'nearest',inline:'nearest',behavior:'auto'});}
 }
 useEffect(()=>{
  if(!open)return;
  const outside=(event:PointerEvent):void=>{if(event.target instanceof Node && !root.current?.contains(event.target))close(false);};
  document.addEventListener('pointerdown',outside,true);
  return ()=>document.removeEventListener('pointerdown',outside,true);
 });
 const active=popup?.active ?? -1;
 useEffect(()=>{
  if(open)document.getElementById(`${id}-option-${active}`)?.scrollIntoView?.({block:'nearest',inline:'nearest',behavior:'auto'});
 },[open,active,id]);
 function keyDown(event:KeyboardEvent<HTMLButtonElement>):void {
  if(disabled || event.ctrlKey || event.metaKey)return;
  const pending=popupRef.current?.signature===signature?popupRef.current:null;
  const position=pending?.active ?? Math.max(0,current);
  if(event.key==='Tab'){if(pending)close(true);return;}
  if(event.key==='Escape'){if(pending){event.preventDefault();close(false,true);}return;}
  if(event.key==='Enter' || event.key===' '){event.preventDefault();if(!event.repeat){if(pending)close(true,true);else show(position,true);}return;}
  if(event.altKey && event.key==='ArrowUp'){if(pending){event.preventDefault();close(true,true);}return;}
  if(['ArrowDown','ArrowUp','Home','End','PageDown','PageUp'].includes(event.key)){
   event.preventDefault();
   if(event.key==='Home')show(0,true);
   else if(event.key==='End')show(options.length-1,true);
   else if(event.key==='PageDown')show(position+10,true);
   else if(event.key==='PageUp')show(position-10,true);
   else if(!pending || event.altKey)show(event.key==='ArrowUp'?0:position,true);
   else show(position+(event.key==='ArrowDown'?1:-1),true);
   return;
  }
  if(event.key.length===1 && !event.altKey){
   event.preventDefault();const now=Date.now();const character=event.key.toLocaleLowerCase();
   const previous=now-typed.current.time<750?typed.current.text:'';
   const repeated=previous.length>0 && Array.from(previous).every(letter=>letter===character);
   const text=repeated?character:previous+character;typed.current={text,time:now};
   const start=repeated?position+1:0;
   for(let offset=0;offset<options.length;offset++){const index=(start+offset)%options.length;if(options[index].label.toLocaleLowerCase().startsWith(text)){show(index,true);break;}}
  }
 }
 return <div ref={root} className={styles.select} data-open={open} data-plain={plain} data-count={options.length} data-keyboard={popup?.keyboard || undefined} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))close(true);}}>
  <label id={`${id}-label`} htmlFor={id}>{label}</label>
  <button ref={trigger} id={id} type="button" role="combobox" aria-labelledby={`${id}-label`} aria-haspopup="listbox" aria-controls={listId} aria-expanded={open} aria-activedescendant={open?optionId(active):undefined} disabled={disabled || !options.length} className={styles.trigger} onKeyDown={keyDown} onClick={()=>{trigger.current?.focus({preventScroll:true});if(popupRef.current?.signature===signature)close(false,true);else show(Math.max(0,current),false);}}>
   <span>{options[current]?.label ?? '请选择'}{!plain && <span aria-hidden="true">　⌄</span>}</span>{plain && <span aria-hidden="true">⌄</span>}
  </button>
  {open && <ul id={listId} role="listbox" aria-labelledby={`${id}-label`} className={styles.options}>{options.map((option,index)=><li key={option.value} id={optionId(index)} role="option" aria-label={option.label} aria-selected={index===active} data-active={index===active} className={styles.option} onMouseDown={event=>event.preventDefault()} onPointerMove={event=>{if(event.pointerType==='mouse' && index!==popupRef.current?.active)show(index,false);}} onClick={()=>{show(index,false);close(true,true);}}>{!plain && index===active && <span aria-hidden="true">✓ </span>}{option.label}</li>)}</ul>}
 </div>;
}

export function ParentToggle({label,checked,onChange,disabled=false}:{label:string;checked:boolean;onChange:(checked:boolean)=>void;disabled?:boolean}):React.JSX.Element {
 return <label className={styles.toggleRow}><span>{label}</span><span className={styles.toggleControl}><input aria-label={label} type="checkbox" checked={checked} disabled={disabled} onChange={event=>onChange(event.target.checked)}/><span aria-hidden="true">{checked?'开启':'关闭'}</span></span></label>;
}
