'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ExerciseProgress, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import { SchulteBoard, type SchulteCellView } from './schulte-board';
import {
  adaptReverseLevel, createReverseBoard, initReverseTelemetry,
  orderedTargets, parseReverseSchulteConfig, pushReverseTelemetry, readReverseRecord,
  ruleForRound, REVERSE_SCHULTE_CONFIG, saveReverseRecord, scoreReverse,
  type ReverseRule, type ReverseSchulteConfig, type ReverseTelemetryEvent,
} from './reverse-schulte-logic';
import styles from './play.module.css';

type Phase = 'intro' | 'playing' | 'result';

export function ReverseSchulteGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<ReverseSchulteConfig>(REVERSE_SCHULTE_CONFIG);
  const [levelIndex, setLevelIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [round, setRound] = useState(1);
  const [rule, setRule] = useState<ReverseRule>('desc');
  const [banner, setBanner] = useState(false);
  const [board, setBoard] = useState<number[]>([]);
  const [found, setFound] = useState<number[]>([]);
  const [nextValue, setNextValue] = useState(0);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [switches, setSwitches] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [message, setMessage] = useState('');
  const [wrongId, setWrongId] = useState<string | null>(null);
  const [motionEnabled, setMotionEnabled] = useState(true);
  const startRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const bannerTimerRef = useRef<number | null>(null);
  const wrongTimerRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  const size = config.sizes[levelIndex] ?? 5;
  const total = size * size;
  const currentElapsed = (): number => startRef.current === null ? 0 : Math.max(0, Date.now() - startRef.current);
  const ruleText = (value: ReverseRule): string => value === 'desc' ? '从大到小' : '先偶后奇';

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initReverseTelemetry();
      const parsed = parseReverseSchulteConfig(window.location.search);
      const baseIndex = Math.max(0, parsed.sizes.indexOf(parsed.startSize));
      const recent = readReverseRecord().recentAccuracy;
      const adjusted = adaptReverseLevel(recent, baseIndex, parsed.sizes);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      if (adjusted !== baseIndex) {
        const type: ReverseTelemetryEvent['type'] = adjusted > baseIndex ? 'level_up' : 'level_down';
        pushReverseTelemetry({
          type, timestamp: new Date().toISOString(),
          accuracy: recent[recent.length - 1] ?? 0, elapsedMs: 0, misses: 0,
          size: parsed.sizes[adjusted], round: 1, rule: 'desc', switches: 0,
        });
        setMessage(adjusted > baseIndex ? '上一局找得很稳，这次格子更大啦！' : '这次换小一点的格子，慢慢找。');
      } else {
        setMessage('每一轮的规则会变，先看横幅，再按规则点完所有数字。');
      }
    });
    void runtime.getRepository().readSettings().then(settings => { if (active) setMotionEnabled(settings.motionEnabled); }).catch(() => {});
    return () => { active = false; };
  }, [runtime]);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    if (bannerTimerRef.current !== null) window.clearTimeout(bannerTimerRef.current);
    if (wrongTimerRef.current !== null) window.clearTimeout(wrongTimerRef.current);
  }, []);

  const finish = useCallback((type: 'end' | 'exit', correctHits: number): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (timerRef.current !== null) { window.clearInterval(timerRef.current); timerRef.current = null; }
    if (bannerTimerRef.current !== null) { window.clearTimeout(bannerTimerRef.current); bannerTimerRef.current = null; }
    const elapsed = Math.round(currentElapsed());
    const attempts = hits + misses + (correctHits > hits ? 1 : 0);
    const accuracy = attempts > 0 ? correctHits / attempts : 0;
    const event: ReverseTelemetryEvent = {
      type, timestamp: new Date().toISOString(), accuracy, elapsedMs: elapsed,
      misses, size, round, rule, switches,
    };
    pushReverseTelemetry(event);
    saveReverseRecord(event);
    setElapsedMs(elapsed);
    if (type === 'end') setPhase('result');
  }, [hits, misses, size, round, rule, switches]);

  const finishRef = useRef(finish);
  useEffect(() => { finishRef.current = finish; }, [finish]);

  const showBanner = (nextRule: ReverseRule): void => {
    setRule(nextRule);
    if (config.bannerMs <= 0) { setBanner(false); return; }
    setBanner(true);
    if (bannerTimerRef.current !== null) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => { setBanner(false); }, config.bannerMs);
  };

  const start = (): void => {
    finishedRef.current = false;
    const firstRule = ruleForRound(1, config.switchEvery);
    setRound(1); setSwitches(0); setHits(0); setMisses(0); setElapsedMs(0);
    setBoard(createReverseBoard(size));
    setFound([]);
    setNextValue(orderedTargets(firstRule, size)[0] ?? 1);
    showBanner(firstRule);
    setMessage(`第 1 轮：${ruleText(firstRule)}。`);
    setPhase('playing');
    startRef.current = Date.now();
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      if (startRef.current === null) return;
      const elapsed = currentElapsed();
      setElapsedMs(elapsed);
      if (config.timeLimitSec > 0 && elapsed >= config.timeLimitSec * 1000) finishRef.current('end', 0);
    }, 200);
    pushReverseTelemetry({
      type: 'start', timestamp: new Date().toISOString(), accuracy: 1,
      elapsedMs: 0, misses: 0, size, round: 1, rule: firstRule, switches: 0,
    });
  };

  const tapValue = (value: number, id: string): void => {
    if (phase !== 'playing' || banner || found.includes(value)) return;
    if (value !== nextValue) {
      setMisses(previous => previous + 1);
      setWrongId(id);
      if (wrongTimerRef.current !== null) window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = window.setTimeout(() => { setWrongId(null); }, 350);
      setMessage(`再找找，下一个是 ${nextValue}。`);
      return;
    }
    const nextHits = hits + 1;
    const nextFound = [...found, value];
    setHits(nextHits);
    setFound(nextFound);
    if (nextFound.length === total) {
      if (round >= config.rounds) {
        setMessage('全部轮次完成啦！');
        finish('end', nextHits);
        return;
      }
      const nextRound = round + 1;
      const nextRule = ruleForRound(nextRound, config.switchEvery);
      const switched = nextRule !== rule;
      setRound(nextRound);
      setNextValue(orderedTargets(nextRule, size)[0] ?? 1);
      setSwitches(previous => previous + (switched ? 1 : 0));
      setBoard(createReverseBoard(size));
      setFound([]);
      showBanner(nextRule);
      setMessage(`第 ${nextRound} 轮：${ruleText(nextRule)}${switched ? '，规则变了！' : '。'}`);
      return;
    }
    const targets = orderedTargets(rule, size);
    const nextIndex = targets.indexOf(value) + 1;
    setNextValue(targets[nextIndex] ?? 1);
    setMessage(`找到 ${value} 了！下一个是 ${targets[nextIndex]}。`);
  };

  const cells: SchulteCellView[] = board.map((value, index) => ({
    id: `cell-${value}`,
    text: String(value),
    label: `数字 ${value}，第 ${Math.floor(index / size) + 1} 行第 ${index % size + 1} 列`,
    state: found.includes(value) ? 'found' : wrongId === `cell-${value}` ? 'wrong' : 'idle',
  }));
  const score = scoreReverse(elapsedMs / 1000, misses, switches).toFixed(1);

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.iceIntro}>
      <p className={styles.eyebrow}>专注力选题 A2 · 任务切换</p>
      <h1>倒序舒尔特</h1>
      <p className={styles.iceLead}>每轮规则不同：有时从最大的数字往回点，有时先点偶数再点奇数。先看横幅，再开始。</p>
      <div className={styles.iceIntroGrid} aria-hidden="true">
        {[9, 6, 8, 3, 5, 2, 7, 4, 1].map(value => <span key={value}>{value}</span>)}
      </div>
      <p className={styles.iceIntroNote}>默认 {size}×{size} 格、共 {config.rounds} 轮，每 {config.switchEvery} 轮换一次规则。点错只记一次，不会中断。</p>
      <ChildButton variant="primary" onClick={start}>开始闯关</ChildButton>
    </section>}

    {phase === 'playing' && <section className={styles.boardCard} aria-label={`倒序舒尔特，第 ${round} 轮`}>
      <div className={styles.boardHead}>
        <p className={styles.boardTitle}>第 {round}/{config.rounds} 轮 · {size}×{size} · {ruleText(rule)}</p>
        <p className={styles.iceMeta}>用时 <strong>{(elapsedMs / 1000).toFixed(1)} 秒</strong> · 点错 {misses} 次 · 换规则 {switches} 次</p>
      </div>
      {banner && <p className={styles.reverseBanner} role="status">本轮规则：{ruleText(rule)}</p>}
      <ExerciseProgress current={found.length} total={total} label="本轮进度" />
      <SchulteBoard cells={cells} size={size} motionEnabled={motionEnabled} groupLabel="倒序数字格子" onTap={id => {
        const value = Number(id.replace('cell-', ''));
        tapValue(value, id);
      }} />
      <p className={styles.iceProgress}>下一个找：<strong>{nextValue}</strong></p>
      <p className={styles.status} role="status" aria-live="polite">{message}</p>
      <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => { finish('exit', hits); }}>中途退出</ActionLink>
    </section>}

    {phase === 'result' && <section className={styles.iceResult} aria-label="倒序舒尔特完成结果">
      <p className={styles.resultEyebrow}>芽芽为你鼓掌</p>
      <h1>全部轮次完成啦！</h1>
      <p className={styles.resultLead}>你按每轮的规则，把 {size}×{size} 格的数字都找完了。</p>
      <dl className={styles.resultStats}>
        <div><dt>用时</dt><dd>{(elapsedMs / 1000).toFixed(1)} 秒</dd></div>
        <div><dt>点错</dt><dd>{misses} 次</dd></div>
        <div><dt>换规则</dt><dd>{switches} 次</dd></div>
        <div><dt>成绩</dt><dd>{score}</dd></div>
      </dl>
      <p className={styles.resultTip}>成绩是用时、点错次数与换规则次数相加，数字越小越好。</p>
      <div className={styles.iceActions}>
        <ChildButton variant="primary" onClick={start}>再玩一次</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
