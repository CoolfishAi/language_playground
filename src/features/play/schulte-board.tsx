'use client';
import { ChildButton } from '@/components/ui';
import styles from './play.module.css';

export interface SchulteCellView {
  id: string;
  text: string;
  label: string;
  state: 'idle' | 'found' | 'wrong' | 'dim' | 'hidden' | 'fading' | 'faded' | 'gray';
}

interface SchulteBoardProps {
  cells: SchulteCellView[];
  size: number;
  onTap: (id: string) => void;
  groupLabel: string;
  motionEnabled?: boolean;
  /** A3 lets children tap an already-found cell again and counts it as a repeat error. */
  allowRepeatTap?: boolean;
  /** Fade duration for A3's afterimage cells, applied via inline animationDuration. */
  fadeMs?: number;
}

/** Shared Schulte-style grid for A2/A3. A1 keeps its own rendering. */
export function SchulteBoard({
  cells, size, onTap, groupLabel, motionEnabled = true, allowRepeatTap = false, fadeMs = 800,
}: SchulteBoardProps): React.JSX.Element {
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
        disabled={allowRepeatTap ? false : (cell.state === 'found' || cell.state === 'hidden')}
        data-found={cell.state === 'found' || undefined}
        data-wrong={cell.state === 'wrong' || undefined}
        data-dim={cell.state === 'dim' || undefined}
        data-hidden={cell.state === 'hidden' || undefined}
        data-fading={cell.state === 'fading' || undefined}
        data-faded={cell.state === 'faded' || undefined}
        data-gray={cell.state === 'gray' || undefined}
        style={cell.state === 'fading' ? { animationDuration: `${fadeMs}ms` } : undefined}
        aria-label={cell.label}
        aria-pressed={cell.state === 'found' || cell.state === 'gray' || cell.state === 'faded'}
        onClick={() => { onTap(cell.id); }}
      >
        {cell.state === 'hidden' || cell.state === 'faded' ? null : cell.text}
        {(cell.state === 'found' || cell.state === 'gray') && <span className={styles.cellCheck} aria-hidden="true">✓</span>}
      </ChildButton>
    ))}
  </div>;
}
