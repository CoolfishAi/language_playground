'use client';
import { useEffect, useRef, useState } from 'react';
import { ChildButton } from '@/components/ui';
import { createEmojiDeck, type EmojiCard, type PlaySummary } from './logic';
import { emojiIcon } from './icons';
import styles from './play.module.css';

const ROUNDS = [3, 4, 6, 8] as const;

export function MemoryGame({ onDone, motionEnabled = true }: { onDone: (summary: PlaySummary) => void; motionEnabled?: boolean }): React.JSX.Element {
  const [roundIndex, setRoundIndex] = useState(0);
  const [deck, setDeck] = useState(() => createEmojiDeck(ROUNDS[0]));
  const [open, setOpen] = useState<string[]>([]);
  const [matched, setMatched] = useState<ReadonlySet<string>>(new Set());
  const [moves, setMoves] = useState(0);
  const [misses, setMisses] = useState(0);
  const [message, setMessage] = useState('一次翻两张，图案一样就能配对。');
  const [startedAt] = useState(() => Date.now());
  const timers = useRef<number[]>([]);
  const pairs = ROUNDS[roundIndex];
  const cols = pairs === 3 ? 3 : 4;

  useEffect(() => () => { timers.current.forEach(id => window.clearTimeout(id)); }, []);

  const flip = (card: EmojiCard): void => {
    if (open.length === 2 || matched.has(card.id) || open.includes(card.id)) return;
    if (open.length === 0) {
      setOpen([card.id]);
      setMessage('再翻一张，看看是不是一样的图案。');
      return;
    }
    const firstId = open[0];
    const first = deck.find(item => item.id === firstId);
    if (!first) return;
    setMoves(count => count + 1);
    if (first.iconId === card.iconId) {
      const nextMatched = new Set(matched).add(firstId).add(card.id);
      setMatched(nextMatched);
      setOpen([firstId, card.id]);
      setMessage('配对成功！');
      const timer = window.setTimeout(() => {
        setOpen([]);
        if (nextMatched.size === deck.length) {
          if (roundIndex + 1 < ROUNDS.length) {
            setRoundIndex(roundIndex + 1);
            setDeck(createEmojiDeck(ROUNDS[roundIndex + 1]));
            setMatched(new Set<string>());
            setMoves(0);
            setMessage(`第 ${roundIndex + 1} 关配对完成！下一关有 ${ROUNDS[roundIndex + 1]} 对图案。`);
            return;
          }
          onDone({ elapsedMs: Date.now() - startedAt, misses, rounds: ROUNDS.length });
        }
      }, 600);
      timers.current.push(timer);
      return;
    }
    setMisses(count => count + 1);
    setOpen([firstId, card.id]);
    setMessage('这两张不一样，记住它们的位置，再翻一次。');
    const timer = window.setTimeout(() => setOpen([]), motionEnabled ? 900 : 400);
    timers.current.push(timer);
  };

  return <section className={styles.boardCard} aria-label={`记忆翻翻乐，第 ${roundIndex + 1} 关`}>
    <div className={styles.boardHead}>
      <p className={styles.boardTitle}>第 {roundIndex + 1} / {ROUNDS.length} 关 · {pairs} 对</p>
      <p className={styles.boardHint}>已配对 <strong>{matched.size / 2}</strong> / {pairs} 对</p>
    </div>
    <div className={styles.memoryGrid} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }} role="group" aria-label="翻牌格子">
      {deck.map((card, index) => {
        const icon = emojiIcon(card.iconId);
        const isMatched = matched.has(card.id);
        const isOpen = isMatched || open.includes(card.id);
        const row = Math.floor(index / cols) + 1;
        const col = index % cols + 1;
        const position = `第 ${row} 行第 ${col} 列`;
        return <ChildButton key={card.id} className={styles.memoryCell} variant="secondary" disabled={isMatched} aria-pressed={isOpen} aria-label={isMatched ? `${icon.label}，${position}，已配对` : isOpen ? `${icon.label}，${position}，已翻开` : `未翻开的卡片，${position}`} onClick={() => flip(card)}>
          {isOpen ? <span className={styles.emojiPiece} aria-hidden="true">{icon.emoji}</span> : <span className={styles.cardBack} aria-hidden="true">?</span>}
          {isMatched && <span className={styles.cellCheck} aria-hidden="true">✓</span>}
        </ChildButton>;
      })}
    </div>
    <p className={styles.status} role="status" aria-live="polite">{message}</p>
    <p className={styles.missNote}>本关翻牌 {moves} 次 · 配错 {misses} 次（不扣分，记住位置就好）</p>
  </section>;
}
