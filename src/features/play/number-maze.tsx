'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import {
  NUMBER_MAZE_CONFIG, adaptNumberMazeLevel, buildNumberMazeRound, initNumberMazeTelemetry,
  judgeNumberMove, makeNumberMazeEvent, numberMazeAccuracy, numberMazeScore,
  parseNumberMazeConfig, pushNumberMazeTelemetry, readNumberMazeRecord, saveNumberMazeTelemetry,
  type NumberMazeConfig, type NumberMazeRound, type NumberMazeTelemetryEvent,
} from './number-maze-logic';
import { dailySeed, openNeighbors, type Maze } from './maze-logic';
import styles from './maze-game.module.css';

type Phase = 'intro' | 'playing' | 'result';

interface ResultState {
  step: number;
  numbers: number;
  backtracks: number;
  misses: number;
  elapsedMs: number;
  completed: boolean;
}

const formatClock = (ms: number): string => {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

const wallStyle = (walls: Maze['cells'][number]['walls']): React.CSSProperties => ({
  borderTop: walls.n ? '2px solid #3f6d5c' : '2px solid transparent',
  borderRight: walls.e ? '2px solid #3f6d5c' : '2px solid transparent',
  borderBottom: walls.s ? '2px solid #3f6d5c' : '2px solid transparent',
  borderLeft: walls.w ? '2px solid #3f6d5c' : '2px solid transparent',
});

const wallKey = (walls: Maze['cells'][number]['walls']): string =>
  `${walls.n ? 'n' : ''}${walls.e ? 'e' : ''}${walls.s ? 's' : ''}${walls.w ? 'w' : ''}`;

function NumberPreview(): React.JSX.Element {
  return <div className={styles.numberPreview} aria-hidden="true">
    {[1, 2, 7, 3, 5, 8, 4, 9, 6].map((value, index) => <span
      key={index}
      data-path={[0, 1, 3, 6].includes(index) || undefined}
      data-current={index === 6 || undefined}
    >{value}</span>)}
  </div>;
}

export function NumberMazeGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<NumberMazeConfig>(NUMBER_MAZE_CONFIG);
  const [levelIndex, setLevelIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [round, setRound] = useState<NumberMazeRound | null>(null);
  const [step, setStep] = useState(1);
  const [current, setCurrent] = useState(0);
  const [visited, setVisited] = useState<Set<number>>(new Set());
  const [backtracks, setBacktracks] = useState(0);
  const [misses, setMisses] = useState(0);
  const [wrongCell, setWrongCell] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [message, setMessage] = useState('');
  const [celebrating, setCelebrating] = useState(false);
  const [result, setResult] = useState<ResultState | null>(null);
  const [motionEnabled, setMotionEnabled] = useState(true);

  const configRef = useRef<NumberMazeConfig>(NUMBER_MAZE_CONFIG);
  const levelIndexRef = useRef(0);
  const roundRef = useRef<NumberMazeRound | null>(null);
  const stepRef = useRef(1);
  const currentRef = useRef(0);
  const visitedRef = useRef<Set<number>>(new Set());
  const backtracksRef = useRef(0);
  const missesRef = useRef(0);
  const startedAtRef = useRef<number | null>(null);
  const tickRef = useRef<number | null>(null);
  const backtrackTimerRef = useRef<number | null>(null);
  const autoTimersRef = useRef<number[]>([]);
  const finishedRef = useRef(false);
  const backtrackingRef = useRef(false);
  const finishRef = useRef<(type: 'end' | 'exit') => void>(() => {});
  const moveRef = useRef<(target: number) => void>(() => {});
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initNumberMazeTelemetry();
      const parsed = parseNumberMazeConfig(window.location.search);
      configRef.current = parsed;
      const recent = readNumberMazeRecord().recentAccuracy;
      const adjusted = adaptNumberMazeLevel(recent, parsed.startLevel, parsed.levels.length);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      levelIndexRef.current = adjusted;
      if (adjusted !== parsed.startLevel) {
        const type: NumberMazeTelemetryEvent['type'] = adjusted > parsed.startLevel ? 'level_up' : 'level_down';
        pushNumberMazeTelemetry(makeNumberMazeEvent({
          type, config: parsed, levelIndex: adjusted, step: 1,
          numbers: parsed.levels[adjusted].numbers, backtracks: 0, misses: 0,
          accuracy: recent[recent.length - 1] ?? 1,
        }));
        if (adjusted > parsed.startLevel) setCelebrating(true);
        setMessage(adjusted > parsed.startLevel
          ? '上一局按序走得稳！这次数字更多，通道更长。'
          : '这次数字少一点，先记住下一个数字再走。');
      } else {
        setMessage('从 1 开始，按 2、3、4……的顺序走过相邻的格子。');
      }
    });
    void runtime.getRepository().readSettings()
      .then(settings => { if (active) setMotionEnabled(settings.motionEnabled); })
      .catch(() => {});
    return () => { active = false; };
  }, [runtime]);

  const clearTimers = useCallback((): void => {
    if (tickRef.current !== null) { window.clearInterval(tickRef.current); tickRef.current = null; }
    if (backtrackTimerRef.current !== null) { window.clearTimeout(backtrackTimerRef.current); backtrackTimerRef.current = null; }
    for (const timer of autoTimersRef.current) window.clearTimeout(timer);
    autoTimersRef.current = [];
  }, []);
  useEffect(() => () => { clearTimers(); }, [clearTimers]);

  const keepCellVisible = useCallback((index: number): void => {
    const wrap = wrapRef.current;
    const cell = wrap?.querySelector<HTMLElement>(`[data-maze-cell="${index}"]`);
    if (!wrap || !cell) return;
    const box = cell.getBoundingClientRect();
    const frame = wrap.getBoundingClientRect();
    if (box.left < frame.left) wrap.scrollLeft -= frame.left - box.left + 12;
    if (box.right > frame.right) wrap.scrollLeft += box.right - frame.right + 12;
    if (box.top < frame.top) wrap.scrollTop -= frame.top - box.top + 12;
    if (box.bottom > frame.bottom) wrap.scrollTop += box.bottom - frame.bottom + 12;
  }, []);

  const finish = useCallback((type: 'end' | 'exit'): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearTimers();
    backtrackingRef.current = false;
    const activeRound = roundRef.current;
    const elapsed = startedAtRef.current === null ? 0 : Date.now() - startedAtRef.current;
    const numbers = activeRound?.path.length ?? 0;
    const event = makeNumberMazeEvent({
      type,
      config: configRef.current,
      levelIndex: levelIndexRef.current,
      step: stepRef.current,
      numbers,
      backtracks: backtracksRef.current,
      misses: missesRef.current,
      elapsedMs: elapsed,
    });
    pushNumberMazeTelemetry(event);
    saveNumberMazeTelemetry(event);
    setElapsedMs(elapsed);
    if (type === 'end') {
      setResult({
        step: stepRef.current,
        numbers,
        backtracks: backtracksRef.current,
        misses: missesRef.current,
        elapsedMs: elapsed,
        completed: Boolean(activeRound && stepRef.current >= numbers),
      });
      setPhase('result');
    }
  }, [clearTimers]);
  useEffect(() => { finishRef.current = finish; }, [finish]);

  const moveTo = useCallback((target: number): void => {
    const activeRound = roundRef.current;
    if (!activeRound || finishedRef.current || backtrackingRef.current) return;
    if (target === currentRef.current) return;
    if (!openNeighbors(activeRound.maze, currentRef.current).includes(target)) {
      missesRef.current += 1;
      setMisses(missesRef.current);
      setFeedback('这里没有通道，沿着开口的格子走。');
      return;
    }
    const judged = judgeNumberMove(activeRound, stepRef.current, target);
    if (judged.correct) {
      stepRef.current = judged.nextStep;
      currentRef.current = target;
      setStep(judged.nextStep);
      setCurrent(target);
      const nextVisited = new Set(visitedRef.current);
      nextVisited.add(target);
      visitedRef.current = nextVisited;
      setVisited(nextVisited);
      setFeedback(judged.nextStep >= activeRound.path.length
        ? '按顺序走到最后一个数字啦！'
        : `数字 ${judged.nextStep} 到了，下一个找 ${judged.nextStep + 1}。`);
      keepCellVisible(target);
      if (judged.nextStep >= activeRound.path.length) {
        window.setTimeout(() => finishRef.current('end'), 220);
      }
      return;
    }
    // Wrong number: walk in, then auto-return to the previous number.
    backtracksRef.current += 1;
    missesRef.current += 1;
    setBacktracks(backtracksRef.current);
    setMisses(missesRef.current);
    setWrongCell(target);
    setCurrent(target);
    backtrackingRef.current = true;
    setFeedback(`走错啦，这里不是 ${judged.expected}。回到数字 ${stepRef.current}。`);
    keepCellVisible(target);
    const previous = activeRound.path[stepRef.current - 1];
    backtrackTimerRef.current = window.setTimeout(() => {
      currentRef.current = previous;
      setCurrent(previous);
      setWrongCell(null);
      backtrackingRef.current = false;
      setFeedback(`已经退回数字 ${stepRef.current}，再找 ${judged.expected}。`);
      keepCellVisible(previous);
    }, 320);
  }, [keepCellVisible]);
  useEffect(() => { moveRef.current = moveTo; }, [moveTo]);

  const start = (): void => {
    const activeConfig = configRef.current;
    const activeLevel = activeConfig.levels[levelIndexRef.current] ?? activeConfig.levels[0];
    const seed = activeConfig.seed ?? dailySeed();
    const nextRound = buildNumberMazeRound(activeLevel, seed);
    roundRef.current = nextRound;
    stepRef.current = 1;
    currentRef.current = nextRound.path[0];
    visitedRef.current = new Set([nextRound.path[0]]);
    backtracksRef.current = 0;
    missesRef.current = 0;
    backtrackingRef.current = false;
    finishedRef.current = false;
    startedAtRef.current = Date.now();
    setRound(nextRound);
    setStep(1);
    setCurrent(nextRound.path[0]);
    setVisited(new Set([nextRound.path[0]]));
    setBacktracks(0);
    setMisses(0);
    setWrongCell(null);
    setElapsedMs(0);
    setFeedback('从数字 1 出发，下一个找 2。');
    setResult(null);
    setPhase('playing');
    clearTimers();
    tickRef.current = window.setInterval(() => {
      if (startedAtRef.current === null) return;
      const elapsed = Date.now() - startedAtRef.current;
      setElapsedMs(elapsed);
      if (activeConfig.timeLimitSec > 0 && elapsed >= activeConfig.timeLimitSec * 1000) {
        finishRef.current('end');
      }
    }, 200);
    pushNumberMazeTelemetry(makeNumberMazeEvent({
      type: 'start', config: activeConfig, levelIndex: levelIndexRef.current, step: 1,
      numbers: nextRound.path.length, backtracks: 0, misses: 0,
    }));
    if (activeConfig.autosolve) {
      nextRound.path.slice(1).forEach((cell, index) => {
        autoTimersRef.current.push(window.setTimeout(() => {
          moveRef.current(cell);
        }, 80 + index * 60));
      });
    }
    window.setTimeout(() => keepCellVisible(nextRound.path[0]), 40);
  };

  const level = config.levels[levelIndex] ?? config.levels[0];
  const activeRound = round;
  const nextCell = activeRound?.path[step] ?? null;
  const nextNumber = activeRound && step < activeRound.path.length ? step + 1 : null;

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.intro}>
      <p className={styles.eyebrow}>专注力选题 F3 · 计划与工作记忆</p>
      <h1>数字迷宫·按序通路</h1>
      <p className={styles.lead}>从数字 1 开始，沿着通道按 2、3、4……的顺序走到最后一个数字。走进错误的数字，小兔子会自动退回上一个数字。</p>
      <div className={styles.preview}><NumberPreview /></div>
      <ol className={styles.rules}>
        <li>只能点相邻、没有墙挡住的格子，每一步都要按数字顺序。</li>
        <li><strong>走错数字会自动退回</strong>上一个数字，并记一次回退。</li>
        <li>迷宫和 F2 寻宝共用同一套生成器，每个数字只有一条正确通路。</li>
        <li>成绩 = 用时 + 回退次数，限时 {config.timeLimitSec} 秒。这一局有 {level.numbers} 个数字。</li>
      </ol>
      {celebrating && <p className={styles.celebration}>升级啦！数字更多，路线更长 ✨</p>}
      {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>按顺序出发</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}

    {phase === 'playing' && activeRound && <section className={styles.stage} aria-label="数字迷宫游戏">
      <div className={styles.stageHead}>
        <div>
          <p className={styles.eyebrow}>第 {levelIndex + 1} 档 · {level.size}×{level.size}</p>
          <h2>找 {nextNumber ? `数字 ${nextNumber}` : '终点'}</h2>
        </div>
        <p className={styles.hud} role="timer" aria-label="剩余时间">
          剩余 <strong>{formatClock(config.timeLimitSec * 1000 - elapsedMs)}</strong>
          <span>数字 {step}/{activeRound.path.length}</span>
          <span>回退 {backtracks}</span>
        </p>
      </div>

      <div ref={wrapRef} className={styles.mazeWrap} data-motion={motionEnabled ? 'on' : 'off'}>
        <div
          className={styles.maze}
          style={{ gridTemplateColumns: `repeat(${activeRound.maze.cols}, 48px)` }}
          role="group"
          aria-label={`${activeRound.maze.cols} 乘 ${activeRound.maze.rows} 数字迷宫，当前数字 ${step}`}
          data-number-cols={activeRound.maze.cols}
          data-number-step={step}
          data-number-current={current}
          data-number-next={nextCell ?? -1}
          data-number-backtracks={backtracks}
          data-number-misses={misses}
          data-number-seed={activeRound.seed}
        >
          {activeRound.maze.cells.map(cell => {
            const isCurrent = cell.index === current;
            const value = activeRound.numbers[cell.index] ?? activeRound.decoys[cell.index] ?? 0;
            const onPath = activeRound.numbers[cell.index] !== undefined;
            const isNext = cell.index === nextCell;
            const isWrong = wrongCell === cell.index;
            const isGoal = cell.index === activeRound.goal;
            return <button
              key={cell.index}
              type="button"
              className={styles.numberCell}
              data-maze-cell={cell.index}
              data-walls={wallKey(cell.walls)}
              data-number-value={value}
              data-number-on-path={onPath || undefined}
              data-number-next={isNext || undefined}
              data-number-current={isCurrent || undefined}
              data-number-visited={visited.has(cell.index) || undefined}
              data-number-wrong={isWrong || undefined}
              data-number-goal={isGoal || undefined}
              style={wallStyle(cell.walls)}
              aria-label={`第 ${cell.y + 1} 行第 ${cell.x + 1} 列，数字 ${value}${isCurrent ? '，你在这里' : ''}${isNext ? '，下一个目标' : ''}`}
              onClick={() => moveRef.current(cell.index)}
            >
              <span className={styles.numberValue}>{value || ''}</span>
              {isCurrent && <span className={styles.numberActor}>🐰</span>}
              {isGoal && !isCurrent && <span className={styles.numberGoal}>🏁</span>}
            </button>;
          })}
        </div>
      </div>

      <p className={styles.feedback} role="status" aria-live="polite">
        {feedback || `下一个要走到数字 ${nextNumber ?? '终点'}，走错会自动退回。`}
      </p>
      <div className={styles.actions}>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => finish('exit')}>中途退出</ActionLink>
      </div>
    </section>}

    {phase === 'result' && result && <section
      className={styles.result}
      aria-label="数字迷宫结果"
      data-completed={result.completed}
      data-step={result.step}
      data-numbers={result.numbers}
      data-backtracks={result.backtracks}
      data-misses={result.misses}
      data-elapsed={Math.round(result.elapsedMs / 1000)}
      data-score={numberMazeScore(result.elapsedMs, result.backtracks)}
      data-accuracy={numberMazeAccuracy(result.step - 1, result.backtracks, result.numbers)}
    >
      <p className={styles.eyebrow}>{result.completed ? '按序走完' : '时间到'}</p>
      <h1>{result.completed ? '数字全走对啦！' : '这次先走到这里'}</h1>
      <p className={styles.lead}>
        {result.completed
          ? '一边记下一个数字，一边找通道，你的路线计划越来越稳了。'
          : `这次走到数字 ${result.step}。下次先看看下一个数字在哪个方向，再决定走哪条通道。`}
      </p>
      <dl className={styles.stats}>
        <div><dt>用时</dt><dd>{(result.elapsedMs / 1000).toFixed(1)} 秒</dd></div>
        <div><dt>数字</dt><dd>{result.step}/{result.numbers}</dd></div>
        <div><dt>回退</dt><dd>{result.backtracks} 次</dd></div>
        <div><dt>点错</dt><dd>{result.misses} 次</dd></div>
        <div><dt>成绩</dt><dd>{numberMazeScore(result.elapsedMs, result.backtracks)}</dd></div>
      </dl>
      <p className={styles.note}>成绩口径：用时加回退次数。走错数字会自动退回上一个数字，不会扣掉已走过的数字。</p>
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>再走一次</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
