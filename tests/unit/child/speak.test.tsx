import { it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SpeakContent } from '@/features/speak/content';
import { exerciseSchema } from '@/lib/content/schema';
import questions from '../../../content/question-bank/speak.json';
it('开放表达显示引导，示范不是唯一答案', () => {
 const q = exerciseSchema.parse(questions[0]);
 if (q.moduleId !== 'speak') throw new Error('fixture');
 render(<SpeakContent question={q} turn={0} onTurn={vi.fn()} onPlay={vi.fn()} onExample={vi.fn()} />);
 expect(screen.getByText('参考表达仅供参考，孩子可以用自己的话回答。')).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button', {name:'参考表达'}));
 expect(screen.getByText(q.parentGuide.exampleAnswers[0])).toBeInTheDocument();
});
