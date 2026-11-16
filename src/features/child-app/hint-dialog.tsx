'use client';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { AppIllustration } from '@/components/illustrations';
import { FigmaDraftArtwork } from '@/components/illustrations/figma-draft';
import { useAppRuntime } from './runtime';
import { ChildButton, HintPanel } from '@/components/ui';
import styles from './exit-dialog.module.css';

export function HintDialog({children, example, busy, error, onClose, onExample, onRetry}: {children:ReactNode;example:string;busy:boolean;error:string;onClose:()=>void;onExample:()=>void;onRetry:()=>void}):React.JSX.Element {
 const runtime=useAppRuntime();
 const dialog=useRef<HTMLDialogElement>(null); const [showExample,setShowExample]=useState(false);
 useLayoutEffect(()=>{
  const element=dialog.current;if(!element)return;
  const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
  if(typeof element.showModal==='function')element.showModal();else element.setAttribute('open','');
  element.querySelector<HTMLElement>('h2')?.focus();
  return ()=>{if(element.open && typeof element.close==='function')element.close();if(previous?.isConnected && !previous.matches(':disabled'))previous.focus();else document.querySelector<HTMLElement>('main h1')?.focus();};
 },[]);
 return <dialog ref={dialog} className={styles.dialog} aria-labelledby="hint-title" onCancel={event=>{event.preventDefault();if(!busy)onClose();}}>
  <div className={styles.heading}><h2 id="hint-title" tabIndex={-1}>芽芽的小提示</h2><ChildButton variant="secondary" aria-label="关闭 ×" disabled={busy} onClick={onClose}>×</ChildButton></div>
  {runtime.designArtwork ? <FigmaDraftArtwork name="mascot" className={styles.mascot}/> : <AppIllustration illustrationId="ui-mascot" decorative className={styles.mascot}/>}
  <div role="status" aria-live="polite" aria-atomic="true"><HintPanel title="小提示">{children}</HintPanel>{showExample && <HintPanel title="家长示范">{example}</HintPanel>}</div>
  {error && <p role="alert">{error} <ChildButton variant="secondary" disabled={busy} onClick={onRetry}>重试保存</ChildButton></p>}
  <div className={styles.actions}><ChildButton disabled={busy} onClick={onClose}>我再试试</ChildButton>{example && !showExample && <ChildButton variant="secondary" disabled={busy} onClick={()=>{onExample();setShowExample(true);}}>请大人示范</ChildButton>}</div>
 </dialog>;
}
