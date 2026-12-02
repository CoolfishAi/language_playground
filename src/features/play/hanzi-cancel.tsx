'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import {
  accuracyHanzi, adaptHanziLevel, createHanziBoard, GRADE_LABELS, HANZI_PAIRS,
  HANZI_CANCEL_CONFIG, initHanziTelemetry, parseHanziCancelConfig, pushHanziTelemetry,
  readHanziRecord, saveHanziRecord, scoreHanzi, tallyHanzi,
  type HanziCancelConfig, type HanziCell, type HanziTelemetryEvent,
} from './hanzi-cancel-logic';
import styles from './hanzi-cancel.module.css';

type Phase = 'intro' | 'playing' | 'result';

export function HanziCancelGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<HanziCancelConfig>(HANZI_CANCEL_CONFIG);
  const [levelIndex, setLevelIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [board, setBoard] = useState<HanziCell[]>([]);
  const [marked, setMarked] = useState<string[]>([]);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [message, setMessage] = useState('');
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const startRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const finishedRef = useRef(false);
  const draggingRef = useRef(false);
  const dragModeRef = useRef<'add' | 'remove'>('add');
  const finishRef = useRef<(type: 'end' | 'exit') => void>(() => {});

  const level = config.levels[levelIndex] ?? config.levels[0] ?? { rows: 6, cols: 8 };
  const pair = HANZI_PAIRS[config.grade][0];
  const currentElapsed = (): number => startRef.current === null ? 0 : Math.max(0, Date.now() - startRef.current);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initHanziTelemetry();
      const parsed = parseHanziCancelConfig(window.location.search);
      const baseIndex = 0;
      const recent = readHanziRecord().recentAccuracy;
      const adjusted = adaptHanziLevel(recent, baseIndex, parsed.levels.length);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      const levelSize = parsed.levels[adjusted] ?? parsed.levels[0];
      if (adjusted !== baseIndex) {
        const type: HanziTelemetryEvent['type'] = adjusted > baseIndex ? 'level_up' : 'level_down';
        pushHanziTelemetry({
          type, timestamp: new Date().toISOString(),
          accuracy: recent[recent.length - 1] ?? 0, elapsedMs: 0, misses: 0,
          rows: levelSize.rows, cols: levelSize.cols, omissions: 0, falseAlarms: 0,
        });
        setMessage(adjusted > baseIndex
          ? '上一局找得很准，这次格子更大啦！'
          : '这次换小一点的格子，慢慢找。');
      } else {
        setMessage(`在汉字里找出所有的「${pair.target}」，小心和它长得很像的字。`);
      }
    });
    void runtime.getRepository().readSettings().then(settings => { if (active) setMotionEnabled(settings.motionEnabled); }).catch(() => {});
    return () => { active = false; };
  }, [runtime, pair.target]);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
  }, []);
  useEffect(() => {
    const stop = (): void => { draggingRef.current = false; };
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    return () => { window.removeEventListener('pointerup', stop); window.removeEventListener('pointercancel', stop); };
  }, []);

  const finish = useCallback((type: 'end' | 'exit'): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (timerRef.current !== null) { window.clearInterval(timerRef.current); timerRef.current = null; }
    const elapsed = Math.round(currentElapsed());
    const tally = tallyHanzi(board, marked);
    const accuracy = accuracyHanzi(tally);
    const event: HanziTelemetryEvent = {
      type, timestamp: new Date().toISOString(), accuracy, elapsedMs: elapsed,
      misses: scoreHanzi(tally), rows: level.rows, cols: level.cols,
      omissions: tally.omissions, falseAlarms: tally.falseAlarms,
    };
    pushHanziTelemetry(event);
    saveHanziRecord(event);
    setElapsedMs(elapsed);
    if (type === 'end') setPhase('result');
  }, [board, marked, level.rows, level.cols]);

  useEffect(() => { finishRef.current = finish; }, [finish]);

  const start = (): void => {
    finishedRef.current = false;
    setSubmitted(false);
    const nextLevel = config.levels[levelIndex] ?? config.levels[0];
    const nextPair = HANZI_PAIRS[config.grade][0];
    setBoard(createHanziBoard(nextLevel.rows, nextLevel.cols, nextPair, config.targetRatio));
    setMarked([]); setElapsedMs(0);
    setPhase('playing');
    setMessage(`找出所有「${nextPair.target}」。漏划不提示，找完点「交卷」看结果。`);
    startRef.current = Date.now();
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      if (startRef.current === null) return;
      const elapsed = currentElapsed();
      setElapsedMs(elapsed);
      if (config.timeLimitSec > 0 && elapsed >= config.timeLimitSec * 1000) finishRef.current('end');
    }, 200);
    pushHanziTelemetry({
      type: 'start', timestamp: new Date().toISOString(), accuracy: 1,
      elapsedMs: 0, misses: 0, rows: nextLevel.rows, cols: nextLevel.cols, omissions: 0, falseAlarms: 0,
    });
  };

  const applyDrag = (id: string): void => {
    if (phase !== 'playing' || submitted || !draggingRef.current) return;
    setMarked(previous => {
      const has = previous.includes(id);
      if (dragModeRef.current === 'add' && !has) return [...previous, id];
      if (dragModeRef.current === 'remove' && has) return previous.filter(value => value !== id);
      return previous;
    });
  };

  const beginDrag = (id: string): void => {
    if (phase !== 'playing' || submitted) return;
    draggingRef.current = true;
    dragModeRef.current = marked.includes(id) ? 'remove' : 'add';
    applyDrag(id);
  };

  const tally = tallyHanzi(board, marked);
  const score = scoreHanzi(tally).toFixed(0);

  const renderGrid = (reveal: boolean): React.JSX.Element => <div
    className={styles.grid}
    data-motion={motionEnabled ? 'on' : 'off'}
    style={{ gridTemplateColumns: `repeat(${level.cols}, minmax(0, 1fr))` }}
    role="group"
    aria-label={`${level.rows} 行 ${level.cols} 列汉字方阵`}
  >
    {board.map(cell => {
      const isMarked = marked.includes(cell.id);
      return <button
        key={cell.id}
        type="button"
        className={styles.cell}
        data-marked={isMarked || undefined}
        data-missed={reveal && cell.isTarget && !isMarked || undefined}
        data-false={reveal && !cell.isTarget && isMarked || undefined}
        data-correct={reveal && cell.isTarget && isMarked || undefined}
        disabled={reveal}
        aria-label={`${cell.char}${isMarked ? '，已划' : ''}${reveal && cell.isTarget && !isMarked ? '，漏划' : ''}${reveal && !cell.isTarget && isMarked ? '，误划' : ''}`}
        aria-pressed={isMarked}
        onPointerDown={event => { if (!reveal) { event.preventDefault(); beginDrag(cell.id); } }}
        onPointerEnter={() => { if (!reveal) applyDrag(cell.id); }}
        onClick={event => { if (!reveal && event.detail === 0) beginDrag(cell.id); }}
      >{cell.char}</button>;
    })}
  </div>;

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.intro}>
      <p className={styles.eyebrow}>专注力选题 A5 · 汉字划消</p>
      <h1>形近字划消</h1>
      <p className={styles.lead}>在一大片汉字里，把所有「{pair.target}」找出来。小心「{pair.distractors.join('、')}」这些长得很像的字。</p>
      <div className={styles.introGrid} aria-hidden="true">
        {[pair.target, ...pair.distractors, pair.target, pair.distractors[0], pair.target].map((c, i) => <span key={i} data-target={c === pair.target}>{c}</span>)}
      </div>
      <p className={styles.note}>{GRADE_LABELS[config.grade]}字表 · 默认 {level.rows}×{level.cols} 格、限时 {config.timeLimitSec || '∞'} 秒。可以点选，也可以按住手指划过多个格子；漏划不提示，交卷后一起看结果。</p>
      {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
      <ChildButton variant="primary" onClick={start}>开始找字</ChildButton>
    </section>}

    {phase === 'playing' && <section className={styles.boardCard} aria-label="形近字划消游戏">
      <div className={styles.boardHead}>
        <p className={styles.boardTitle}>形近字划消 · {level.rows}×{level.cols}</p>
        <p className={styles.meta}>用时 <strong>{(elapsedMs / 1000).toFixed(1)} 秒</strong> · 已划 <strong>{marked.length}</strong> 格</p>
      </div>
      <p className={styles.hint}>找出所有的 <strong>「{pair.target}」</strong>（漏划不提示，交卷后统一显示）</p>
      {renderGrid(submitted)}
      <p className={styles.status} role="status" aria-live="polite">{message}</p>
      <div className={styles.actions}>
        {!submitted && <ChildButton variant="primary" onClick={() => { setSubmitted(true); finish('end'); }}>交卷看结果</ChildButton>}
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => { finish('exit'); }}>中途退出</ActionLink>
      </div>
    </section>}

    {phase === 'result' && <section className={styles.result} aria-label="形近字划消完成结果">
      <p className={styles.eyebrow}>芽芽为你鼓掌</p>
      <h1>交卷啦！</h1>
      <p className={styles.lead}>你在 {level.rows}×{level.cols} 的汉字里找「{pair.target}」，看看漏划和误划各有多少。</p>
      <dl className={styles.stats}>
        <div><dt>用时</dt><dd>{(elapsedMs / 1000).toFixed(1)} 秒</dd></div>
        <div><dt>漏划</dt><dd>{tally.omissions} 处</dd></div>
        <div><dt>误划</dt><dd>{tally.falseAlarms} 处</dd></div>
        <div><dt>成绩</dt><dd>{score}</dd></div>
      </dl>
      <p className={styles.revealNote}>红色虚线是被漏掉的目标字，黄色是对错划的形近字；绿色的是你找对的。</p>
      {renderGrid(true)}
      <p className={styles.note}>成绩是漏划加误划，数字越小越好。字表按年级预校验，均为常见字。</p>
      <div className={styles.actions}>
        <ChildButton variant="primary" onClick={start}>再玩一次</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
