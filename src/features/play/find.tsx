'use client';
import { useEffect, useRef, useState } from 'react';
import { ChildButton } from '@/components/ui';
import { createFindBoard, shapeLabels, type PlayShape, type PlaySummary } from './logic';
import { ShapeGlyph } from './shapes';
import styles from './play.module.css';

interface FindRound {
  target: PlayShape;
  targetCount: number;
  rows: number;
  cols: number;
}

const ROUNDS: readonly FindRound[] = [
  { target: 'circle', targetCount: 3, rows: 4, cols: 4 },
  { target: 'star', targetCount: 4, rows: 4, cols: 4 },
  { target: 'triangle', targetCount: 4, rows: 4, cols: 4 },
  { target: 'heart', targetCount: 5, rows: 4, cols: 4 },
  { target: 'diamond', targetCount: 5, rows: 4, cols: 4 },
  { target: 'square', targetCount: 6, rows: 4, cols: 4 },
];

export function FindGame({ onDone }: { onDone: (summary: PlaySummary) => void }): React.JSX.Element {
  const [roundIndex, setRoundIndex] = useState(0);
  const [board, setBoard] = useState(() => createFindBoard(ROUNDS[0]));
  const [found, setFound] = useState<ReadonlySet<string>>(() => new Set());
  const [misses, setMisses] = useState(0);
  const [message, setMessage] = useState('看清楚要找的图形，再开始找。');
  const [startedAt] = useState(() => Date.now());
  const [finished, setFinished] = useState(false);
  const reported = useRef(false);
  const round = ROUNDS[roundIndex];
  const targetLabel = shapeLabels[round.target];
  const remaining = round.targetCount - found.size;

  useEffect(() => {
    if (!finished || reported.current) return;
    reported.current = true;
    onDone({ elapsedMs: Date.now() - startedAt, misses, rounds: ROUNDS.length });
  }, [finished, misses, onDone, startedAt]);

  const tap = (id: string, shape: PlayShape): void => {
    if (found.has(id)) return;
    if (shape !== round.target) {
      setMisses(count => count + 1);
      setMessage(`这张是${shapeLabels[shape]}，不是${targetLabel}，再看看。`);
      return;
    }
    const nextFound = new Set(found).add(id);
    setFound(nextFound);
    if (nextFound.size === round.targetCount) {
      if (roundIndex + 1 < ROUNDS.length) {
        setRoundIndex(roundIndex + 1);
        setBoard(createFindBoard(ROUNDS[roundIndex + 1]));
        setFound(new Set<string>());
        setMessage(`第 ${roundIndex + 1} 关找齐了！现在找${shapeLabels[ROUNDS[roundIndex + 1].target]}。`);
        return;
      }
      setFinished(true);
      return;
    }
    setMessage(`找到第 ${nextFound.size} 个${targetLabel}，还差 ${round.targetCount - nextFound.size} 个。`);
  };

  return <section className={styles.boardCard} aria-label={`火眼金睛，第 ${roundIndex + 1} 关`}>
    <div className={styles.boardHead}>
      <div className={styles.targetCue}>
        <ShapeGlyph shape={round.target} size={44} />
        <p className={styles.boardHint}>找出所有的<strong>{targetLabel}</strong>（{round.targetCount} 个），还差 {remaining} 个</p>
      </div>
      <p className={styles.boardTitle}>第 {roundIndex + 1} / {ROUNDS.length} 关</p>
    </div>
    <div className={styles.findGrid} style={{ gridTemplateColumns: `repeat(${round.cols}, minmax(0, 1fr))` }} role="group" aria-label="图形格子">
      {board.map(cell => {
        const isFound = found.has(cell.id);
        return <ChildButton key={cell.id} className={styles.shapeCell} variant="secondary" disabled={isFound} aria-pressed={isFound} aria-label={isFound ? `${shapeLabels[cell.shape]}，已找到` : shapeLabels[cell.shape]} onClick={() => tap(cell.id, cell.shape)}>
          <ShapeGlyph shape={cell.shape} size={52} />
          {isFound && <span className={styles.cellCheck} aria-hidden="true">✓</span>}
        </ChildButton>;
      })}
    </div>
    <p className={styles.status} role="status" aria-live="polite">{message}</p>
    <p className={styles.missNote}>点错的次数：{misses} 次（不扣分，慢慢看就好）</p>
  </section>;
}
