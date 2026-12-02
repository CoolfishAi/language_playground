'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import {
  accuracyStroke, adaptStrokeLevel, createStrokeBoard, initStrokeTelemetry,
  parseStrokeCancelConfig, pushStrokeTelemetry, readStrokeRecord,
  saveStrokeRecord, scoreStroke, STROKE_CANCEL_CONFIG, tallyStroke,
  type StrokeCancelConfig, type StrokeCell, type StrokeTelemetryEvent,
} from './stroke-cancel-logic';
import styles from './stroke-cancel.module.css';

type Phase = 'intro' | 'playing' | 'result';

export function StrokeCancelGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<StrokeCancelConfig>(STROKE_CANCEL_CONFIG);
  const [levelIndex, setLevelIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [board, setBoard] = useState<StrokeCell[]>([]);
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

  const size = config.sizes[levelIndex] ?? 8;
  const currentElapsed = (): number => startRef.current === null ? 0 : Math.max(0, Date.now() - startRef.current);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initStrokeTelemetry();
      const parsed = parseStrokeCancelConfig(window.location.search);
      const baseIndex = Math.max(0, parsed.sizes.indexOf(parsed.startSize));
      const recent = readStrokeRecord().recentAccuracy;
      const adjusted = adaptStrokeLevel(recent, baseIndex, parsed.sizes);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      if (adjusted !== baseIndex) {
        const type: StrokeTelemetryEvent['type'] = adjusted > baseIndex ? 'level_up' : 'level_down';
        pushStrokeTelemetry({
          type, timestamp: new Date().toISOString(),
          accuracy: recent[recent.length - 1] ?? 0, elapsedMs: 0, misses: 0,
          size: parsed.sizes[adjusted], omissions: 0, falseAlarms: 0,
        });
        setMessage(adjusted > baseIndex
          ? '上一局找得很准，这次格子更大啦！'
          : '这次换小一点的格子，慢慢找。');
      } else {
        setMessage(`在数字方阵里找出所有的 ${parsed.target}，可以点选，也可以按住手指划过多个格子。`);
      }
    });
    void runtime.getRepository().readSettings().then(settings => { if (active) setMotionEnabled(settings.motionEnabled); }).catch(() => {});
    return () => { active = false; };
  }, [runtime]);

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
    const tally = tallyStroke(board, marked);
    const accuracy = accuracyStroke(tally);
    const event: StrokeTelemetryEvent = {
      type, timestamp: new Date().toISOString(), accuracy, elapsedMs: elapsed,
      misses: scoreStroke(tally), size, omissions: tally.omissions, falseAlarms: tally.falseAlarms,
    };
    pushStrokeTelemetry(event);
    saveStrokeRecord(event);
    setElapsedMs(elapsed);
    if (type === 'end') setPhase('result');
  }, [board, marked, size]);

  useEffect(() => { finishRef.current = finish; }, [finish]);

  const start = (): void => {
    finishedRef.current = false;
    setSubmitted(false);
    const nextSize = config.sizes[levelIndex] ?? 8;
    setBoard(createStrokeBoard(nextSize, config.target, config.distractors, config.targetRatio));
    setMarked([]); setElapsedMs(0);
    setPhase('playing');
    setMessage(`找出所有 ${config.target}。漏划不提示，找完点「交卷」看结果。`);
    startRef.current = Date.now();
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      if (startRef.current === null) return;
      const elapsed = currentElapsed();
      setElapsedMs(elapsed);
      if (config.timeLimitSec > 0 && elapsed >= config.timeLimitSec * 1000) finishRef.current('end');
    }, 200);
    pushStrokeTelemetry({
      type: 'start', timestamp: new Date().toISOString(), accuracy: 1,
      elapsedMs: 0, misses: 0, size: nextSize, omissions: 0, falseAlarms: 0,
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

  const tally = tallyStroke(board, marked);
  const score = scoreStroke(tally).toFixed(0);

  /** Reuse the same grid for play and for the post-submit reveal on the result page. */
  const renderGrid = (reveal: boolean): React.JSX.Element => <div
    className={styles.grid}
    data-motion={motionEnabled ? 'on' : 'off'}
    style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
    role="group"
    aria-label={`${size} 乘 ${size} 数字方阵`}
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
        aria-label={`数字 ${cell.value}${isMarked ? '，已划' : ''}${reveal && cell.isTarget && !isMarked ? '，漏划' : ''}${reveal && !cell.isTarget && isMarked ? '，误划' : ''}`}
        aria-pressed={isMarked}
        onPointerDown={event => { if (!reveal) { event.preventDefault(); beginDrag(cell.id); } }}
        onPointerEnter={() => { if (!reveal) applyDrag(cell.id); }}
        onClick={event => { if (!reveal && event.detail === 0) beginDrag(cell.id); }}
      >{cell.value}</button>;
    })}
  </div>;

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.intro}>
      <p className={styles.eyebrow}>专注力选题 A4 · 划消测验</p>
      <h1>数字划消 · 找 8</h1>
      <p className={styles.lead}>在一大堆数字里，把所有 {config.target} 找出来。小心 6、9、0、3 这些长得很像的数字。</p>
      <div className={styles.introGrid} aria-hidden="true">
        {[8, 6, 9, 8, 3, 8, 0, 6, 8].map((value, index) => <span key={index} data-target={value === config.target}>{value}</span>)}
      </div>
      <p className={styles.note}>默认 {size}×{size} 格、限时 {config.timeLimitSec || '∞'} 秒。可以点选，也可以按住手指划过多个格子；漏划不提示，交卷后一起看结果。</p>
      {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
      <ChildButton variant="primary" onClick={start}>开始找数字</ChildButton>
    </section>}

    {phase === 'playing' && <section className={styles.boardCard} aria-label="数字划消游戏">
      <div className={styles.boardHead}>
        <p className={styles.boardTitle}>数字划消 · {size}×{size}</p>
        <p className={styles.meta}>用时 <strong>{(elapsedMs / 1000).toFixed(1)} 秒</strong> · 已划 <strong>{marked.length}</strong> 格</p>
      </div>
      <p className={styles.hint}>找出所有的 <strong>{config.target}</strong>（漏划不提示，交卷后统一显示）</p>
      {renderGrid(submitted)}
      <p className={styles.status} role="status" aria-live="polite">{message}</p>
      <div className={styles.actions}>
        {!submitted && <ChildButton variant="primary" onClick={() => { setSubmitted(true); finish('end'); }}>交卷看结果</ChildButton>}
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => { finish('exit'); }}>中途退出</ActionLink>
      </div>
    </section>}

    {phase === 'result' && <section className={styles.result} aria-label="数字划消完成结果">
      <p className={styles.eyebrow}>芽芽为你鼓掌</p>
      <h1>交卷啦！</h1>
      <p className={styles.lead}>你在 {size}×{size} 的数字方阵里找 {config.target}，看看漏划和误划各有多少。</p>
      <dl className={styles.stats}>
        <div><dt>用时</dt><dd>{(elapsedMs / 1000).toFixed(1)} 秒</dd></div>
        <div><dt>漏划</dt><dd>{tally.omissions} 处</dd></div>
        <div><dt>误划</dt><dd>{tally.falseAlarms} 处</dd></div>
        <div><dt>成绩</dt><dd>{score}</dd></div>
      </dl>
      <p className={styles.revealNote}>红色虚线是被漏掉的目标，黄色是对错划的干扰数字；绿色的是你找对的。</p>
      {renderGrid(true)}
      <p className={styles.note}>成绩是漏划加误划，数字越小越好。漏掉的目标和划错的格子已经分别标出来啦。</p>
      <div className={styles.actions}>
        <ChildButton variant="primary" onClick={start}>再玩一次</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
