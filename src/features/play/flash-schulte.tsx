'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import {
  FLASH_CONFIG, FLASH_MIN_MS, accuracyFlash, adaptFlashLevel, createFlashBoard,
  describeFlash, emptyFlashTally, initFlashTelemetry, makeFlashEvent, parseFlashConfig,
  pushFlashTelemetry, readFlashRecord, roundAccuracy, saveFlashTelemetry, scoreFlash,
  settleFlashRound, startFlashRound,
  type FlashCell, type FlashConfig, type FlashTally, type FlashTelemetryEvent,
} from './flash-schulte-logic';
import styles from './flash-schulte.module.css';

type Phase = 'intro' | 'playing' | 'result';
type SubPhase = 'flash' | 'input' | 'feedback';

const encouragement = (tally: FlashTally): string => {
  if (tally.roundsCompleted >= 6 && tally.errors <= 2) return '数字一闪就记住，眼睛像小相机一样！';
  if (tally.roundsCompleted >= 3) return '一轮接一轮，找得又快又稳，继续加油！';
  if (tally.roundsCompleted >= 1) return '已经能记住一片数字啦，下次试试更大的格子。';
  return '别急，先记住 1 在哪儿，再顺着往下找。';
};

export function FlashSchulteGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<FlashConfig>(FLASH_CONFIG);
  const [levelIndex, setLevelIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [subphase, setSubphase] = useState<SubPhase>('flash');
  const [board, setBoard] = useState<FlashCell[]>([]);
  const [found, setFound] = useState<number[]>([]);
  const [errors, setErrors] = useState(0);
  const [wrongCell, setWrongCell] = useState('');
  const [tally, setTally] = useState<FlashTally>(emptyFlashTally());
  const [elapsedMs, setElapsedMs] = useState(0);
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState('');
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [celebrating, setCelebrating] = useState(false);

  const configRef = useRef<FlashConfig>(FLASH_CONFIG);
  const levelIndexRef = useRef(0);
  const boardRef = useRef<FlashCell[]>([]);
  const foundRef = useRef<number[]>([]);
  const errorsRef = useRef(0);
  const tallyRef = useRef<FlashTally>(emptyFlashTally());
  const subphaseRef = useRef<SubPhase>('flash');
  const startRef = useRef<number | null>(null);
  const tickRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const autoTimersRef = useRef<number[]>([]);
  const finishedRef = useRef(false);
  const roundStartedRef = useRef(false);
  const roundSettledRef = useRef(false);
  const finishRef = useRef<(type: 'end' | 'exit') => void>(() => {});
  const beginRoundRef = useRef<() => void>(() => {});
  const pickRef = useRef<(cell: FlashCell) => void>(() => {});

  const level = config.levels[levelIndex] ?? config.levels[0];

  const clearTimers = useCallback((): void => {
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
    for (const timer of autoTimersRef.current) window.clearTimeout(timer);
    flashTimerRef.current = null;
    feedbackTimerRef.current = null;
    autoTimersRef.current = [];
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initFlashTelemetry();
      const parsed = parseFlashConfig(window.location.search);
      configRef.current = parsed;
      const recent = readFlashRecord().recentAccuracy;
      const adjusted = adaptFlashLevel(recent, parsed.startLevel, parsed.levels.length);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      levelIndexRef.current = adjusted;
      if (adjusted !== parsed.startLevel) {
        const type: FlashTelemetryEvent['type'] = adjusted > parsed.startLevel ? 'level_up' : 'level_down';
        pushFlashTelemetry(makeFlashEvent({
          type, config: parsed, levelIndex: adjusted, tally: emptyFlashTally(), elapsedMs: 0,
        }));
        if (adjusted > parsed.startLevel) setCelebrating(true);
        setMessage(adjusted > parsed.startLevel
          ? '上一局找得准！这次格子更大、闪现更短。'
          : '这次先用小一点的格子，把顺序找稳。');
      } else {
        setMessage(`数字只出现 ${parsed.levels[parsed.startLevel].flashMs} 毫秒，看准了再动手。`);
      }
    });
    void runtime.getRepository().readSettings()
      .then(settings => { if (active) setMotionEnabled(settings.motionEnabled); })
      .catch(() => {});
    return () => { active = false; };
  }, [runtime]);

  useEffect(() => () => {
    if (tickRef.current !== null) window.clearInterval(tickRef.current);
    clearTimers();
  }, [clearTimers]);

  const settleRound = useCallback((completed: boolean): void => {
    if (roundSettledRef.current) return;
    roundSettledRef.current = true;
    const activeConfig = configRef.current;
    const activeLevel = activeConfig.levels[levelIndexRef.current] ?? activeConfig.levels[0];
    const total = activeLevel.size * activeLevel.size;
    tallyRef.current = settleFlashRound(tallyRef.current, total, errorsRef.current, completed);
    setTally(tallyRef.current);
    subphaseRef.current = 'feedback';
    setSubphase('feedback');
    const accuracy = roundAccuracy(total, errorsRef.current);
    setFeedback(completed
      ? errorsRef.current === 0 ? '这一轮全对！✨' : `这一轮找齐了，点错 ${errorsRef.current} 次。`
      : '时间到，先看看这一轮的成绩。');
    setMessage(completed ? `本轮准确率 ${(accuracy * 100).toFixed(0)}%，下一轮马上开始。` : '');
    feedbackTimerRef.current = window.setTimeout(() => {
      if (!finishedRef.current) beginRoundRef.current();
    }, 800);
  }, []);

  const pick = useCallback((cell: FlashCell): void => {
    if (finishedRef.current || subphaseRef.current !== 'input') return;
    const expected = foundRef.current.length + 1;
    if (cell.value !== expected) {
      errorsRef.current += 1;
      setErrors(errorsRef.current);
      setWrongCell(cell.id);
      setMessage(`这格不是 ${expected}，已找到的还会留着，再找找。`);
      return;
    }
    foundRef.current = [...foundRef.current, cell.value];
    setFound(foundRef.current);
    setWrongCell('');
    if (foundRef.current.length === boardRef.current.length) {
      settleRound(true);
      return;
    }
    setMessage(`找到 ${cell.value}，下一个是 ${cell.value + 1}。`);
  }, [settleRound]);
  useEffect(() => { pickRef.current = pick; }, [pick]);

  const beginRound = useCallback((): void => {
    if (finishedRef.current) return;
    clearTimers();
    const activeConfig = configRef.current;
    const activeLevel = activeConfig.levels[levelIndexRef.current] ?? activeConfig.levels[0];
    const cells = createFlashBoard(activeLevel.size);
    boardRef.current = cells;
    foundRef.current = [];
    errorsRef.current = 0;
    setBoard(cells);
    setFound([]);
    setErrors(0);
    setWrongCell('');
    setFeedback('');
    roundStartedRef.current = true;
    roundSettledRef.current = false;
    tallyRef.current = startFlashRound(tallyRef.current);
    setTally(tallyRef.current);
    subphaseRef.current = 'flash';
    setSubphase('flash');
    setMessage(`看仔细：${activeLevel.flashMs} 毫秒后，${activeLevel.size * activeLevel.size} 个数字会一起消失。`);
    flashTimerRef.current = window.setTimeout(() => {
      if (finishedRef.current) return;
      subphaseRef.current = 'input';
      setSubphase('input');
      setMessage('数字不见啦，从 1 开始按顺序点回来。');
      if (activeConfig.wrongFirst) {
        const wrong = cells.find(cell => cell.value !== 1);
        if (wrong) {
          autoTimersRef.current.push(window.setTimeout(() => { pickRef.current(wrong); }, 0));
          return;
        }
      }
      if (activeConfig.autosolve) {
        const ordered = [...cells].sort((left, right) => left.value - right.value);
        ordered.forEach((cell, index) => {
          autoTimersRef.current.push(window.setTimeout(() => { pickRef.current(cell); }, 80 + index * 60));
        });
      }
    }, activeLevel.flashMs);
  }, [clearTimers]);
  useEffect(() => { beginRoundRef.current = beginRound; }, [beginRound]);

  const finish = useCallback((type: 'end' | 'exit'): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (tickRef.current !== null) { window.clearInterval(tickRef.current); tickRef.current = null; }
    clearTimers();
    const elapsed = Math.round(startRef.current === null ? 0 : Date.now() - startRef.current);
    if (roundStartedRef.current && !roundSettledRef.current) {
      const activeConfig = configRef.current;
      const activeLevel = activeConfig.levels[levelIndexRef.current] ?? activeConfig.levels[0];
      tallyRef.current = settleFlashRound(
        tallyRef.current, activeLevel.size * activeLevel.size, errorsRef.current, false,
      );
      roundSettledRef.current = true;
    }
    const event = makeFlashEvent({
      type, config: configRef.current, levelIndex: levelIndexRef.current,
      tally: tallyRef.current, elapsedMs: elapsed,
    });
    pushFlashTelemetry(event);
    saveFlashTelemetry(event);
    setTally(tallyRef.current);
    setElapsedMs(elapsed);
    if (type === 'end') setPhase('result');
  }, [clearTimers]);
  useEffect(() => { finishRef.current = finish; }, [finish]);

  const start = (): void => {
    finishedRef.current = false;
    roundStartedRef.current = false;
    roundSettledRef.current = false;
    tallyRef.current = emptyFlashTally();
    foundRef.current = [];
    errorsRef.current = 0;
    setTally(emptyFlashTally());
    setFound([]);
    setErrors(0);
    setElapsedMs(0);
    setPhase('playing');
    startRef.current = Date.now();
    if (tickRef.current !== null) window.clearInterval(tickRef.current);
    tickRef.current = window.setInterval(() => {
      if (startRef.current === null) return;
      const elapsed = Date.now() - startRef.current;
      setElapsedMs(elapsed);
      if (configRef.current.timeLimitSec > 0 && elapsed >= configRef.current.timeLimitSec * 1000) {
        finishRef.current('end');
      }
    }, 200);
    pushFlashTelemetry(makeFlashEvent({
      type: 'start', config: configRef.current, levelIndex: levelIndexRef.current,
      tally: emptyFlashTally(), elapsedMs: 0,
    }));
    beginRound();
  };

  const nextNumber = found.length + 1;
  const solution = board.map(cell => cell.value).join(',');

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.intro}>
      <p className={styles.eyebrow}>专注力选题 C4 · 视觉搜索记忆</p>
      <h1>闪烁舒尔特·捕光</h1>
      <p className={styles.lead}>整片数字只亮一下，消失后凭记忆从 1 开始按顺序点回来。</p>
      <div className={styles.demo} aria-hidden="true">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(value => <span key={value}>{value}</span>)}
      </div>
      <p className={styles.note}>闪现从 400 毫秒逐渐缩短到 150 毫秒，格子从 4×4 长到 6×6；点错只计数，已经找到的数字不会被抹掉。</p>
      {celebrating && <p className={styles.celebration}>升级啦！这次闪得更快、格子更多 ✨</p>}
      {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>开始捕光</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}

    {phase === 'playing' && <section className={styles.boardCard} aria-label="闪烁舒尔特游戏">
      <div className={styles.boardHead}>
        <div>
          <p className={styles.eyebrow}>捕光 · 第 {levelIndex + 1} 档 · {level.size}×{level.size}</p>
          <h2>{subphase === 'flash' ? '看仔细，数字要消失了' : subphase === 'input' ? '数字藏起来了，按顺序点回来' : feedback}</h2>
        </div>
        <p className={styles.status}>闪现 {level.flashMs}ms · 点错 {errors} 次</p>
      </div>

      <div className={styles.hud}>
        <span>用时 {(elapsedMs / 1000).toFixed(1)}s</span>
        <span>第 {Math.max(1, tally.roundsStarted)} 轮</span>
        <span>完成 {tally.roundsCompleted} 轮</span>
      </div>

      <div
        className={styles.stage}
        data-phase={subphase}
        data-level={levelIndex + 1}
        data-size={level.size}
        data-flash={level.flashMs}
        data-flash-min={FLASH_MIN_MS}
        data-next={nextNumber}
        data-found={found.join(',')}
        data-errors={errors}
        data-rounds={tally.roundsStarted}
        data-completed={tally.roundsCompleted}
        data-solution={solution}
        data-elapsed={Math.round(elapsedMs / 1000)}
        data-motion={motionEnabled ? 'on' : 'off'}
        role="group"
        aria-label={`${level.size} 乘 ${level.size} 闪烁数字格子`}
      >
        <div className={styles.grid} style={{ gridTemplateColumns: `repeat(${level.size}, minmax(48px, 1fr))` }}>
          {board.map(cell => {
            const isFound = found.includes(cell.value);
            const isWrong = wrongCell === cell.id;
            const visible = subphase === 'flash' || isFound;
            return <button
              key={cell.id}
              type="button"
              className={styles.cell}
              data-cell-id={cell.id}
              data-value={cell.value}
              data-found={isFound || undefined}
              data-wrong={isWrong || undefined}
              aria-label={subphase === 'flash'
                ? `第 ${cell.row + 1} 行第 ${cell.col + 1} 列，数字 ${cell.value}`
                : isFound ? `数字 ${cell.value}，已找到` : `第 ${cell.row + 1} 行第 ${cell.col + 1} 列，空格子`}
              disabled={subphase !== 'input'}
              onClick={() => { pick(cell); }}
            >
              {visible ? <span className={styles.number}>{cell.value}</span> : <span className={styles.blank} aria-hidden="true">·</span>}
            </button>;
          })}
        </div>
      </div>

      <p className={styles.feedback} role="status" aria-live="polite">
        {subphase === 'input' ? `下一个：${nextNumber}` : message}
      </p>
      <div className={styles.actions}>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => { finish('exit'); }}>中途退出</ActionLink>
      </div>
    </section>}

    {phase === 'result' && <section
      className={styles.result}
      aria-label="闪烁舒尔特完成结果"
      data-accuracy={accuracyFlash(tally)}
      data-errors={tally.errors}
      data-completed={tally.roundsCompleted}
      data-started={tally.roundsStarted}
      data-elapsed={elapsedMs}
      data-level={levelIndex + 1}
    >
      <p className={styles.eyebrow}>捕光完成</p>
      <h1>眼睛真亮！</h1>
      <p className={styles.lead}>{encouragement(tally)}</p>
      <dl className={styles.stats}>
        <div><dt>网格</dt><dd>{level.size}×{level.size}</dd></div>
        <div><dt>完成轮次</dt><dd>{tally.roundsCompleted}</dd></div>
        <div><dt>点错</dt><dd>{tally.errors} 次</dd></div>
        <div><dt>用时</dt><dd>{(elapsedMs / 1000).toFixed(1)} 秒</dd></div>
        <div><dt>平均准确率</dt><dd>{(accuracyFlash(tally) * 100).toFixed(0)}%</dd></div>
        <div><dt>综合成绩</dt><dd>{scoreFlash(elapsedMs, tally.errors).toFixed(1)}</dd></div>
      </dl>
      <p className={styles.note}>成绩口径：{describeFlash(tally)}；综合成绩 = 用时秒数 + 点错次数。浏览器计时，仅作趋势参考。</p>
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>再玩一次</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
