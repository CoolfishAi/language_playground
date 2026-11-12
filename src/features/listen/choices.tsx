import Image from 'next/image';
import { PictureOptionCard } from '@/components/ui';
import type { Exercise } from '@/types/exercise';
type Question = Extract<Exercise, { type: 'picture_select' | 'sequence_select' }>;
export function ListenChoices({ question, order, images, onSelect, disabled = false }: { question: Question; order: string[]; images: Record<string, string>; onSelect: (id: string) => void; disabled?: boolean }): React.JSX.Element {
 return <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">{order.map(id => {
  const option = question.options.find(item => item.id === id);
  if (!option) return null;
  if ('imageKey' in option) return <PictureOptionCard key={id} label={option.label} imageSrc={images[option.imageKey]} onClick={() => onSelect(id)} disabled={disabled} />;
  return <button key={id} type="button" disabled={disabled} onClick={() => onSelect(id)} className="rounded-3xl bg-white p-4 text-left shadow-sm focus-visible:outline-3"><span>{option.label}</span><span className="flex flex-wrap gap-2">{option.frames.map((frame, index) => <span key={index}><Image unoptimized src={images[frame.imageKey]} alt={frame.description} width={120} height={120} /></span>)}</span></button>;
 })}</div>;
}
