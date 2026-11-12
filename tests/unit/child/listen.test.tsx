import { it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ListenChoices } from '@/features/listen/choices';
import { exerciseSchema } from '@/lib/content/schema';
import questions from '../../../content/question-bank/listen.json';
it('按保存的顺序展示图片选择并提交选项', () => {
 const q = exerciseSchema.parse(questions[0]);
 if (q.type !== 'picture_select') throw new Error('fixture');
 const select = vi.fn();
 render(<ListenChoices question={q} order={['option2','option1','option3']} images={Object.fromEntries(q.options.map(o => [o.imageKey, '/test.svg']))} onSelect={select} />);
 const buttons = screen.getAllByRole('button');
 expect(buttons[0]).toHaveAccessibleName('小狗');
 expect(screen.queryByText('小猫')).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole('button', {name:'小猫'}));
 expect(select).toHaveBeenCalledWith('option1');
});
