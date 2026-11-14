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

it('顺序选择以完整分镜组作为操作目标', () => {
 const q = questions.map(item => exerciseSchema.parse(item)).find(item => item.type === 'sequence_select');
 if (!q || q.type !== 'sequence_select') throw new Error('fixture');
 const select = vi.fn();
 const images = Object.fromEntries(q.options.flatMap(option => option.frames.map(frame => [frame.imageKey, '/test.svg'])));
 const { container } = render(<ListenChoices question={q} order={q.options.map(option => option.id)} images={images} onSelect={select} />);
 const buttons = Array.from(container.querySelectorAll('button'));
 expect(buttons).toHaveLength(q.options.length);
 expect(buttons[0]).toHaveAccessibleName(q.options[0].frames.map((frame, index) => `第${index + 1}张：${frame.description}`).join('；'));
 expect(buttons[0].querySelectorAll('img')).toHaveLength(q.options[0].frames.length);
 fireEvent.click(buttons[0]);
 expect(select).toHaveBeenCalledWith(q.options[0].id);
});
