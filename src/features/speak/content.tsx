'use client';
import { useState } from 'react';
import { ChildButton, HintPanel } from '@/components/ui';
import type { Exercise } from '@/types/exercise';
type Speak = Extract<Exercise, { moduleId: 'speak' }>;
export function SpeakContent({ question, turn, onTurn, onPlay, onExample, disabled = false }: { question: Speak; turn: number; onTurn: (turn: number) => void; onPlay: (key: string) => void; onExample: () => void; disabled?: boolean }): React.JSX.Element {
 const [example, setExample] = useState(false);
 const [followUpIndex, setFollowUpIndex] = useState(-1);
 const followUp = question.followUpQuestions[followUpIndex];
 return <section><p>{question.parentGuide.instruction}</p>{question.type === 'sentence_expansion' && <p>{question.baseSentence}</p>}{question.type === 'dialogue' && <div><p>{question.dialogueTurns[turn].role === 'child' ? question.dialogueTurns[turn].expectedIntent : question.dialogueTurns[turn].text}</p>{question.dialogueTurns[turn].role !== 'child' && <ChildButton variant="secondary" disabled={disabled} onClick={() => { const current = question.dialogueTurns[turn]; if (current.role !== 'child') onPlay(current.audioKey); }}>播放这一句</ChildButton>}<ChildButton variant="secondary" disabled={disabled || turn >= question.dialogueTurns.length - 1} onClick={() => onTurn(turn + 1)}>下一回合</ChildButton></div>}{followUp && <p>{followUp.text} <ChildButton variant="secondary" disabled={disabled} onClick={() => onPlay(followUp.audioKey)}>播放</ChildButton></p>}{followUpIndex > 0 && <ChildButton variant="secondary" disabled={disabled} onClick={() => setFollowUpIndex(followUpIndex - 1)}>上一个问题</ChildButton>}{followUpIndex < question.followUpQuestions.length - 1 && <ChildButton variant="secondary" disabled={disabled} onClick={() => setFollowUpIndex(followUpIndex + 1)}>下一个问题</ChildButton>}<p>参考表达仅供参考，孩子可以用自己的话回答。</p>{question.parentGuide.exampleAnswers.length > 0 && <ChildButton variant="secondary" disabled={disabled} onClick={() => { if (!example) onExample(); setExample(!example); }}>参考表达</ChildButton>}{example && <HintPanel title="参考表达">{question.parentGuide.exampleAnswers.join('；')}</HintPanel>}</section>;
}
