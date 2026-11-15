'use client';
import { useId, useState } from 'react';
import { ActionGroup, ChildButton, HintPanel } from '@/components/ui';
import type { Exercise } from '@/types/exercise';
import type { AudioState } from '@/lib/audio';
import styles from './content.module.css';
type Speak = Extract<Exercise, { moduleId: 'speak' }>;
export function SpeakContent({ question, turn, onTurn, onPlay, onExample, onStop, playback, disabled = false, textOnly = false, externalTurnAction = false }: { question: Speak; turn: number; onTurn: (turn: number) => void; onPlay: (key: string) => void; onExample: () => void; onStop?: () => void; playback?: Pick<AudioState, 'key' | 'status'>; disabled?: boolean; textOnly?: boolean; externalTurnAction?: boolean }): React.JSX.Element {
 const cueLabel = (key: string, sentence: boolean): string => {
  const state = playback?.key === key ? playback.status : 'idle';
  if (state === 'playing') return sentence ? '暂停这一句' : '暂停';
  if (state === 'paused') return sentence ? '继续播放这一句' : '继续播放';
  return sentence ? '播放这一句' : '播放';
 };
 const [example, setExample] = useState(false);
 const exampleId = useId();
 const [followUpIndex, setFollowUpIndex] = useState(-1);
 const followUp = question.followUpQuestions[followUpIndex];
 return <section className={styles.content}><p>{question.parentGuide.instruction}</p>{question.type === 'sentence_expansion' && <p className={styles.baseSentence}>{question.baseSentence}</p>}{question.type === 'dialogue' && <div><p role="status" aria-atomic="true" className="rounded-2xl bg-[var(--color-primary-light)] p-3">第 {turn + 1} 回合 · {question.dialogueTurns[turn].role === 'child' ? '孩子' : question.dialogueTurns[turn].role === 'parent' ? '大人' : '系统'}：{question.dialogueTurns[turn].role === 'child' ? question.dialogueTurns[turn].expectedIntent : question.dialogueTurns[turn].text}</p><ActionGroup>{!textOnly && question.dialogueTurns[turn].role !== 'child' && <ChildButton variant="secondary" disabled={disabled} onClick={() => { const current = question.dialogueTurns[turn]; if (current.role !== 'child') onPlay(current.audioKey); }}>{cueLabel(question.dialogueTurns[turn].audioKey, true)}</ChildButton>}{!externalTurnAction && <ChildButton variant="secondary" disabled={disabled || turn >= question.dialogueTurns.length - 1} onClick={() => { onStop?.(); onTurn(turn + 1); }}>下一回合</ChildButton>}</ActionGroup></div>}<p><span role="status" aria-atomic="true">{followUp?.text}</span> {followUp && !textOnly && <ChildButton variant="secondary" disabled={disabled} onClick={() => onPlay(followUp.audioKey)}>{cueLabel(followUp.audioKey, false)}</ChildButton>}</p>{followUpIndex > 0 && <ChildButton variant="secondary" disabled={disabled} onClick={() => { onStop?.(); setFollowUpIndex(followUpIndex - 1); }}>上一个问题</ChildButton>}{followUpIndex < question.followUpQuestions.length - 1 && <ChildButton variant="secondary" disabled={disabled} onClick={() => { onStop?.(); setFollowUpIndex(followUpIndex + 1); }}>下一个问题</ChildButton>}<p>参考表达仅供参考，孩子可以用自己的话回答。</p>{question.parentGuide.exampleAnswers.length > 0 && <ChildButton variant="secondary" disabled={disabled} aria-expanded={example} aria-controls={exampleId} onClick={() => { if (!example) onExample(); setExample(!example); }}>参考表达</ChildButton>}<div id={exampleId} hidden={!example}>{example && <HintPanel title="参考表达">{question.parentGuide.exampleAnswers.join('；')}</HintPanel>}</div></section>;
}
