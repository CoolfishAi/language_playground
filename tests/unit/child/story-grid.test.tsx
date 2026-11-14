import { expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StoryCards } from '@/features/story/cards';
import { exerciseSchema } from '@/lib/content/schema';
import questions from '../../../content/question-bank/story.json';

const captured = vi.hoisted(() => ({ strategy: null as unknown }));
vi.mock('@dnd-kit/sortable', async importOriginal => {
 const actual = await importOriginal<typeof import('@dnd-kit/sortable')>();
 return { ...actual, SortableContext: (props: React.ComponentProps<typeof actual.SortableContext>) => {
  captured.strategy = props.strategy;
  return <actual.SortableContext {...props} />;
 } };
});

it('uses a grid-aware sorting strategy for the responsive story layout', async () => {
 const q = exerciseSchema.parse(questions.find(item => item.type === 'picture_order'));
 if (q.type !== 'picture_order') throw new Error('Missing story fixture');
 const { rectSortingStrategy } = await import('@dnd-kit/sortable');
 render(<StoryCards cards={q.cards} order={q.cards.map(card => card.id)} images={Object.fromEntries(q.cards.map(card => [card.imageKey, '/test.svg']))} onChange={vi.fn()} />);
 expect(screen.getAllByRole('listitem')).toHaveLength(q.cards.length);
 expect(captured.strategy).toBe(rectSortingStrategy);
});
