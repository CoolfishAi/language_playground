'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ExerciseProgress, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import { SchulteBoard, type SchulteCellView } from './schulte-board';
import {
  accuracyAfterimage, adaptAfterimageLevel, AFTERIMAGE_SCHULTE_CONFIG,
  boardSizeForLevel, createAfterimageBoard, fadeForLevel, initAfterimageTelemetry,
  parseAfterimageSchulteConfig, pushAfterimageTelemetry, readAfterimageRecord,
  saveAfterimageRecord, scoreAfterimage,
  type AfterimageSchulteConfig, type AfterimageTelemetryEvent,
} from './afterimage-schulte-logic';
import styles from './play.module.css';

type Phase = 'intro' | 'playing' | 'result';

export function AfterimageSchulteGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<AfterimageSchulteConfig>(AFTERIMAGE_SCHULTE_CONFIG);
  const [levelIndex, setLevelIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [board, setBoard] = useState<number[]>([]);
  const [found, setFound] = useState<number[]>([]);
  const [nextValue, setNextValue] = useState(1);
  const [hits, setHits] = useState(0);
  const [repeats, setRepeats] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [message, setMessage] = useState('');
  const [wrongId, setWrongId] = useState<string | null>(null);
  const [motionEnabled, setMotionEnabled] = useState(true);
  /** Cell ids currently mid-fade — kept in state so render never reads a ref. */
  const [fadingIds, setFadingIds] = useState<string[]>([]);
  const startRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const wrongTimerRef = useRef<number | null>(null);
  const fadeTimersRef = useRef<Map<string, number>>(new Map());
  const finishedRef = useRef(false);
  const hitsRef = useRef(0);
  const repeatsRef = useRef(0);
  const foundRef = useRef<number[]>([]);
  const nextValueRef = useRef(1);

  const size = boardSizeForLevel(config, levelIndex);
  const total = size * size;
  const fadeMs = fadeForLevel(config, levelIndex);
  const currentElapsed = (): number => startRef.current === null ? 0 : Math.max(0, Date.now() - startRef.current);

  const clearFadeTimers = (): void => {
    fadeTimersRef.current.forEach(timeout => window.clearTimeout(timeout));
    fadeTimersRef.current.clear();
  };

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initAfterimageTelemetry();
      const parsed = parseAfterimageSchulteConfig(window.location.search);
      const baseIndex = Math.max(0, parsed.sizes.indexOf(parsed.startSize));
      const recent = readAfterimageRecord().recentAccuracy;
      const adjusted = adaptAfterimageLevel(recent, baseIndex, parsed.sizes);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      if (adjusted !== baseIndex) {
        const type: AfterimageTelemetryEvent['type'] = adjusted > baseIndex ? 'level_up' : 'level_down';
        pushAfterimageTelemetry({
          type, timestamp: new Date().toISOString(),
          accuracy: recent[recent.length - 1] ?? 0, elapsedMs: 0, misses: 0,
          size: parsed.sizes[adjusted], repeats: 0,
          fadeMs: parsed.fadeOverride ? parsed.fadeMs : (parsed.fadeSteps[adjusted] ?? 200),
          grayMode: parsed.grayMode,
        });
        setMessage(adjusted > baseIndex
          ? '上一局记得很牢，这次格子更大、数字消失更快啦！'
          : '这次换小一点的格子，慢慢找。');
      } else {
        setMessage('按 1 到最后一个数字找。点过的数字会慢慢消失，记住哪里点过。');
      }
    });
    void runtime.getRepository().readSettings().then(settings => { if (active) setMotionEnabled(settings.motionEnabled); }).catch(() => {});
    return () => { active = false; };
  }, [runtime]);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    if (wrongTimerRef.current !== null) window.clearTimeout(wrongTimerRef.current);
    fadeTimersRef.current.forEach(timeout => window.clearTimeout(timeout));
    fadeTimersRef.current.clear();
  }, []);

  const finish = useCallback((type: 'end' | 'exit', correctHits: number): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (timerRef.current !== null) { window.clearInterval(timerRef.current); timerRef.current = null; }
    if (wrongTimerRef.current !== null) { window.clearTimeout(wrongTimerRef.current); wrongTimerRef.current = null; }
    clearFadeTimers();
    const elapsed = Math.round(currentElapsed());
    const repeats = repeatsRef.current;
    const accuracy = accuracyAfterimage(correctHits, repeats);
    const event: AfterimageTelemetryEvent = {
      type, timestamp: new Date().toISOString(), accuracy, elapsedMs: elapsed,
      misses: repeats, size, repeats, fadeMs, grayMode: config.grayMode,
    };
    pushAfterimageTelemetry(event);
    saveAfterimageRecord(event);
    setElapsedMs(elapsed);
    if (type === 'end') setPhase('result');
  }, [size, fadeMs, config.grayMode]);

  const finishRef = useRef(finish);
  useEffect(() => { finishRef.current = finish; }, [finish]);

  const scheduleFade = (id: string): void => {
    const duration = fadeMs;
    setFadingIds(previous => [...previous, id]);
    const previous = fadeTimersRef.current.get(id);
    if (previous !== undefined) window.clearTimeout(previous);
    const timeout = window.setTimeout(() => {
      fadeTimersRef.current.delete(id);
      setFadingIds(previous => previous.filter(value => value !== id));
    }, duration);
    fadeTimersRef.current.set(id, timeout);
  };

  const start = (): void => {
    finishedRef.current = false;
    clearFadeTimers();
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    if (wrongTimerRef.current !== null) window.clearTimeout(wrongTimerRef.current);
    const nextSize = boardSizeForLevel(config, levelIndex);
    hitsRef.current = 0;
    repeatsRef.current = 0;
    foundRef.current = [];
    nextValueRef.current = 1;
    setHits(0); setRepeats(0); setFound([]); setElapsedMs(0); setWrongId(null);
    setNextValue(1); setFadingIds([]);
    setBoard(createAfterimageBoard(nextSize));
    setPhase('playing');
    setMessage(config.grayMode
      ? '按顺序找数字。点过的数字会变灰，你还是可以再点它。'
      : '按顺序找数字。点过的数字会慢慢消失，记住哪里点过。');
    startRef.current = Date.now();
    timerRef.current = window.setInterval(() => {
      if (startRef.current === null) return;
      const elapsed = currentElapsed();
      setElapsedMs(elapsed);
      if (config.timeLimitSec > 0 && elapsed >= config.timeLimitSec * 1000) finishRef.current('end', hitsRef.current);
    }, 200);
    pushAfterimageTelemetry({
      type: 'start', timestamp: new Date().toISOString(), accuracy: 1,
      elapsedMs: 0, misses: 0, size: nextSize, repeats: 0, fadeMs, grayMode: config.grayMode,
    });
  };

  const tapValue = (value: number, id: string): void => {
    if (phase !== 'playing' || finishedRef.current) return;
    /** A repeat tap or an out-of-order tap both count as one error; the round never ends. */
    if (foundRef.current.includes(value) || value !== nextValueRef.current) {
      const nextRepeats = repeatsRef.current + 1;
      repeatsRef.current = nextRepeats;
      setRepeats(nextRepeats);
      setWrongId(id);
      if (wrongTimerRef.current !== null) window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = window.setTimeout(() => { setWrongId(null); }, 350);
      setMessage(foundRef.current.includes(value)
        ? '这个位置点过啦，记一次错误，继续往下找。'
        : `再找找，下一个是 ${nextValueRef.current}。`);
      return;
    }
    const nextHits = hitsRef.current + 1;
    const nextFound = [...foundRef.current, value];
    hitsRef.current = nextHits;
    foundRef.current = nextFound;
    nextValueRef.current = value + 1;
    setHits(nextHits);
    setFound(nextFound);
    setNextValue(value + 1);
    if (!config.grayMode) scheduleFade(id);
    if (nextFound.length === total) {
      setMessage('所有数字都找到啦！');
      finish('end', nextHits);
      return;
    }
    setMessage(`找到 ${value} 了！已点 ${nextFound.length}/${total}。`);
  };

  const cells: SchulteCellView[] = board.map((value, index) => {
    const id = `cell-${value}`;
    const isFound = found.includes(value);
    const state: SchulteCellView['state'] = wrongId === id ? 'wrong'
      : isFound ? (config.grayMode ? 'gray' : fadingIds.includes(id) ? 'fading' : 'faded')
        : 'idle';
    return {
      id,
      text: String(value),
      label: `数字 ${value}，第 ${Math.floor(index / size) + 1} 行第 ${index % size + 1} 列${isFound ? '，已点过' : ''}`,
      state,
    };
  });
  const score = scoreAfterimage(elapsedMs / 1000, repeats).toFixed(1);

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.iceIntro}>
      <p className={styles.eyebrow}>专注力选题 A3 · 工作记忆</p>
      <h1>残影舒尔特</h1>
      <p className={styles.iceLead}>按 1 到最后一个数字找。点过的数字会慢慢消失，要记住哪里点过；重复点同一个位置会记一次错误。</p>
      <div className={styles.iceIntroGrid} aria-hidden="true">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(value => <span key={value}>{value}</span>)}
      </div>
      <p className={styles.iceIntroNote}>默认 {size}×{size} 格、限时 {config.timeLimitSec || '∞'} 秒；低龄模式下数字变灰不消失。成绩 = 用时 + 错误次数，越小越好。</p>
      {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
      <ChildButton variant="primary" onClick={start}>开始闯关</ChildButton>
    </section>}

    {phase === 'playing' && <section className={styles.boardCard} aria-label="残影舒尔特游戏">
      <div className={styles.boardHead}>
        <p className={styles.boardTitle}>残影舒尔特 · {size}×{size}</p>
        <p className={styles.iceMeta}>用时 <strong>{(elapsedMs / 1000).toFixed(1)} 秒</strong> · 错误 {repeats} 次 · 数字消失 {fadeMs}ms</p>
      </div>
      <p className={styles.afterimageCount}>已点 <strong>{found.length}/{total}</strong></p>
      <ExerciseProgress current={found.length} total={total} label="本局进度" />
      <SchulteBoard
        cells={cells} size={size} motionEnabled={motionEnabled}
        allowRepeatTap fadeMs={fadeMs} groupLabel="残影数字格子"
        onTap={id => {
          const value = Number(id.replace('cell-', ''));
          tapValue(value, id);
        }}
      />
      <p className={styles.iceProgress}>下一个找：<strong>{nextValue}</strong></p>
      <p className={styles.status} role="status" aria-live="polite">{message}</p>
      <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => { finish('exit', hits); }}>中途退出</ActionLink>
    </section>}

    {phase === 'result' && <section className={styles.iceResult} aria-label="残影舒尔特完成结果">
      <p className={styles.resultEyebrow}>芽芽为你鼓掌</p>
      <h1>本局结束！</h1>
      <p className={styles.resultLead}>你记住了点过的位置，把 {size}×{size} 格的数字都找完了。</p>
      <dl className={styles.resultStats}>
        <div><dt>用时</dt><dd>{(elapsedMs / 1000).toFixed(1)} 秒</dd></div>
        <div><dt>错误</dt><dd>{repeats} 次</dd></div>
        <div><dt>已点</dt><dd>{found.length}/{total}</dd></div>
        <div><dt>成绩</dt><dd>{score}</dd></div>
      </dl>
      <p className={styles.resultTip}>成绩是用时秒数加错误次数，数字越小越好。</p>
      <div className={styles.iceActions}>
        <ChildButton variant="primary" onClick={start}>再玩一次</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
