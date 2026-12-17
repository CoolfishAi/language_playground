'use client';
import { useEffect, useRef, useState } from 'react';
import { ChildButton } from '@/components/ui';
import { createEmojiDeck, type EmojiCard, type PlaySummary } from './logic';
import { playIcon } from './icons';
import { PlayIconGlyph } from './icon-art';
import styles from './play.module.css';

const ROUNDS = [3, 4, 6, 8] as const;
const MATCH_PAUSE_MS = 600;
const MISMATCH_PAUSE_MS = 900;
const MISMATCH_PAUSE_REDUCED_MS = 400;
const INTRO_MESSAGE = '一次翻两张，图案一样就能配对。';

export function MemoryGame({ onDone, motionEnabled = true }: { onDone: (summary: PlaySummary) => void; motionEnabled?: boolean }): React.JSX.Element {
  const [roundIndex, setRoundIndex] = useState(0);
  const [deck, setDeck] = useState<EmojiCard[]>(() => createEmojiDeck(ROUNDS[0]));
  const [open, setOpen] = useState<string[]>([]);
  const [matched, setMatched] = useState<ReadonlySet<string>>(new Set());
  const [moves, setMoves] = useState(0);
  const [misses, setMisses] = useState(0);
  const [message, setMessage] = useState(INTRO_MESSAGE);
  const [startedAt] = useState(() => Date.now());

  // 与 state 同步的“最新值”镜像：连续快速翻牌时也按最新状态判定，
  // 不会把两张牌错配，也不会让上一轮的停留计时把新一轮刚翻开的牌盖回去。
  const openRef = useRef<string[]>([]);
  const matchedRef = useRef<ReadonlySet<string>>(new Set());
  const deckRef = useRef<EmojiCard[]>(deck);
  const roundRef = useRef(0);
  const lockRef = useRef(false); // 配对/配错停留展示期间不接受新的翻牌
  const totalMissesRef = useRef(0); // 整局累计配错次数（结算用）
  const epochRef = useRef(0); // 换关或卸载时自增，让上一轮遗留的计时器失效
  const finishRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const pairs = ROUNDS[roundIndex];
  const cols = pairs === 3 ? 3 : 4;

  const clearTimers = (): void => {
    timersRef.current.forEach(id => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => {
    epochRef.current += 1;
    clearTimers();
  }, []);

  const schedule = (run: () => void, delay: number): void => {
    const epoch = epochRef.current;
    const timer = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter(id => id !== timer);
      if (epochRef.current !== epoch) return;
      run();
    }, delay);
    timersRef.current.push(timer);
  };

  const flip = (card: EmojiCard): void => {
    if (lockRef.current || finishRef.current) return;
    const currentOpen = openRef.current;
    if (currentOpen.length >= 2 || matchedRef.current.has(card.id) || currentOpen.includes(card.id)) return;
    if (currentOpen.length === 0) {
      openRef.current = [card.id];
      setOpen(openRef.current);
      setMessage('再翻一张，看看是不是一样的图案。');
      return;
    }
    const firstId = currentOpen[0];
    const first = deckRef.current.find(item => item.id === firstId);
    if (!first) return;
    lockRef.current = true;
    const opened = [firstId, card.id];
    openRef.current = opened;
    setOpen(opened);
    setMoves(count => count + 1);

    if (first.iconId === card.iconId) {
      const nextMatched = new Set(matchedRef.current).add(firstId).add(card.id);
      matchedRef.current = nextMatched;
      setMatched(nextMatched);
      setMessage('配对成功！');
      schedule(() => {
        openRef.current = [];
        setOpen([]);
        if (nextMatched.size < deckRef.current.length) {
          lockRef.current = false;
          return;
        }
        const currentRound = roundRef.current;
        if (currentRound + 1 < ROUNDS.length) {
          const nextRound = currentRound + 1;
          epochRef.current += 1;
          clearTimers();
          lockRef.current = false;
          roundRef.current = nextRound;
          deckRef.current = createEmojiDeck(ROUNDS[nextRound]);
          matchedRef.current = new Set();
          openRef.current = [];
          setRoundIndex(nextRound);
          setDeck(deckRef.current);
          setMatched(matchedRef.current);
          setOpen([]);
          setMoves(0);
          setMisses(0);
          setMessage(`第 ${currentRound + 1} 关配对完成！下一关有 ${ROUNDS[nextRound]} 对图案。`);
          return;
        }
        finishRef.current = true;
        epochRef.current += 1;
        clearTimers();
        onDone({ elapsedMs: Date.now() - startedAt, misses: totalMissesRef.current, rounds: ROUNDS.length });
      }, MATCH_PAUSE_MS);
      return;
    }

    totalMissesRef.current += 1;
    setMisses(count => count + 1);
    setMessage('这两张不一样，记住它们的位置，再翻一次。');
    schedule(() => {
      openRef.current = [];
      setOpen([]);
      lockRef.current = false;
    }, motionEnabled ? MISMATCH_PAUSE_MS : MISMATCH_PAUSE_REDUCED_MS);
  };

  return <section className={styles.boardCard} aria-label={`记忆翻翻乐，第 ${roundIndex + 1} 关`}>
    <div className={styles.boardHead}>
      <p className={styles.boardTitle}>第 {roundIndex + 1} / {ROUNDS.length} 关 · {pairs} 对</p>
      <p className={styles.boardHint}>已配对 <strong>{matched.size / 2}</strong> / {pairs} 对</p>
    </div>
    <div className={styles.memoryGrid} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }} role="group" aria-label="翻牌格子">
      {deck.map((card, index) => {
        const icon = playIcon(card.iconId);
        const isMatched = matched.has(card.id);
        const isOpen = isMatched || open.includes(card.id);
        const row = Math.floor(index / cols) + 1;
        const col = index % cols + 1;
        const position = `第 ${row} 行第 ${col} 列`;
        return <ChildButton key={card.id} className={styles.memoryCell} variant="secondary" disabled={isMatched} aria-pressed={isOpen} aria-label={isMatched ? `${icon.label}，${position}，已配对` : isOpen ? `${icon.label}，${position}，已翻开` : `未翻开的卡片，${position}`} onClick={() => flip(card)}>
          {isOpen ? <span className={styles.iconPiece} aria-hidden="true"><PlayIconGlyph id={card.iconId} /></span> : <span className={styles.cardBack} aria-hidden="true">?</span>}
          {isMatched && <span className={styles.cellCheck} aria-hidden="true">✓</span>}
        </ChildButton>;
      })}
    </div>
    <p className={styles.status} role="status" aria-live="polite">{message}</p>
    <p className={styles.missNote}>本关翻牌 {moves} 次 · 配错 {misses} 次（不扣分，记住位置就好）</p>
  </section>;
}