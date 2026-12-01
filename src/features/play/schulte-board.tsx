'use client';
import { ChildButton } from '@/components/ui';
import styles from './play.module.css';

export interface SchulteCellView {
  id: string;
  text: string;
  label: string;
  state: 'idle' | 'found' | 'wrong' | 'dim' | 'hidden';
}

interface SchulteBoardProps {
  cells: SchulteCellView[];
  size: number;
  onTap: (id: string) => void;
  groupLabel: string;
  motionEnabled?: boolean;
}

/** Shared Schulte-style grid for A2/A3. A1 keeps its own rendering. */
export function SchulteBoard({ cells, size, onTap, groupLabel, motionEnabled = true }: SchulteBoardProps): React.JSX.Element {
  return <div
    className={styles.iceBoard}
    data-motion={motionEnabled ? 'on' : 'off'}
    style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
    role="group"
    aria-label={groupLabel}
  >
    {cells.map(cell => (
      <ChildButton
        key={cell.id}
        className={styles.iceCell}
        variant={cell.state === 'found' ? 'secondary' : 'primary'}
        disabled={cell.state === 'found' || cell.state === 'hidden'}
        data-found={cell.state === 'found' || undefined}
        data-wrong={cell.state === 'wrong' || undefined}
        data-dim={cell.state === 'dim' || undefined}
        data-hidden={cell.state === 'hidden' || undefined}
        aria-label={cell.label}
        aria-pressed={cell.state === 'found'}
        onClick={() => { onTap(cell.id); }}
      >
        {cell.state === 'hidden' ? null : cell.text}
        {cell.state === 'found' && <span className={styles.cellCheck} aria-hidden="true">✓</span>}
      </ChildButton>
    ))}
  </div>;
}
