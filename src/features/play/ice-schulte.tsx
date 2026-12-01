'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ExerciseProgress, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import {
  adaptIceLevel, createIceBoard, initIceTelemetry, parseIceSchulteConfig, pushIceTelemetry,
  readIceRecord, saveIceRecord, type IceCell, type IceSchulteConfig, type IceTelemetryEvent,
} from './ice-schulte-logic';
import styles from './play.module.css';

type Phase = 'intro' | 'playing' | 'result';

export function IceSchulteGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<IceSchulteConfig>({
    sizes: [3, 4, 5, 6], startSize: 5, distractors: 0, timeLimitSec: 0, mistakePenaltySec: 0.5,
  });
  const [levelIndex, setLevelIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [board, setBoard] = useState<IceCell[]>([]);
  const [found, setFound] = useState<number[]>([]);
  const [next, setNext] = useState(1);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [penaltyMs, setPenaltyMs] = useState(0);
  const [message, setMessage] = useState('');
  const [wrongId, setWrongId] = useState<string | null>(null);
  const [motionEnabled, setMotionEnabled] = useState(true);
  const startRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const wrongTimerRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  const size = config.sizes[levelIndex] ?? 5;
  const total = size * size;
  const currentElapsed = (): number => startRef.current === null ? 0 : Math.max(0, Date.now() - startRef.current);

  useEffect(() => {
    let active = true;
    // URL 参数和本地汇总只在浏览器可读，延后到挂载后同步，避免服务端首屏不一致。
    void Promise.resolve().then(() => {
      initIceTelemetry();
      const parsed = parseIceSchulteConfig(window.location.search);
      const baseIndex = Math.max(0, parsed.sizes.indexOf(parsed.startSize));
      const recent = readIceRecord().recentAccuracy;
      const adjusted = adaptIceLevel(recent, baseIndex, parsed.sizes);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      if (adjusted !== baseIndex) {
        const type: IceTelemetryEvent['type'] = adjusted > baseIndex ? 'level_up' : 'level_down';
        pushIceTelemetry({ type, timestamp: new Date().toISOString(), accuracy: recent[recent.length - 1] ?? 0, elapsedMs: 0, misses: 0, size: parsed.sizes[adjusted] });
        setMessage(adjusted > baseIndex ? '上一局找得很稳，这次格子更大啦！' : '这次换小一点的格子，慢慢找。');
      } else {
        setMessage('按 1 到 N 的顺序，把冰块里的数字一个个找出来。');
      }
    });
    void runtime.getRepository().readSettings().then(settings => { if (active) setMotionEnabled(settings.motionEnabled); }).catch(() => {});
    return () => { active = false; };
  }, [runtime]);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    if (wrongTimerRef.current !== null) window.clearTimeout(wrongTimerRef.current);
  }, []);

  const finish = useCallback((type: 'end' | 'exit', correctHits: number): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (timerRef.current !== null) { window.clearInterval(timerRef.current); timerRef.current = null; }
    const elapsed = Math.round(currentElapsed() + penaltyMs);
    const accuracy = hits + misses + (correctHits > hits ? 1 : 0) > 0
      ? correctHits / (hits + misses + (correctHits > hits ? 1 : 0)) : 0;
    const event: IceTelemetryEvent = {
      type, timestamp: new Date().toISOString(), accuracy, elapsedMs: elapsed, misses, size,
    };
    pushIceTelemetry(event);
    saveIceRecord(event);
    setElapsedMs(elapsed);
    if (type === 'end') setPhase('result');
  }, [hits, misses, penaltyMs, size]);

  const finishRef = useRef(finish);
  useEffect(() => { finishRef.current = finish; }, [finish]);

  const start = (): void => {
    finishedRef.current = false;
    setBoard(createIceBoard(size, config.distractors));
    setFound([]); setNext(1); setHits(0); setMisses(0); setPenaltyMs(0); setElapsedMs(0);
    setMessage(`从 1 开始找，这个冰块有 ${size}×${size} 格。`);
    setPhase('playing');
    startRef.current = Date.now();
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      if (startRef.current === null) return;
      const elapsed = currentElapsed();
      setElapsedMs(elapsed);
      if (config.timeLimitSec > 0 && elapsed >= config.timeLimitSec * 1000) finishRef.current('end', 0);
    }, 200);
    pushIceTelemetry({ type: 'start', timestamp: new Date().toISOString(), accuracy: 1, elapsedMs: 0, misses: 0, size });
  };

  const tap = (cell: IceCell): void => {
    if (phase !== 'playing' || found.includes(cell.value ?? -1)) return;
    if (cell.value === null || cell.value !== next) {
      setMisses(value => value + 1);
      setPenaltyMs(value => value + config.mistakePenaltySec * 1000);
      setWrongId(cell.id);
      if (wrongTimerRef.current !== null) window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = window.setTimeout(() => { setWrongId(null); }, 350);
      setMessage(cell.value === null ? '这是冰封空格，跳过它，继续找下一个。' : `再找找，下一个是 ${next}。`);
      return;
    }
    setHits(value => value + 1);
    setFound(values => [...values, cell.value as number]);
    if (cell.value === total) {
      setMessage('全部找到了！');
      finish('end', hits + 1);
    } else {
      setNext(cell.value + 1);
      setMessage(`找到 ${cell.value} 了！下一个是 ${cell.value + 1}。`);
    }
  };

  const score = (elapsedMs / 1000 + misses).toFixed(1);

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.iceIntro}>
      <p className={styles.eyebrow}>专注力选题 A1 · 视觉搜索</p>
      <h1>冰块舒尔特</h1>
      <p className={styles.iceLead}>在冰封的数字格子里，按 1 → N 的顺序找出数字。点对会变绿，点错只是多花半秒，不会中断。</p>
      <div className={styles.iceIntroGrid} aria-hidden="true">
        {[4, 1, 6, 3, 9, 2, 7, 5, 8].map(value => <span key={value}>{value}</span>)}
      </div>
      <p className={styles.iceIntroNote}>这一关是 {size}×{size} 格；最近三局找得稳会换更大格子，找得吃力会换小一点。</p>
      <ChildButton variant="primary" onClick={start}>开始找数字</ChildButton>
    </section>}

    {phase === 'playing' && <section className={styles.boardCard} aria-label={`冰块舒尔特，${size}×${size}`}>
      <div className={styles.boardHead}>
        <p className={styles.boardTitle}>第 {levelIndex + 1} 关 · {size}×{size}</p>
        <p className={styles.iceMeta}>用时 <strong>{(elapsedMs / 1000).toFixed(1)} 秒</strong> · 点错 {misses} 次</p>
      </div>
      <ExerciseProgress current={found.length} total={total} label="本关进度" />
      <div className={styles.iceBoard} data-motion={motionEnabled ? 'on' : 'off'} style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }} role="group" aria-label="冰块数字格子">
        {board.map((cell, index) => {
          const row = Math.floor(index / size) + 1;
          const col = index % size + 1;
          const isFound = cell.value !== null && found.includes(cell.value);
          return <ChildButton key={cell.id} className={styles.iceCell} variant={isFound ? 'secondary' : 'primary'} disabled={isFound || cell.value === null} data-found={isFound || undefined} data-wrong={wrongId === cell.id || undefined} aria-label={cell.value === null ? `冰封空格，第 ${row} 行第 ${col} 列` : `数字 ${cell.value}，第 ${row} 行第 ${col} 列`} aria-pressed={isFound} onClick={() => { tap(cell); }}>
            {cell.value === null ? <span aria-hidden="true">❄</span> : cell.value}
            {isFound && <span className={styles.cellCheck} aria-hidden="true">✓</span>}
          </ChildButton>;
        })}
      </div>
      <p className={styles.iceProgress}>下一个找：<strong>{next}</strong></p>
      <p className={styles.status} role="status" aria-live="polite">{message}</p>
      <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => { finish('exit', hits); }}>中途退出</ActionLink>
    </section>}

    {phase === 'result' && <section className={styles.iceResult} aria-label="冰块舒尔特完成结果">
      <p className={styles.resultEyebrow}>芽芽为你鼓掌</p>
      <h1>全部找到啦！</h1>
      <p className={styles.resultLead}>你把 {size}×{size} 格里的数字按顺序找完了。</p>
      <dl className={styles.resultStats}>
        <div><dt>用时</dt><dd>{(elapsedMs / 1000).toFixed(1)} 秒</dd></div>
        <div><dt>点错</dt><dd>{misses} 次</dd></div>
        <div><dt>成绩</dt><dd>{score}</dd></div>
      </dl>
      <p className={styles.resultTip}>成绩是用时加上点错次数，数字越小越好。多玩几次，能看到自己的进步。</p>
      <div className={styles.iceActions}>
        <ChildButton variant="primary" onClick={start}>再玩一次</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
