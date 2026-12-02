'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import { SortDragBoard, type SortBinSpec, type SortItemSpec } from './sort-drag';
import {
  adaptD4Level, averageD4Rt, buildD4Items, d4Accuracy, d4Bins, d4Score, describeD4,
  emptyD4Tally, initD4Telemetry, judgeD4, makeD4Event, parseD4Config, pushD4Telemetry,
  readD4Record, recordD4Result, saveD4Telemetry,
  type D4Config, type D4Item, type D4Tally,
} from './d4-logic';
import styles from './d4.module.css';

type Phase = 'intro' | 'playing' | 'result';

export function ClassifyGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<D4Config>(parseD4Config(''));
  const [levelIndex, setLevelIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [remaining, setRemaining] = useState<D4Item[]>([]);
  const [tally, setTally] = useState<D4Tally>(emptyD4Tally());
  const [elapsedMs, setElapsedMs] = useState(0);
  const [total, setTotal] = useState(0);
  const [message, setMessage] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [celebrating, setCelebrating] = useState(false);

  const configRef = useRef(config);
  const levelIndexRef = useRef(0);
  const remainingRef = useRef<D4Item[]>([]);
  const tallyRef = useRef<D4Tally>(emptyD4Tally());
  const totalRef = useRef(0);
  const startRef = useRef<number | null>(null);
  const attemptStartRef = useRef(0);
  const tickRef = useRef<number | null>(null);
  const autoTimerRef = useRef<number | null>(null);
  const finishedRef = useRef(false);
  const dropRef = useRef<(itemId: string, binId: string) => boolean>(() => false);
  const finishRef = useRef<(type: 'end' | 'exit') => void>(() => {});

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initD4Telemetry();
      const parsed = parseD4Config(window.location.search);
      configRef.current = parsed;
      const recent = readD4Record().recentAccuracy;
      const adjusted = adaptD4Level(recent, parsed.startLevel);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      levelIndexRef.current = adjusted;
      if (adjusted !== parsed.startLevel) {
        const type = adjusted > parsed.startLevel ? 'level_up' : 'level_down';
        pushD4Telemetry(makeD4Event({
          type, config: parsed, levelIndex: adjusted, tally: emptyD4Tally(), total: 0, elapsedMs: 0,
          accuracy: recent[recent.length - 1] ?? 1,
        }));
        if (adjusted > parsed.startLevel) setCelebrating(true);
        setMessage(adjusted > parsed.startLevel ? '上一局整理得又快又准，这次格子和物品都更多。' : '这次格子少一点，先练熟「一格一属性」。');
      } else {
        setMessage('每个格子只收一类东西，看清标签再拖进去。');
      }
    });
    void runtime.getRepository().readSettings()
      .then(settings => { if (active) setMotionEnabled(settings.motionEnabled); })
      .catch(() => {});
    return () => { active = false; };
  }, [runtime]);

  const clearTimers = useCallback((): void => {
    if (tickRef.current !== null) { window.clearInterval(tickRef.current); tickRef.current = null; }
    if (autoTimerRef.current !== null) { window.clearTimeout(autoTimerRef.current); autoTimerRef.current = null; }
  }, []);

  useEffect(() => () => { clearTimers(); }, [clearTimers]);

  const spec = config.levels[levelIndex] ?? config.levels[0];
  const bins: SortBinSpec[] = d4Bins(spec).map(bin => ({ id: bin.id, label: bin.label, sublabel: bin.sublabel }));
  const itemSpecs: SortItemSpec[] = remaining.map(item => ({
    id: String(item.id),
    label: item.name,
    content: <span className={styles.itemFace}><span aria-hidden="true">{item.emoji}</span><span className={styles.itemName}>{item.name}</span></span>,
  }));

  const finish = useCallback((type: 'end' | 'exit'): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearTimers();
    const elapsed = Math.round(startRef.current === null ? 0 : Date.now() - startRef.current);
    const event = makeD4Event({
      type, config: configRef.current, levelIndex: levelIndexRef.current,
      tally: tallyRef.current, total: totalRef.current, elapsedMs: elapsed,
    });
    pushD4Telemetry(event);
    saveD4Telemetry(event);
    setTally(tallyRef.current);
    setElapsedMs(elapsed);
    if (type === 'end') setPhase('result');
  }, [clearTimers]);
  useEffect(() => { finishRef.current = finish; }, [finish]);

  const scheduleAuto = useCallback((): void => {
    if (!configRef.current.autosolve) return;
    if (autoTimerRef.current !== null) window.clearTimeout(autoTimerRef.current);
    autoTimerRef.current = window.setTimeout(() => {
      const head = remainingRef.current[0];
      if (head) dropRef.current(String(head.id), head.binId);
    }, 140);
  }, []);

  const drop = useCallback((itemId: string, binId: string): boolean => {
    if (finishedRef.current) return false;
    const item = remainingRef.current.find(candidate => String(candidate.id) === itemId);
    if (!item) return false;
    const rtMs = Math.max(0, performance.now() - attemptStartRef.current);
    const correct = judgeD4(item, binId);
    const nextTally = recordD4Result(tallyRef.current, correct, rtMs);
    tallyRef.current = nextTally;
    setTally(nextTally);
    setSelected(null);
    if (!correct) {
      attemptStartRef.current = performance.now();
      return false;
    }
    const next = remainingRef.current.filter(candidate => candidate.id !== item.id);
    remainingRef.current = next;
    setRemaining(next);
    attemptStartRef.current = performance.now();
    if (next.length === 0) {
      finishRef.current('end');
      return true;
    }
    scheduleAuto();
    return true;
  }, [scheduleAuto]);
  useEffect(() => { dropRef.current = drop; }, [drop]);

  const start = (): void => {
    finishedRef.current = false;
    const activeSpec = configRef.current.levels[levelIndexRef.current] ?? configRef.current.levels[0];
    const built = buildD4Items(activeSpec);
    remainingRef.current = built;
    tallyRef.current = emptyD4Tally();
    totalRef.current = built.length;
    setRemaining(built);
    setTally(emptyD4Tally());
    setTotal(built.length);
    setElapsedMs(0);
    setSelected(null);
    startRef.current = Date.now();
    attemptStartRef.current = performance.now();
    setPhase('playing');
    pushD4Telemetry(makeD4Event({
      type: 'start', config: configRef.current, levelIndex: levelIndexRef.current,
      tally: emptyD4Tally(), total: built.length, elapsedMs: 0, accuracy: 1,
    }));
    if (tickRef.current !== null) window.clearInterval(tickRef.current);
    tickRef.current = window.setInterval(() => {
      if (startRef.current === null) return;
      const elapsed = Date.now() - startRef.current;
      setElapsedMs(elapsed);
      if (elapsed >= configRef.current.timeLimitSec * 1000) finishRef.current('end');
    }, 200);
    scheduleAuto();
  };

  const accuracy = d4Accuracy(tally, total);
  const averageRt = averageD4Rt(tally);
  const score = d4Score(tally, total);
  const timerPercent = Math.min(100, (elapsedMs / (config.timeLimitSec * 1000)) * 100);

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.intro}>
      <p className={styles.eyebrow}>专注力选题 D4 · 多维分类</p>
      <h1>整理书包</h1>
      <p className={styles.lead}>把书本、练习本和文具拖进对应的格子。格子越往后越多，还会混进不用带的东西。</p>
      <div className={styles.demo} aria-hidden="true">
        <span className={styles.demoBin}>语文 · 课本</span>
        <span className={styles.demoBin}>数学 · 练习本</span>
        <span className={styles.demoBin}>放回桌上</span>
      </div>
      <p className={styles.note}>单局 90 秒。从 2 个格子、8 件物品开始，升到 6 个分类格 + 「放回桌上」，共 24 件。成绩看「正确归类数 / 总数」和用时，放错会回弹。</p>
      {celebrating && <p className={styles.celebration}>升级啦！这次格子和物品都更多 ✨</p>}
      {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>开始整理</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}

    {phase === 'playing' && <section className={styles.boardCard} aria-label="整理书包游戏">
      <div className={styles.boardHead}>
        <div>
          <p className={styles.eyebrow}>整理书包 · 第 {levelIndex + 1} 档</p>
          <h2>一格只放一类</h2>
        </div>
        <ul className={styles.hud}>
          <li>正确率 {Math.round(accuracy * 100)}%</li>
          <li>还剩 {remaining.length} 件</li>
          <li>{Math.max(0, config.timeLimitSec - Math.floor(elapsedMs / 1000))} 秒</li>
        </ul>
      </div>
      <div className={styles.timerTrack} role="progressbar" aria-label="本局剩余时间" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(100 - timerPercent)}>
        <div className={styles.timerFill} style={{ width: `${100 - timerPercent}%` }} />
      </div>
      <SortDragBoard
        bins={bins}
        items={itemSpecs}
        selectedId={selected}
        onSelect={setSelected}
        onDrop={drop}
        motionEnabled={motionEnabled}
        boardLabel="书包格子"
        instruction="先点物品再点格子，也可以直接拖过去。"
      />
      <div className={styles.actions}>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => { finish('exit'); }}>中途退出</ActionLink>
      </div>
    </section>}

    {phase === 'result' && <section
      className={styles.result}
      aria-label="整理书包完成结果"
      data-accuracy={accuracy}
      data-score={score}
      data-correct={tally.correct}
      data-total={total}
      data-misses={tally.misses}
      data-elapsed={elapsedMs}
      data-level={levelIndex + 1}
    >
      <p className={styles.eyebrow}>芽芽为你鼓掌</p>
      <h1>{accuracy >= 0.8 ? '书包整理得真整齐！' : '一局整理完啦！'}</h1>
      <p className={styles.lead}>{accuracy >= 0.8 ? '格子和物品都多了，你还能放得又快又准。' : '格子多了容易看串行，读一遍标签再拖会更稳。'}</p>
      <dl className={styles.stats}>
        <div><dt>归类得分</dt><dd>{score}</dd></div>
        <div><dt>正确归类</dt><dd>{tally.correct}/{total}</dd></div>
        <div><dt>放错</dt><dd>{tally.misses} 次</dd></div>
        <div><dt>平均每次</dt><dd>{averageRt === null ? '样本不足' : `${averageRt} ms`}</dd></div>
        <div><dt>用时</dt><dd>{(elapsedMs / 1000).toFixed(1)} 秒</dd></div>
      </dl>
      <p className={styles.note}>成绩口径：{describeD4(score, averageRt)}成绩 = 正确归类数 / 总物品数（放错扣分）。浏览器计时，仅作趋势参考。</p>
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>再玩一次</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
