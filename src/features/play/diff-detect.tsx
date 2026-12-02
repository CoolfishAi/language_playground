'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ExerciseProgress, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import {
  accuracyDiff, adaptDiffLevel, createDiffPuzzle, DIFF_DETECT_CONFIG,
  initDiffTelemetry, parseDiffDetectConfig, pushDiffTelemetry, readDiffRecord,
  saveDiffTelemetry, scoreDiff,
  type DiffCell, type DiffDetectConfig, type DiffTelemetryEvent,
} from './diff-detect-logic';
import styles from './diff-detect.module.css';

type Phase = 'intro' | 'playing' | 'result';

const shapeStyle = (cell: DiffCell): React.CSSProperties => ({
  background: cell.empty ? 'transparent' : cell.color,
  transform: cell.flip ? 'scaleX(-1)' : undefined,
});

function VectorTile({ cell }: { cell: DiffCell }): React.JSX.Element {
  return <span className={styles.tile} data-shape={cell.shape} data-empty={cell.empty || undefined} style={shapeStyle(cell)} aria-hidden="true" />;
}

export function DiffDetectGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<DiffDetectConfig>(DIFF_DETECT_CONFIG);
  const [levelIndex, setLevelIndex] = useState(config.startLevel);
  const [phase, setPhase] = useState<Phase>('intro');
  const [answers, setAnswers] = useState<number[]>([]);
  const [left, setLeft] = useState<DiffCell[]>([]);
  const [right, setRight] = useState<DiffCell[]>([]);
  const [found, setFound] = useState<number[]>([]);
  const [misses, setMisses] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [message, setMessage] = useState('');
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [shakeIndex, setShakeIndex] = useState<number | null>(null);
  const startRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);
  const finishedRef = useRef(false);
  const hitsRef = useRef(0);
  const missesRef = useRef(0);
  const foundRef = useRef<number[]>([]);
  const answersRef = useRef<number[]>([]);
  const finishRef = useRef<(type: 'end' | 'exit') => void>(() => {});

  const level = config.levels[levelIndex] ?? config.levels[0];
  const total = answers.length;
  const currentElapsed = (): number => startRef.current === null ? 0 : Math.max(0, Date.now() - startRef.current);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initDiffTelemetry();
      const parsed = parseDiffDetectConfig(window.location.search);
      const recent = readDiffRecord().recentAccuracy;
      const adjusted = adaptDiffLevel(recent, parsed.startLevel, parsed.levels.length);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      const levelSize = parsed.levels[adjusted] ?? parsed.levels[0];
      if (adjusted !== parsed.startLevel) {
        const type: DiffTelemetryEvent['type'] = adjusted > parsed.startLevel ? 'level_up' : 'level_down';
        pushDiffTelemetry({
          type, timestamp: new Date().toISOString(),
          accuracy: recent[recent.length - 1] ?? 0, elapsedMs: 0, misses: 0,
          rows: levelSize.rows, cols: levelSize.cols, found: 0, total: levelSize.diffs,
        });
        setMessage(adjusted > parsed.startLevel
          ? '上一局眼睛很尖，这次差异更多、更隐蔽啦！'
          : '这次差异少一点，慢慢找。');
      } else {
        setMessage('左图是原图，右图藏着几处不同。找到就点它，所有不同都找到就过关。');
      }
    });
    void runtime.getRepository().readSettings().then(settings => { if (active) setMotionEnabled(settings.motionEnabled); }).catch(() => {});
    return () => { active = false; };
  }, [runtime]);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
  }, []);

  const finish = useCallback((type: 'end' | 'exit'): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (timerRef.current !== null) { window.clearInterval(timerRef.current); timerRef.current = null; }
    const elapsed = Math.round(currentElapsed());
    const tally = { found: hitsRef.current, total: answersRef.current.length, misses: missesRef.current };
    const event: DiffTelemetryEvent = {
      type, timestamp: new Date().toISOString(), accuracy: accuracyDiff(tally),
      elapsedMs: elapsed, misses: missesRef.current,
      rows: level.rows, cols: level.cols, found: tally.found, total: tally.total,
    };
    pushDiffTelemetry(event);
    saveDiffTelemetry(event);
    setElapsedMs(elapsed);
    if (type === 'end') setPhase('result');
  }, [level.rows, level.cols]);

  useEffect(() => { finishRef.current = finish; }, [finish]);

  const start = (): void => {
    finishedRef.current = false;
    const next = config.levels[levelIndex] ?? config.levels[0];
    const puzzle = createDiffPuzzle(next);
    hitsRef.current = 0;
    missesRef.current = 0;
    foundRef.current = [];
    answersRef.current = puzzle.diffs;
    setAnswers(puzzle.diffs);
    setLeft(puzzle.left);
    setRight(puzzle.right);
    setFound([]); setMisses(0); setElapsedMs(0); setShakeIndex(null);
    setPhase('playing');
    setMessage(`右图藏着 ${puzzle.diffs.length} 处不同，找到就点它。点错不扣时间。`);
    startRef.current = Date.now();
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      if (startRef.current === null) return;
      const elapsed = currentElapsed();
      setElapsedMs(elapsed);
      if (config.timeLimitSec > 0 && elapsed >= config.timeLimitSec * 1000) finishRef.current('end');
    }, 200);
    pushDiffTelemetry({
      type: 'start', timestamp: new Date().toISOString(), accuracy: 1,
      elapsedMs: 0, misses: 0, rows: next.rows, cols: next.cols, found: 0, total: puzzle.diffs.length,
    });
  };

  const tapRight = (index: number): void => {
    if (phase !== 'playing' || finishedRef.current) return;
    if (foundRef.current.includes(index)) return;
    if (answersRef.current.includes(index)) {
      const nextFound = [...foundRef.current, index];
      foundRef.current = nextFound;
      hitsRef.current = nextFound.length;
      setFound(nextFound);
      setMessage(`找到一处！还差 ${answersRef.current.length - nextFound.length} 处。`);
      if (nextFound.length === answersRef.current.length) {
        setMessage('所有不同都找到啦，眼睛真尖！');
        finish('end');
      }
      return;
    }
    const nextMisses = missesRef.current + 1;
    missesRef.current = nextMisses;
    setMisses(nextMisses);
    setShakeIndex(index);
    if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
    shakeTimerRef.current = window.setTimeout(() => { setShakeIndex(null); }, config.shakeMs);
    setMessage('这里是一样的，再仔细看看。');
  };

  const gridStyle = { gridTemplateColumns: `repeat(${level.cols}, minmax(0, 1fr))` };

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.intro}>
      <p className={styles.eyebrow}>专注力选题 A6 · 视觉辨别</p>
      <h1>找不同 · 像素侦探</h1>
      <p className={styles.lead}>左边是原图，右边藏着几处不一样。只要发现不同，就点右边那格；点错不扣时间。</p>
      <div className={styles.introPair} aria-hidden="true">
        <div className={styles.miniGrid}>
          {[0, 1, 2, 3].map(i => <span key={i} className={styles.miniTile} data-shape={i % 2 ? 'star' : 'circle'} />)}
        </div>
        <span className={styles.introArrow}>→</span>
        <div className={styles.miniGrid}>
          {[0, 1, 2, 3].map(i => <span key={i} className={styles.miniTile} data-shape={i === 1 ? 'square' : i % 2 ? 'star' : 'circle'} />)}
        </div>
      </div>
      <p className={styles.note}>默认第 {levelIndex + 1} 关、{level.diffs} 处不同、限时 {config.timeLimitSec || '∞'} 秒。点过的格子会打勾。</p>
      {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
      <ChildButton variant="primary" onClick={start}>开始找不同</ChildButton>
    </section>}

    {phase === 'playing' && <section className={styles.board} aria-label="找不同游戏" data-motion={motionEnabled ? 'on' : 'off'}>
      <div className={styles.boardHead}>
        <p className={styles.boardTitle}>第 {levelIndex + 1} 关 · {level.rows}×{level.cols} · {answers.length} 处不同</p>
        <p className={styles.meta}>用时 <strong>{(elapsedMs / 1000).toFixed(1)} 秒</strong> · 点错 {misses} 次</p>
      </div>
      <ExerciseProgress current={found.length} total={total} label="已找到" />
      <div className={styles.pair}>
        <div className={styles.imageCol}>
          <p className={styles.imageLabel}>原图</p>
          <div className={styles.grid} style={gridStyle} role="group" aria-label="原始图形">
            {left.map(cell => <div key={cell.id} className={styles.cellWrap}><VectorTile cell={cell} /></div>)}
          </div>
        </div>
        <div className={styles.imageCol}>
          <p className={styles.imageLabel}>找不同（点击这里）</p>
          <div className={styles.grid} style={gridStyle} role="group" aria-label="有差异的图形" data-answer={answers.join(',')}>
            {right.map((cell, index) => {
              const isFound = found.includes(index);
              return <button
                key={cell.id}
                type="button"
                className={styles.cellWrap}
                data-index={index}
                data-found={isFound || undefined}
                data-shake={shakeIndex === index || undefined}
                aria-label={`第 ${Math.floor(index / level.cols) + 1} 行第 ${index % level.cols + 1} 列${isFound ? '，已找到' : ''}`}
                aria-pressed={isFound}
                onClick={() => { tapRight(index); }}
              >
                <VectorTile cell={cell} />
                {isFound && <span className={styles.star} aria-hidden="true">★</span>}
              </button>;
            })}
          </div>
        </div>
      </div>
      <p className={styles.status} role="status" aria-live="polite">{message}</p>
      <div className={styles.actions}>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => { finish('exit'); }}>中途退出</ActionLink>
      </div>
    </section>}

    {phase === 'result' && <section className={styles.result} aria-label="找不同完成结果">
      <p className={styles.eyebrow}>芽芽为你鼓掌</p>
      <h1>找完啦！</h1>
      <p className={styles.lead}>你在两幅图里找出了所有不同之处。</p>
      <dl className={styles.stats}>
        <div><dt>用时</dt><dd>{(elapsedMs / 1000).toFixed(1)} 秒</dd></div>
        <div><dt>找出</dt><dd>{scoreDiff({ found: found.length, total: answers.length, misses })}</dd></div>
        <div><dt>点错</dt><dd>{misses} 次</dd></div>
        <div><dt>关数</dt><dd>{levelIndex + 1}</dd></div>
      </dl>
      <p className={styles.note}>成绩是找出差异数除以总数，全部找到就是满分。点错不扣时间。</p>
      <div className={styles.actions}>
        <ChildButton variant="primary" onClick={start}>再玩一次</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
