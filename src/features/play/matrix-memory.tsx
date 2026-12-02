'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import {
  MATRIX_CONFIG, accuracyMatrix, adaptMatrixLevel, createMatrixBoard,
  createMemoryPattern, describeMatrix, emptyMatrixTally, initMatrixTelemetry,
  judgeMatrixInput, makeMatrixEvent, parseMatrixConfig, presentationMs,
  pushMatrixTelemetry, readMatrixRecord, resolveMatrixLayer, saveMatrixTelemetry,
  scoreMatrix, type MatrixCell, type MatrixConfig, type MatrixTelemetryEvent, type MatrixTally,
} from './matrix-memory-logic';
import styles from './matrix-memory.module.css';

type Phase = 'intro' | 'playing' | 'result';
type SubPhase = 'show' | 'input' | 'feedback';

const encouragement = (tally: MatrixTally): string => {
  if (tally.breadth >= 7) return '记住这么多个格子，你的小脑袋真厉害！';
  if (tally.breadth >= 5) return '一层一层往上走，记得越来越牢啦！';
  if (tally.passed >= 2) return '已经能记住好几个格子，继续加油！';
  return '别着急，先看亮起来的格子，再一个个点回去。';
};

export function MatrixMemoryGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<MatrixConfig>(MATRIX_CONFIG);
  const [levelIndex, setLevelIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [subphase, setSubphase] = useState<SubPhase>('show');
  const [board, setBoard] = useState<MatrixCell[]>([]);
  const [solution, setSolution] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [wrongId, setWrongId] = useState('');
  const [tally, setTally] = useState<MatrixTally>(emptyMatrixTally());
  const [elapsedMs, setElapsedMs] = useState(0);
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState('');
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [celebrating, setCelebrating] = useState(false);

  const boardRef = useRef<MatrixCell[]>([]);
  const solutionRef = useRef<string[]>([]);
  const selectedRef = useRef<string[]>([]);
  const tallyRef = useRef<MatrixTally>(emptyMatrixTally());
  const configRef = useRef<MatrixConfig>(MATRIX_CONFIG);
  const levelIndexRef = useRef(0);
  const subphaseRef = useRef<SubPhase>('show');
  const startRef = useRef<number | null>(null);
  const tickRef = useRef<number | null>(null);
  const layerTimerRef = useRef<number | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const autoTimersRef = useRef<number[]>([]);
  const finishedRef = useRef(false);
  const finishRef = useRef<(type: 'end' | 'exit') => void>(() => {});
  const beginLayerRef = useRef<() => void>(() => {});

  const level = config.levels[levelIndex] ?? config.levels[0];

  const clearLayerTimers = useCallback((): void => {
    if (layerTimerRef.current !== null) window.clearTimeout(layerTimerRef.current);
    if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
    for (const timer of autoTimersRef.current) window.clearTimeout(timer);
    layerTimerRef.current = null;
    feedbackTimerRef.current = null;
    autoTimersRef.current = [];
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initMatrixTelemetry();
      const parsed = parseMatrixConfig(window.location.search);
      configRef.current = parsed;
      const recent = readMatrixRecord().recentAccuracy;
      const adjusted = adaptMatrixLevel(recent, parsed.startLevel, parsed.levels.length);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      levelIndexRef.current = adjusted;
      if (adjusted !== parsed.startLevel) {
        const type: MatrixTelemetryEvent['type'] = adjusted > parsed.startLevel ? 'level_up' : 'level_down';
        pushMatrixTelemetry(makeMatrixEvent({
          type, config: parsed, levelIndex: adjusted,
          accuracy: recent[recent.length - 1] ?? 1,
        }));
        if (adjusted > parsed.startLevel) setCelebrating(true);
        setMessage(adjusted > parsed.startLevel
          ? '上一局记得准！这次格子更多、亮得更短。'
          : '这次少亮几个格子，慢慢看。');
      } else {
        setMessage('看清亮起来的格子，熄灭后按原来的位置点回去。');
      }
    });
    void runtime.getRepository().readSettings()
      .then(settings => { if (active) setMotionEnabled(settings.motionEnabled); })
      .catch(() => {});
    return () => { active = false; };
  }, [runtime]);

  useEffect(() => () => {
    if (tickRef.current !== null) window.clearInterval(tickRef.current);
    clearLayerTimers();
  }, [clearLayerTimers]);

  const finish = useCallback((type: 'end' | 'exit'): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (tickRef.current !== null) { window.clearInterval(tickRef.current); tickRef.current = null; }
    clearLayerTimers();
    const elapsed = Math.round(startRef.current === null ? 0 : Date.now() - startRef.current);
    const event = makeMatrixEvent({
      type, config: configRef.current, levelIndex: levelIndexRef.current,
      tally: tallyRef.current, elapsedMs: elapsed,
    });
    pushMatrixTelemetry(event);
    saveMatrixTelemetry(event);
    setTally(tallyRef.current);
    setElapsedMs(elapsed);
    if (type === 'end') setPhase('result');
  }, [clearLayerTimers]);
  useEffect(() => { finishRef.current = finish; }, [finish]);

  const resolveLayer = useCallback((success: boolean, wrongClick: boolean): void => {
    if (finishedRef.current || subphaseRef.current !== 'input') return;
    const activeConfig = configRef.current;
    const activeLevel = activeConfig.levels[levelIndexRef.current] ?? activeConfig.levels[0];
    const step = resolveMatrixLayer(
      tallyRef.current, levelIndexRef.current, activeConfig.levels.length,
      success, activeLevel.span, wrongClick,
    );
    tallyRef.current = step.tally;
    setTally(step.tally);
    levelIndexRef.current = step.nextIndex;
    setLevelIndex(step.nextIndex);
    subphaseRef.current = 'feedback';
    setSubphase('feedback');
    setFeedback(success
      ? step.promoted ? '全对！再往上走一层 ✨' : '全对！已经是最难的一档啦。'
      : step.demoted ? '点错啦，退回上一层再试试。' : '点错啦，再仔细看一遍。');
    feedbackTimerRef.current = window.setTimeout(() => { beginLayerRef.current(); }, 700);
  }, []);

  const beginLayer = useCallback((): void => {
    if (finishedRef.current) return;
    clearLayerTimers();
    const activeConfig = configRef.current;
    const activeIndex = levelIndexRef.current;
    const activeLevel = activeConfig.levels[activeIndex] ?? activeConfig.levels[0];
    const cells = createMatrixBoard(activeLevel.size);
    const lit = createMemoryPattern(cells, activeLevel.span);
    boardRef.current = cells;
    solutionRef.current = lit;
    selectedRef.current = [];
    setBoard(cells);
    setSolution(lit);
    setSelected([]);
    setWrongId('');
    setFeedback('');
    subphaseRef.current = 'show';
    setSubphase('show');
    layerTimerRef.current = window.setTimeout(() => {
      if (finishedRef.current) return;
      subphaseRef.current = 'input';
      setSubphase('input');
      if (activeConfig.wrongFirst) {
        const wrong = cells.find(cell => !lit.includes(cell.id));
        if (wrong) {
          selectedRef.current = [wrong.id];
          setSelected([wrong.id]);
          setWrongId(wrong.id);
          resolveLayer(false, true);
          return;
        }
      }
      if (activeConfig.autosolve) {
        lit.forEach((id, index) => {
          autoTimersRef.current.push(window.setTimeout(() => {
            if (finishedRef.current || subphaseRef.current !== 'input') return;
            selectedRef.current = [...selectedRef.current, id];
            setSelected(selectedRef.current);
            const judged = judgeMatrixInput(selectedRef.current, solutionRef.current);
            if (judged.complete) resolveLayer(true, false);
          }, index * 60));
        });
      }
    }, presentationMs(activeLevel));
  }, [clearLayerTimers, resolveLayer]);

  useEffect(() => { beginLayerRef.current = beginLayer; }, [beginLayer]);

  const start = (): void => {
    finishedRef.current = false;
    tallyRef.current = emptyMatrixTally();
    setTally(emptyMatrixTally());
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
    pushMatrixTelemetry(makeMatrixEvent({
      type: 'start', config: configRef.current, levelIndex: levelIndexRef.current, accuracy: 1,
    }));
    beginLayer();
  };

  const onCellClick = (id: string): void => {
    if (phase !== 'playing' || subphaseRef.current !== 'input' || finishedRef.current) return;
    if (!solutionRef.current.includes(id)) {
      selectedRef.current = [...selectedRef.current, id];
      setSelected(selectedRef.current);
      setWrongId(id);
      resolveLayer(false, true);
      return;
    }
    if (selectedRef.current.includes(id)) return;
    selectedRef.current = [...selectedRef.current, id];
    setSelected(selectedRef.current);
    const judged = judgeMatrixInput(selectedRef.current, solutionRef.current);
    if (judged.complete) resolveLayer(true, false);
  };

  const columns = level.size;

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.intro}>
      <p className={styles.eyebrow}>专注力选题 C1 · 视觉矩阵记忆</p>
      <h1>格子亮了·记忆矩阵</h1>
      <p className={styles.lead}>先看哪几个格子亮起来，灯灭以后再按原来的位置点回去。</p>
      <div className={styles.demo} aria-hidden="true">
        {[false, true, false, true, false, false, true, false, false].map((lit, index) =>
          <span key={index} data-lit={lit || undefined} />)}
      </div>
      <p className={styles.note}>从 3 个亮格开始，答对就多一格，点错就退回上一层。连续两层全对，记住的广度就记下来。</p>
      {celebrating && <p className={styles.celebration}>升级啦！这次更有挑战性 ✨</p>}
      {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>开始记格子</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}

    {phase === 'playing' && <section className={styles.boardCard} aria-label="记忆矩阵游戏">
      <div className={styles.boardHead}>
        <div>
          <p className={styles.eyebrow}>记忆矩阵 · 第 {levelIndex + 1} 层</p>
          <h2>{subphase === 'show' ? '仔细看，格子亮起来了' : subphase === 'input' ? '灯灭啦，按原来的位置点' : feedback}</h2>
        </div>
        <p className={styles.status}>广度 {tally.breadth} · 连对 {tally.streak}</p>
      </div>
      <div
        className={styles.stage}
        data-phase={subphase}
        data-level={levelIndex + 1}
        data-size={level.size}
        data-span={level.span}
        data-solution={solution.join(',')}
        data-breadth={tally.breadth}
        data-attempts={tally.attempts}
        data-passed={tally.passed}
        data-streak={tally.streak}
        data-elapsed={Math.round(elapsedMs / 1000)}
        data-motion={motionEnabled ? 'on' : 'off'}
        role="group"
        aria-label={`${level.size} 乘 ${level.size} 记忆格子`}
      >
        <div className={styles.grid} style={{ gridTemplateColumns: `repeat(${columns}, minmax(48px, 1fr))` }}>
          {board.map(cell => {
            const isLit = subphase === 'show' && solution.includes(cell.id);
            const isSelected = selected.includes(cell.id);
            const isWrong = wrongId === cell.id;
            const isCorrect = subphase === 'feedback' && solution.includes(cell.id);
            return <button
              key={cell.id}
              type="button"
              className={styles.cell}
              data-cell-id={cell.id}
              data-lit={isLit || undefined}
              data-selected={isSelected || undefined}
              data-wrong={isWrong || undefined}
              data-correct={isCorrect || undefined}
              aria-label={`第 ${cell.row + 1} 行第 ${cell.col + 1} 列${isLit ? '，亮着' : ''}${isSelected ? '，已选' : ''}`}
              aria-pressed={isSelected}
              disabled={subphase !== 'input'}
              onClick={() => onCellClick(cell.id)}
            />;
          })}
        </div>
      </div>
      <p className={styles.feedback} role="status" aria-live="polite">{subphase === 'show' ? '记住亮起来的位置…' : subphase === 'input' ? '现在点出来！' : feedback}</p>
      <div className={styles.actions}>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => { finish('exit'); }}>中途退出</ActionLink>
      </div>
    </section>}

    {phase === 'result' && <section
      className={styles.result}
      aria-label="记忆矩阵完成结果"
      data-accuracy={accuracyMatrix(tally)}
      data-breadth={tally.breadth}
      data-attempts={tally.attempts}
      data-passed={tally.passed}
      data-elapsed={elapsedMs}
      data-level={levelIndex + 1}
    >
      <p className={styles.eyebrow}>芽芽为你鼓掌</p>
      <h1>记得真牢！</h1>
      <p className={styles.lead}>{encouragement(tally)}</p>
      <dl className={styles.stats}>
        <div><dt>广度</dt><dd>{tally.breadth} 格</dd></div>
        <div><dt>正确率</dt><dd>{(accuracyMatrix(tally) * 100).toFixed(0)}%</dd></div>
        <div><dt>通关层数</dt><dd>{tally.passed}/{tally.attempts}</dd></div>
        <div><dt>点错</dt><dd>{tally.wrongClicks} 次</dd></div>
        <div><dt>综合成绩</dt><dd>{scoreMatrix(tally).toFixed(2)}</dd></div>
        <div><dt>用时</dt><dd>{(elapsedMs / 1000).toFixed(1)} 秒</dd></div>
      </dl>
      <p className={styles.note}>成绩口径：{describeMatrix(tally)}。浏览器计时，仅作趋势参考。</p>
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>再玩一次</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
