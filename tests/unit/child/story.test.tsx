import { it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { StoryCards } from '@/features/story/cards';
import { exerciseSchema } from '@/lib/content/schema';
import questions from '../../../content/question-bank/story.json';
it('可用按钮调整故事图片顺序', () => {
 const q = exerciseSchema.parse(questions.find(item => item.type === 'picture_order'));
 if (q.type !== 'picture_order') throw new Error('fixture');
 const move = vi.fn(); const order = q.cards.map(card => card.id);
 render(<StoryCards cards={q.cards} order={order} images={Object.fromEntries(q.cards.map(card => [card.imageKey,'/test.svg']))} onChange={move} />);
 fireEvent.click(screen.getByRole('button', {name:`将${q.cards[1].description}上移`}));
 expect(move).toHaveBeenCalledWith([order[1],order[0],...order.slice(2)]);
});
