'use client';
import type { CorsiDirection, CorsiPad } from './corsi-logic';
import styles from './corsi-stage.module.css';

export interface CorsiStageProps {
  pads: readonly CorsiPad[];
  sequence: readonly string[];
  answer: readonly string[];
  direction: CorsiDirection;
  phase: 'show' | 'input' | 'feedback';
  litId: string;
  selected: readonly string[];
  wrongId: string;
  level: number;
  span: number;
  breadth: number;
  passed: number;
  attempts: number;
  streak: number;
  label: string;
  onPadClick: (id: string) => void;
}

/** Shared lily-pond board used by C2 (forward) and C3 (reverse). Presentation is driven by the parent. */
export function CorsiStage({
  pads, sequence, answer, direction, phase, litId, selected, wrongId,
  level, span, breadth, passed, attempts, streak, label, onPadClick,
}: CorsiStageProps): React.JSX.Element {
  const acceptInput = phase === 'input';
  return <div
    className={styles.pond}
    data-phase={phase}
    data-pads={pads.length}
    data-span={span}
    data-level={level}
    data-breadth={breadth}
    data-passed={passed}
    data-attempts={attempts}
    data-streak={streak}
    data-direction={direction}
    data-sequence={sequence.join(',')}
    data-solution={answer.join(',')}
    role="group"
    aria-label={label}
  >
    <div className={styles.pondInner}>
      {pads.map((pad, index) => {
        const isLit = phase === 'show' && pad.id === litId;
        const isSelected = selected.includes(pad.id);
        const isWrong = wrongId === pad.id;
        return <button
          key={pad.id}
          type="button"
          className={styles.pad}
          style={{ left: `${pad.x}%`, top: `${pad.y}%` }}
          data-pad-id={pad.id}
          data-pad-index={index}
          data-lit={isLit || undefined}
          data-selected={isSelected || undefined}
          data-wrong={isWrong || undefined}
          aria-label={`第 ${index + 1} 片荷叶${isLit ? '，亮着' : ''}${isSelected ? '，已选' : ''}`}
          aria-pressed={isSelected}
          disabled={!acceptInput}
          onClick={() => onPadClick(pad.id)}
        ><span className={styles.padFace} /></button>;
      })}
    </div>
  </div>;
}
