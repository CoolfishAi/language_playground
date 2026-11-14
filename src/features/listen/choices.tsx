import Image from 'next/image';
import { PictureOptionCard } from '@/components/ui';
import type { Exercise } from '@/types/exercise';
import styles from './choices.module.css';
type Question = Extract<Exercise, { type: 'picture_select' | 'sequence_select' }>;
export function ListenChoices({ question, order, images, onSelect, disabled = false }: { question: Question; order: string[]; images: Record<string, string>; onSelect: (id: string) => void; disabled?: boolean }): React.JSX.Element {
 const comparison = question.type === 'picture_select' && question.skillId === 'attribute_comprehension';
 return <div className={question.type === 'sequence_select' ? styles.sequences : comparison ? styles.comparison : 'grid grid-cols-1 gap-4 sm:grid-cols-3'}>{order.map(id => {
  const option = question.options.find(item => item.id === id);
  if (!option) return null;
  if ('imageKey' in option) return <PictureOptionCard key={id} label={option.label} hideLabel imageSrc={images[option.imageKey]} onClick={() => onSelect(id)} disabled={disabled} />;
  const accessibleName = option.frames.map((frame, index) => `第${index + 1}张：${frame.description}`).join('；');
  return <button key={id} type="button" disabled={disabled} aria-label={accessibleName} onClick={() => onSelect(id)} className={styles.sequence}><span className={styles.frames}>{option.frames.map((frame, index) => <span key={index} className={styles.frame}><Image unoptimized src={images[frame.imageKey]} alt="" width={800} height={600} /></span>)}</span></button>;
 })}</div>;
}
