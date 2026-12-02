'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import {
  TREASURE_MAZE_CONFIG, adaptTreasureMazeLevel, buildTreasureMazeRound,
  initTreasureMazeTelemetry, makeTreasureMazeEvent, parseTreasureMazeConfig,
  pushTreasureMazeTelemetry, readTreasureMazeRecord, saveTreasureMazeTelemetry,
  treasureAccuracy, treasureScore,
  type TreasureMazeConfig, type TreasureMazeRound, type TreasureMazeTelemetryEvent,
} from './treasure-maze-logic';
import { collectRoute, dailySeed, openNeighbors, type Maze } from './maze-logic';
import styles from './maze-game.module.css';

type Phase = 'intro' | 'playing' | 'result';

interface ResultState {
  collected: number;
  moves: number;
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

function MazePreview(): React.JSX.Element {
  return <svg className={styles.previewSvg} viewBox="0 0 220 140" aria-hidden="true">
    <rect x="4" y="4" width="212" height="132" rx="12" fill="#f4fbf7" stroke="#3f6d5c" strokeWidth="3" />
    {[0, 1, 2, 3, 4, 5].map(index => <g key={index}>
      <path d={`M${30 + index * 32} 4 V${index % 2 ? 72 : 40}`} stroke="#3f6d5c" strokeWidth={index === 2 ? 0 : 3} />
      <path d={`M${46 + index * 32} 136 V${index % 2 ? 100 : 62}`} stroke="#3f6d5c" strokeWidth={index === 3 ? 0 : 3} />
      <path d={`M4 ${22 + index * 24} H${index % 2 ? 92 : 140}`} stroke="#3f6d5c" strokeWidth={index === 4 ? 0 : 3} />
      <path d={`M216 ${22 + index * 24} H${index % 2 ? 120 : 74}`} stroke="#3f6d5c" strokeWidth={index === 2 ? 0 : 3} />
    </g>)}
    <circle cx="24" cy="24" r="9" fill="#ffe082" />
    <text x="24" y="28" textAnchor="middle" fontSize="11">🐰</text>
    <text x="120" y="78" textAnchor="middle" fontSize="14">💎</text>
    <text x="120" y="112" textAnchor="middle" fontSize="14">💎</text>
    <text x="198" y="120" textAnchor="middle" fontSize="14">🏁</text>
  </svg>;
}

export function TreasureMazeGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<TreasureMazeConfig>(TREASURE_MAZE_CONFIG);
  const [levelIndex, setLevelIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [round, setRound] = useState<TreasureMazeRound | null>(null);
  const [current, setCurrent] = useState(0);
  const [visited, setVisited] = useState<Set<number>>(new Set());
  const [collected, setCollected] = useState<Set<number>>(new Set());
  const [elapsedMs, setElapsedMs] = useState(0);
  const [moves, setMoves] = useState(0);
  const [misses, setMisses] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [message, setMessage] = useState('');
  const [celebrating, setCelebrating] = useState(false);
  const [result, setResult] = useState<ResultState | null>(null);
  const [motionEnabled, setMotionEnabled] = useState(true);

  const configRef = useRef<TreasureMazeConfig>(TREASURE_MAZE_CONFIG);
  const levelIndexRef = useRef(0);
  const roundRef = useRef<TreasureMazeRound | null>(null);
  const currentRef = useRef(0);
  const visitedRef = useRef<Set<number>>(new Set());
  const collectedRef = useRef<Set<number>>(new Set());
  const movesRef = useRef(0);
  const missesRef = useRef(0);
  const startedAtRef = useRef<number | null>(null);
  const tickRef = useRef<number | null>(null);
  const autoTimersRef = useRef<number[]>([]);
  const finishedRef = useRef(false);
  const finishRef = useRef<(type: 'end' | 'exit') => void>(() => {});
  const moveRef = useRef<(target: number) => void>(() => {});
  const wrapRef = useRef<HTMLDivElement>(null);
  const roundNoRef = useRef(0);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initTreasureMazeTelemetry();
      const parsed = parseTreasureMazeConfig(window.location.search);
      configRef.current = parsed;
      const recent = readTreasureMazeRecord().recentAccuracy;
      const adjusted = adaptTreasureMazeLevel(recent, parsed.startLevel, parsed.levels.length);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      levelIndexRef.current = adjusted;
      if (adjusted !== parsed.startLevel) {
        const type: TreasureMazeTelemetryEvent['type'] = adjusted > parsed.startLevel ? 'level_up' : 'level_down';
        pushTreasureMazeTelemetry(makeTreasureMazeEvent({
          type, config: parsed, levelIndex: adjusted, treasures: 0,
          totalTreasures: parsed.levels[adjusted].treasures, moves: 0, misses: 0,
          accuracy: recent[recent.length - 1] ?? 1,
        }));
        if (adjusted > parsed.startLevel) setCelebrating(true);
        setMessage(adjusted > parsed.startLevel
          ? '上一局找宝准！这次迷宫更大，宝物也更多。'
          : '这次迷宫小一点，先熟悉怎么走通道。');
      } else {
        setMessage('从左上角出发，找齐宝物，再走到右下角的旗子。');
      }
    });
    void runtime.getRepository().readSettings()
      .then(settings => { if (active) setMotionEnabled(settings.motionEnabled); })
      .catch(() => {});
    return () => { active = false; };
  }, [runtime]);

  const clearTimers = useCallback((): void => {
    if (tickRef.current !== null) { window.clearInterval(tickRef.current); tickRef.current = null; }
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
    const activeRound = roundRef.current;
    const elapsed = startedAtRef.current === null ? 0 : Date.now() - startedAtRef.current;
    const collectedCount = collectedRef.current.size;
    const total = activeRound?.treasures.length ?? 0;
    const event = makeTreasureMazeEvent({
      type,
      config: configRef.current,
      levelIndex: levelIndexRef.current,
      treasures: collectedCount,
      totalTreasures: total,
      moves: movesRef.current,
      misses: missesRef.current,
      elapsedMs: elapsed,
    });
    pushTreasureMazeTelemetry(event);
    saveTreasureMazeTelemetry(event);
    setElapsedMs(elapsed);
    if (type === 'end') {
      setResult({
        collected: collectedCount,
        moves: movesRef.current,
        misses: missesRef.current,
        elapsedMs: elapsed,
        completed: activeRound ? collectedCount >= total : false,
      });
      setPhase('result');
    }
  }, [clearTimers]);
  useEffect(() => { finishRef.current = finish; }, [finish]);

  const moveTo = useCallback((target: number): void => {
    const activeRound = roundRef.current;
    if (!activeRound || finishedRef.current || phase === 'result') return;
    const maze = activeRound.maze;
    if (target === currentRef.current) return;
    if (!openNeighbors(maze, currentRef.current).includes(target)) {
      missesRef.current += 1;
      setMisses(missesRef.current);
      setFeedback('这里没有通道，只能沿着开口的格子走。');
      return;
    }
    const total = activeRound.treasures.length;
    if (target === maze.end && collectedRef.current.size < total) {
      setFeedback(`出口到啦，但还差 ${total - collectedRef.current.size} 个宝物。`);
      return;
    }
    currentRef.current = target;
    movesRef.current += 1;
    setCurrent(target);
    setMoves(movesRef.current);
    const nextVisited = new Set(visitedRef.current);
    nextVisited.add(target);
    visitedRef.current = nextVisited;
    setVisited(nextVisited);
    if (activeRound.treasures.includes(target) && !collectedRef.current.has(target)) {
      const nextCollected = new Set(collectedRef.current);
      nextCollected.add(target);
      collectedRef.current = nextCollected;
      setCollected(nextCollected);
      setFeedback(`找到第 ${nextCollected.size} 个宝物！`);
    } else {
      setFeedback('');
    }
    keepCellVisible(target);
    if (target === maze.end && collectedRef.current.size >= total) {
      window.setTimeout(() => finishRef.current('end'), 220);
    }
  }, [keepCellVisible, phase]);
  useEffect(() => { moveRef.current = moveTo; }, [moveTo]);

  const start = (): void => {
    const activeConfig = configRef.current;
    const activeLevel = activeConfig.levels[levelIndexRef.current] ?? activeConfig.levels[0];
    const seed = activeConfig.seed ?? dailySeed();
    roundNoRef.current += 1;
    const nextRound = buildTreasureMazeRound(activeLevel, seed);
    roundRef.current = nextRound;
    currentRef.current = nextRound.maze.start;
    visitedRef.current = new Set([nextRound.maze.start]);
    collectedRef.current = new Set();
    movesRef.current = 0;
    missesRef.current = 0;
    finishedRef.current = false;
    startedAtRef.current = Date.now();
    setRound(nextRound);
    setCurrent(nextRound.maze.start);
    setVisited(new Set([nextRound.maze.start]));
    setCollected(new Set());
    setMoves(0);
    setMisses(0);
    setElapsedMs(0);
    setFeedback('从左上角的兔子出发，找齐宝物再走到旗子。');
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
    pushTreasureMazeTelemetry(makeTreasureMazeEvent({
      type: 'start', config: activeConfig, levelIndex: levelIndexRef.current,
      treasures: 0, totalTreasures: activeLevel.treasures, moves: 0, misses: 0,
    }));
    if (activeConfig.autosolve) {
      const route = collectRoute(nextRound.maze, nextRound.treasures);
      route.slice(1).forEach((cell, index) => {
        autoTimersRef.current.push(window.setTimeout(() => {
          moveRef.current(cell);
        }, 80 + index * 60));
      });
    }
    window.setTimeout(() => keepCellVisible(nextRound.maze.start), 40);
  };

  const level = config.levels[levelIndex] ?? config.levels[0];
  const previewSeed = config.seed ?? dailySeed();
  const activeRound = round;

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.intro}>
      <p className={styles.eyebrow}>专注力选题 F2 · 计划与视觉扫描</p>
      <h1>迷宫寻宝</h1>
      <p className={styles.lead}>从左上角的入口出发，把藏在岔路里的宝物都找齐，再走到右下角的出口。同一天，大家拿到的迷宫是一样的。</p>
      <div className={styles.preview}><MazePreview /></div>
      <ol className={styles.rules}>
        <li>点相邻的格子移动，只能走没有墙挡住的通道。</li>
        <li><strong>宝物不在最短的路上</strong>，要绕进岔路才能找到，一共 {level.treasures} 个。</li>
        <li>找齐宝物后再走到旗子才算完成；走到出口时宝物没齐，会提醒还差几个。</li>
        <li>成绩 = 用时 + 收集宝物数，限时 {config.timeLimitSec} 秒。今日迷宫编号 {previewSeed}。</li>
      </ol>
      {celebrating && <p className={styles.celebration}>升级啦！迷宫更大，宝物更多 ✨</p>}
      {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>出发寻宝</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}

    {phase === 'playing' && activeRound && <section className={styles.stage} aria-label="迷宫寻宝游戏">
      <div className={styles.stageHead}>
        <div>
          <p className={styles.eyebrow}>第 {levelIndex + 1} 档 · {level.size}×{level.size}</p>
          <h2>找齐宝物，再走到旗子</h2>
        </div>
        <p className={styles.hud} role="timer" aria-label="剩余时间">
          剩余 <strong>{formatClock(config.timeLimitSec * 1000 - elapsedMs)}</strong>
          <span>宝物 {collected.size}/{activeRound.treasures.length}</span>
          <span>步数 {moves}</span>
        </p>
      </div>

      <div
        ref={wrapRef}
        className={styles.mazeWrap}
        data-motion={motionEnabled ? 'on' : 'off'}
      >
        <div
          className={styles.maze}
          style={{ gridTemplateColumns: `repeat(${activeRound.maze.cols}, 48px)` }}
          role="group"
          aria-label={`${activeRound.maze.cols} 乘 ${activeRound.maze.rows} 迷宫，当前在第 ${activeRound.maze.cells[current].y + 1} 行第 ${activeRound.maze.cells[current].x + 1} 列`}
          data-maze-collected={collected.size}
          data-maze-total={activeRound.treasures.length}
          data-maze-moves={moves}
          data-maze-misses={misses}
          data-maze-current={current}
          data-maze-seed={activeRound.seed}
        >
          {activeRound.maze.cells.map(cell => {
            const isCurrent = cell.index === current;
            const isTreasure = activeRound.treasures.includes(cell.index);
            const isCollected = collected.has(cell.index);
            const isVisited = visited.has(cell.index);
            const isEnd = cell.index === activeRound.maze.end;
            const isStart = cell.index === activeRound.maze.start;
            return <button
              key={cell.index}
              type="button"
              className={styles.cell}
              data-maze-cell={cell.index}
              data-visited={isVisited || undefined}
              data-current={isCurrent || undefined}
              data-treasure={isTreasure ? (isCollected ? 'taken' : 'here') : undefined}
              data-start={isStart || undefined}
              data-exit={isEnd || undefined}
              style={wallStyle(cell.walls)}
              aria-label={`第 ${cell.y + 1} 行第 ${cell.x + 1} 列${isCurrent ? '，你在这里' : ''}${isTreasure && !isCollected ? '，有宝物' : ''}${isEnd ? '，出口' : ''}`}
              onClick={() => moveRef.current(cell.index)}
            >
              {isCurrent && <span className={styles.actor}>🐰</span>}
              {!isCurrent && isStart && <span className={styles.startMark}>入口</span>}
              {isTreasure && !isCollected && <span className={styles.treasure}>💎</span>}
              {isEnd && !isCurrent && <span className={styles.exitMark}>🏁</span>}
              {isCurrent && isEnd && <span className={styles.exitMark}>🏁</span>}
            </button>;
          })}
        </div>
      </div>

      <p className={styles.feedback} role="status" aria-live="polite">
        {feedback || '点相邻的格子移动；宝物藏在岔路里，出口在右下角。'}
      </p>
      <div className={styles.actions}>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => finish('exit')}>中途退出</ActionLink>
      </div>
    </section>}

    {phase === 'result' && result && <section
      className={styles.result}
      aria-label="迷宫寻宝结果"
      data-completed={result.completed}
      data-collected={result.collected}
      data-total={activeRound?.treasures.length ?? level.treasures}
      data-moves={result.moves}
      data-misses={result.misses}
      data-elapsed={Math.round(result.elapsedMs / 1000)}
      data-score={treasureScore(result.elapsedMs, result.collected)}
      data-accuracy={treasureAccuracy(result.collected, activeRound?.treasures.length ?? 1)}
    >
      <p className={styles.eyebrow}>{result.completed ? '寻宝完成' : '时间到'}</p>
      <h1>{result.completed ? '宝物都找到啦！' : '这次先走到这里'}</h1>
      <p className={styles.lead}>
        {result.completed
          ? '绕进岔路找宝物，再记住回到出口的路，你的小地图越来越清楚了。'
          : `这次找到 ${result.collected} 个宝物。下次先记住走过的岔路，再决定从哪里绕回去。`}
      </p>
      <dl className={styles.stats}>
        <div><dt>用时</dt><dd>{(result.elapsedMs / 1000).toFixed(1)} 秒</dd></div>
        <div><dt>宝物</dt><dd>{result.collected}/{activeRound?.treasures.length ?? level.treasures} 个</dd></div>
        <div><dt>步数</dt><dd>{result.moves} 步</dd></div>
        <div><dt>走错</dt><dd>{result.misses} 次</dd></div>
        <div><dt>成绩</dt><dd>{treasureScore(result.elapsedMs, result.collected)}</dd></div>
      </dl>
      <p className={styles.note}>成绩口径：用时加宝物数。迷宫使用每日种子生成，同一天所有人的地图相同。</p>
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>再走一次</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
