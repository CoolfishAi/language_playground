import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { StoryCards } from '@/features/story/cards';
import { exerciseSchema } from '@/lib/content/schema';
import questions from '../../content/question-bank/story.json';

it('排序替代按钮具备卡片名称，边界按钮不可用，移动一次只改变相邻顺序', () => {
 const q = exerciseSchema.parse(questions.find(item => item.type === 'picture_order'));
 if (q.type !== 'picture_order') throw new Error('缺少排序题夹具');
 const order = q.cards.map(card => card.id);
 const onChange = vi.fn();
 render(<StoryCards cards={q.cards} order={order} images={Object.fromEntries(q.cards.map(card => [card.imageKey, '/fixture.svg']))} onChange={onChange} />);
 expect(screen.getByRole('button', {name:`将${q.cards[0].description}上移`})).toBeDisabled();
 expect(screen.getByRole('button', {name:`将${q.cards.at(-1)!.description}下移`})).toBeDisabled();
 expect(screen.getByRole('img', {name:q.cards[1].description})).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button', {name:`将${q.cards[1].description}上移`}));
 expect(onChange).toHaveBeenCalledOnce();
 expect(onChange).toHaveBeenCalledWith([order[1], order[0], ...order.slice(2)]);
});
