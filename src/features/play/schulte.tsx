'use client';
import { useEffect, useRef, useState } from 'react';
import { ChildButton, ExerciseProgress } from '@/components/ui';
import { createSchulteRound, type PlaySummary } from './logic';
import styles from './play.module.css';

const ROUND_SIZES = [3, 4, 5] as const;

export function SchulteGame({ onDone }: { onDone: (summary: PlaySummary) => void }): React.JSX.Element {
  const [roundIndex, setRoundIndex] = useState(0);
  const [round, setRound] = useState(() => createSchulteRound(ROUND_SIZES[0]));
  const [next, setNext] = useState(1);
  const [misses, setMisses] = useState(0);
  const [message, setMessage] = useState('先找数字 1，再一个一个往下找。');
  const [startedAt] = useState(() => Date.now());
  const [finished, setFinished] = useState(false);
  const reported = useRef(false);

  useEffect(() => {
    if (!finished || reported.current) return;
    reported.current = true;
    onDone({ elapsedMs: Date.now() - startedAt, misses, rounds: ROUND_SIZES.length });
  }, [finished, misses, onDone, startedAt]);

  const total = round.values.length;
  const tap = (value: number): void => {
    if (value !== next) {
      setMisses(count => count + 1);
      setMessage(`再找找，下一个是 ${next}。`);
      return;
    }
    if (value === total) {
      if (roundIndex + 1 < ROUND_SIZES.length) {
        const nextSize = ROUND_SIZES[roundIndex + 1];
        setRoundIndex(roundIndex + 1);
        setRound(createSchulteRound(nextSize));
        setNext(1);
        setMessage(`第 ${roundIndex + 1} 关完成！下一关是 ${nextSize}×${nextSize}，还是从 1 开始。`);
        return;
      }
      setFinished(true);
      return;
    }
    setNext(value + 1);
    setMessage(`找到 ${value} 了！下一个是 ${value + 1}。`);
  };

  return <section className={styles.boardCard} data-compact={round.size >= 5 || undefined} aria-label={`数字小侦探，第 ${roundIndex + 1} 关`}>
    <div className={styles.boardHead}>
      <p className={styles.boardTitle}>第 {roundIndex + 1} 关 · {round.size}×{round.size}</p>
      <p className={styles.boardHint}>下一个找：<strong>{next}</strong></p>
    </div>
    <ExerciseProgress current={next - 1} total={total} label="本关进度" />
    <div className={styles.schulteGrid} data-size={round.size} style={{ gridTemplateColumns: `repeat(${round.size}, minmax(0, 1fr))` }} role="group" aria-label="数字格子">
      {round.values.map(value => {
        const found = value < next;
        return <ChildButton key={value} className={styles.numberCell} variant={found ? 'secondary' : 'primary'} disabled={found} aria-label={found ? `数字 ${value}，已找到` : `数字 ${value}`} aria-pressed={found} onClick={() => tap(value)}>{value}{found && <span className={styles.cellCheck} aria-hidden="true">✓</span>}</ChildButton>;
      })}
    </div>
    <p className={styles.status} role="status" aria-live="polite">{message}</p>
    <p className={styles.missNote}>点错的次数：{misses} 次（不扣分，慢慢找就好）</p>
  </section>;
}
