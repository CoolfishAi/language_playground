'use client';
import { useLayoutEffect, useRef } from 'react';
import { AppIllustration } from '@/components/illustrations';
import { FigmaDraftArtwork } from '@/components/illustrations/figma-draft';
import { useAppRuntime } from './runtime';
import { ChildButton } from '@/components/ui';
import styles from './exit-dialog.module.css';

export function ExitDialog({busy, error, onContinue, onSave, exitIntent = true}: {busy:boolean;error:string;onContinue:()=>void;onSave:()=>void;exitIntent?:boolean}):React.JSX.Element {
 const runtime=useAppRuntime();
 const dialog=useRef<HTMLDialogElement>(null);
 useLayoutEffect(() => {
  const element=dialog.current;
  if (!element) return;
  const previous=document.activeElement instanceof HTMLElement ? document.activeElement : null;
  if (typeof element.showModal === 'function') element.showModal(); else element.setAttribute('open','');
  element.querySelector<HTMLButtonElement>('button')?.focus();
  return () => { if (element.open && typeof element.close === 'function') element.close(); if(previous?.isConnected && !previous.matches(':disabled'))previous.focus();else document.querySelector<HTMLElement>('main h1')?.focus(); };
 }, []);
 return <dialog ref={dialog} className={styles.dialog} aria-labelledby="exit-title" onCancel={event=>{event.preventDefault();if(!busy)onContinue();}}>
  <div className={styles.heading} role={error ? 'alert' : undefined}><h2 id="exit-title">{error ? '保存未完成，答案已保留' : '要休息一下吗？'}</h2><ChildButton variant="secondary" aria-label="关闭 ×" disabled={busy} onClick={onContinue}>×</ChildButton></div>
  {runtime.designArtwork ? <FigmaDraftArtwork name="mascot" className={styles.mascot}/> : <AppIllustration illustrationId="ui-mascot" decorative className={styles.mascot}/>}
  <p className={`${styles.notice} ${error ? styles.warning : ''}`}>{error ? exitIntent ? '保存成功后再离开。' : '当前答案保留在本页，请重试保存。' : '保存后，下次可以接着玩。'}</p>
  <div className={styles.actions}>{error ? <><ChildButton loading={busy} onClick={onSave}>重试保存</ChildButton><ChildButton variant="secondary" disabled={busy} onClick={onContinue}>继续留在本题</ChildButton></> : <><ChildButton disabled={busy} onClick={onContinue}>继续玩</ChildButton><ChildButton variant="secondary" loading={busy} onClick={onSave}>保存并退出</ChildButton></>}</div>
 </dialog>;
}
