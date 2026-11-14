import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { StoryCards } from '@/features/story/cards';
import { exerciseSchema } from '@/lib/content/schema';
import questions from '../../../content/question-bank/story.json';
afterEach(cleanup);
const q = exerciseSchema.parse(questions.find(item => item.type === 'picture_order'));
if (q.type !== 'picture_order') throw new Error('Missing story fixture');
const cards = q.cards;
const order = cards.map(card=>card.id);
const images = Object.fromEntries(cards.map(card=>[card.imageKey,'/test.svg']));

it('announces a button move only after the controlled order accepts it, and does not repeat on rerender', () => {
 const change = vi.fn();
 const {rerender} = render(<StoryCards cards={cards} order={order} images={images} onChange={change}/>);
 const initial = screen.getAllByRole('status').find(el=>el.getAttribute('aria-atomic')==='true' && el.textContent==='');
 expect(initial).toBeDefined();
 fireEvent.click(screen.getByRole('button',{name:`将${cards[1].description}上移`}));
 expect(screen.queryByText(`已将“${cards[1].description}”移到第 1 张，共 4 张。`)).not.toBeInTheDocument();
 const accepted=[order[1],order[0],...order.slice(2)];
 rerender(<StoryCards cards={cards} order={accepted} images={images} onChange={change}/>);
 const message=screen.getByText(`已将“${cards[1].description}”移到第 1 张，共 4 张。`);
 expect(message).toHaveAttribute('role','status'); expect(message).toBe(initial);
 rerender(<StoryCards cards={cards} order={accepted} images={images} onChange={change}/>);
 expect(screen.getByText(message.textContent!)).toBe(message);
});

it('disables native drag handles when reviewing and suppresses optional sorting transition when motion is off', () => {
 const {container} = render(<StoryCards cards={cards} order={order} images={images} onChange={vi.fn()} disabled motionEnabled={false}/>);
 for (const handle of screen.getAllByRole('button',{name:/拖动/})) expect(handle).toBeDisabled();
 for (const card of container.querySelectorAll('li')) expect(card.style.transition).toBe('none');
});

it.each(['Space','Enter'])('keeps the card lifted while %s auto-repeats', code => {
 const change=vi.fn();
 render(<StoryCards cards={cards} order={order} images={images} onChange={change}/>);
 const handle=screen.getByRole('button',{name:`拖动${cards[0].description}`});
 fireEvent.keyDown(handle,{code});
 expect(handle).toHaveAttribute('aria-pressed','true');
 fireEvent.keyDown(handle,{code,repeat:true});
 expect(handle).toHaveAttribute('aria-pressed','true');
 expect(change).not.toHaveBeenCalled();
 fireEvent.keyUp(handle,{code});
 fireEvent.keyDown(handle,{code});
 expect(handle).not.toHaveAttribute('aria-pressed','true');
});
