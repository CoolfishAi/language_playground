import { afterEach, it, expect, vi } from 'vitest';
import { cleanup, render, screen, fireEvent } from '@testing-library/react';
import { SpeakContent } from '@/features/speak/content';
import { exerciseSchema } from '@/lib/content/schema';
import questions from '../../../content/question-bank/speak.json';
afterEach(cleanup);
it('开放表达显示引导，示范不是唯一答案', () => {
 const q = exerciseSchema.parse(questions[0]);
 if (q.moduleId !== 'speak') throw new Error('fixture');
 render(<SpeakContent question={q} turn={0} onTurn={vi.fn()} onPlay={vi.fn()} onExample={vi.fn()} />);
 expect(screen.getByText('参考表达仅供参考，孩子可以用自己的话回答。')).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button', {name:'参考表达'}));
 expect(screen.getByText(q.parentGuide.exampleAnswers[0])).toBeInTheDocument();
});
it('对话展示当前回合和说话角色，切换回合不限制孩子自由回答', () => {
 const q = exerciseSchema.parse(questions.find(item => item.type === 'dialogue'));
 if (q.type !== 'dialogue') throw new Error('fixture');
 const onTurn = vi.fn();
 const {rerender} = render(<SpeakContent question={q} turn={0} onTurn={onTurn} onPlay={vi.fn()} onExample={vi.fn()} />);
 expect(screen.getAllByRole('status')[0]).toHaveTextContent('第 1 回合 · 系统');
 expect(screen.getAllByRole('status')[0]).toHaveTextContent(q.dialogueTurns[0].role === 'child' ? q.dialogueTurns[0].expectedIntent : q.dialogueTurns[0].text);
 fireEvent.click(screen.getByRole('button', {name:'下一回合'}));
 expect(onTurn).toHaveBeenCalledWith(1);
 rerender(<SpeakContent question={q} turn={1} onTurn={onTurn} onPlay={vi.fn()} onExample={vi.fn()} />);
 expect(screen.getAllByRole('status')[0]).toHaveTextContent('第 2 回合 · 孩子');
 expect(screen.getByText('参考表达仅供参考，孩子可以用自己的话回答。')).toBeInTheDocument();
});
