'use client';
import { useEffect, useRef, type ButtonHTMLAttributes, type JSX } from 'react';
import styles from './ui.module.css';

export type AudioButtonState = 'idle' | 'loading' | 'playing' | 'paused' | 'ended' | 'error' | 'missing';
const labels: Record<AudioButtonState, string> = { idle:'播放音频', loading:'音频加载中', playing:'暂停音频', paused:'继续播放音频', ended:'重播音频', error:'重试播放音频', missing:'音频资源缺失' };
type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & { state: AudioButtonState };

export function AudioPlayButton({ state, disabled, onClick, className = '', ...props }: Props): JSX.Element {
 const button = useRef<HTMLButtonElement>(null);
 const restoreFocus = useRef(false);
 useEffect(()=>{
  if (state === 'loading') return;
  const restore = restoreFocus.current; restoreFocus.current = false;
  if (restore && button.current && !button.current.disabled && document.activeElement === document.body) button.current.focus();
 }, [state, disabled]);
 return <button {...props} ref={button} type={props.type ?? 'button'} aria-label={labels[state]} aria-busy={state === 'loading' || undefined} disabled={disabled || state === 'loading' || state === 'missing'} onClick={event=>{
  restoreFocus.current = document.activeElement === event.currentTarget; onClick?.(event);
 }} className={`${styles.audio} ${className}`}><span aria-hidden="true">{state === 'playing' ? 'Ⅱ' : state === 'loading' ? '…' : state === 'missing' || state === 'error' ? '!' : '▶'}</span></button>;
}
