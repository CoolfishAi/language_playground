'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ExerciseProgress, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import {
  STOP_CONFIG, accuracyStop, adaptStopLevel, averageRT, averageSSD,
  createStopSequence, emptyStopTally, initStopTelemetry, judgeStop,
  makeStopEvent, nextSSD, parseStopConfig, pushStopTelemetry, readStopRecord,
  saveStopTelemetry, scoreStop, ssrtStop, stopSuccessRate,
  type StopConfig, type StopJudgeInput, type StopJudgement, type StopLevel,
  type StopSequence, type StopTally, type StopTelemetryEvent, type StopTrial,
} from './stop-signal-logic';
import styles from './stop-signal.module.css';

type Phase = 'intro' | 'playing' | 'result';

const feedbackText = (judgement: StopJudgement): string => {
  if (judgement === 'goHit') return '冲得好！反应很快 ✓';
  if (judgement === 'goMiss') return '该冲的时候要冲哦，这次漏掉啦';
  if (judgement === 'stopCorrect') return '刹住了！忍得真棒 ✓';
  if (judgement === 'failedStop') return '冲过头啦！看到 X 要停住';
  return '差一点！出现 X 的那次要忍住不点';
};

const encouragement = (accuracy: number, stopRate: number): string => {
  if (accuracy >= 0.9 && stopRate >= 0.4) return '刹车又快又稳，像专业小司机！';
  if (accuracy >= 0.8) return '冲得准、刹得稳，继续加油！';
  if (stopRate >= 0.3) return '急刹练得不错，再试试忍住不点！';
  return '慢慢看，看到 X 就刹住，下一次一定更好！';
};

export function StopSignalGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<StopConfig>(STOP_CONFIG);
  const [levelIndex, setLevelIndex] = useState(config.startLevel);
  const [phase, setPhase] = useState<Phase>('intro');
  const [sequence, setSequence] = useState<StopSequence | null>(null);
  const [trialIndex, setTrialIndex] = useState(0);
  const [currentTrial, setCurrentTrial] = useState<StopTrial | null>(null);
  const [accepting, setAccepting] = useState(false);
  const [xShown, setXShown] = useState(false);
  const [tally, setTally] = useState<StopTally>(emptyStopTally());
  const [elapsedMs, setElapsedMs] = useState(0);
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState<StopJudgement | null>(null);
  const [braking, setBraking] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [ssdMs, setSsdMs] = useState(config.ssdStartMs);
  const [rtSample, setRtSample] = useState<number | null>(null);
  const [goAt, setGoAt] = useState(0);
  const [xAt, setXAt] = useState(0);
  /** X timing is written once per trial so E2E reads one atomic snapshot. */
  const [timingSnapshot, setTimingSnapshot] = useState('');
  const [actualSsd, setActualSsd] = useState<number | null>(null);
  const [resolvedCount, setResolvedCount] = useState(0);

  const startRef = useRef<number | null>(null);
  const sequenceRef = useRef<StopSequence | null>(null);
  const indexRef = useRef(0);
  const tallyRef = useRef<StopTally>(emptyStopTally());
  const respondedRef = useRef(false);
  const ssdRef = useRef(config.ssdStartMs);
  const trialSsdRef = useRef(0);
  const goAtRef = useRef(0);
  const trialXShownRef = useRef(false);
  const goTimerRef = useRef<number | null>(null);
  const xTimerRef = useRef<number | null>(null);
  const waitTimerRef = useRef<number | null>(null);
  const brakeTimerRef = useRef<number | null>(null);
  const isiTimerRef = useRef<number | null>(null);
  const clockTimerRef = useRef<number | null>(null);
  const finishedRef = useRef(false);
  const levelRef = useRef<StopLevel>(STOP_CONFIG.levels[0]);
  const finishRef = useRef<(type: 'end' | 'exit') => void>(() => {});
  const presentTrialRef = useRef<(index: number) => void>(() => {});
  const resolveTrialRef = useRef<(clicked: boolean) => void>(() => {});

  const level = config.levels[levelIndex] ?? config.levels[0];
  const currentElapsed = (): number => startRef.current === null
    ? 0 : Math.max(0, performance.now() - startRef.current);

  const clearTimers = (): void => {
    if (goTimerRef.current !== null) { window.clearTimeout(goTimerRef.current); goTimerRef.current = null; }
    if (xTimerRef.current !== null) { window.clearTimeout(xTimerRef.current); xTimerRef.current = null; }
    if (waitTimerRef.current !== null) { window.clearTimeout(waitTimerRef.current); waitTimerRef.current = null; }
    if (brakeTimerRef.current !== null) { window.clearTimeout(brakeTimerRef.current); brakeTimerRef.current = null; }
    if (isiTimerRef.current !== null) { window.clearTimeout(isiTimerRef.current); isiTimerRef.current = null; }
    if (clockTimerRef.current !== null) { window.clearInterval(clockTimerRef.current); clockTimerRef.current = null; }
  };

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initStopTelemetry();
      const parsed = parseStopConfig(window.location.search);
      const recent = readStopRecord().recentAccuracy;
      const adjusted = adaptStopLevel(recent, parsed.startLevel, parsed.levels.length);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      setSsdMs(parsed.ssdStartMs);
      if (adjusted !== parsed.startLevel) {
        const type: StopTelemetryEvent['type'] = adjusted > parsed.startLevel ? 'level_up' : 'level_down';
        pushStopTelemetry(makeStopEvent(type, emptyStopTally(), 0, parsed.ssdStartMs, recent[recent.length - 1] ?? 1));
        if (adjusted > parsed.startLevel) setCelebrating(true);
        setMessage(adjusted > parsed.startLevel
          ? '上一局冲得准！这次 X 来得更快、急刹试次更多。'
          : '这次慢一点，看清楚再决定冲不冲。');
      } else {
        setMessage('看到小车就尽快点「冲」；如果出现大红 X，就忍住别点。');
      }
    });
    void runtime.getRepository().readSettings()
      .then(settings => { if (active) setMotionEnabled(settings.motionEnabled); })
      .catch(() => {});
    return () => { active = false; };
  }, [runtime]);

  useEffect(() => () => { clearTimers(); }, []);

  const finish = useCallback((type: 'end' | 'exit'): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearTimers();
    const elapsed = Math.round(currentElapsed());
    const event = makeStopEvent(type, tallyRef.current, elapsed, ssdRef.current);
    pushStopTelemetry(event);
    saveStopTelemetry(event);
    setAccepting(false);
    setElapsedMs(elapsed);
    if (type === 'end') setPhase('result');
  }, []);
  useEffect(() => { finishRef.current = finish; }, [finish]);

  const presentTrial = useCallback((index: number): void => {
    const active = sequenceRef.current;
    if (!active || finishedRef.current) return;
    if (index >= active.trials.length) { finishRef.current('end'); return; }
    const trial = active.trials[index];
    indexRef.current = index;
    respondedRef.current = false;
    trialXShownRef.current = false;
    trialSsdRef.current = 0;
    setTrialIndex(index);
    setCurrentTrial(trial);
    setFeedback(null);
    setXShown(false);
    setRtSample(null);
    setActualSsd(null);
    setXAt(0);
    setTimingSnapshot('');
    setAccepting(true);
    goAtRef.current = performance.now();
    setGoAt(goAtRef.current);
    const activeLevel = levelRef.current;

    if (trial.isStop) {
      xTimerRef.current = window.setTimeout(() => {
        if (finishedRef.current || respondedRef.current) return;
        trialXShownRef.current = true;
        const shownAt = performance.now();
        trialSsdRef.current = shownAt - goAtRef.current;
        setXAt(shownAt);
        setTimingSnapshot(JSON.stringify({
          goAt: goAtRef.current, xAt: shownAt, ssd: Math.round(trialSsdRef.current),
        }));
        setActualSsd(Math.round(trialSsdRef.current));
        setXShown(true);
        if (config.stopWaitMs > 0) {
          waitTimerRef.current = window.setTimeout(() => {
            resolveTrialRef.current(false);
          }, config.stopWaitMs);
        } else {
          resolveTrialRef.current(false);
        }
      }, ssdRef.current);
    } else if (activeLevel.goWindowMs > 0) {
      goTimerRef.current = window.setTimeout(() => {
        resolveTrialRef.current(false);
      }, activeLevel.goWindowMs);
    }
  }, [config.stopWaitMs]);

  const resolveTrial = useCallback((clicked: boolean): void => {
    if (finishedRef.current || respondedRef.current) return;
    respondedRef.current = true;
    setAccepting(false);
    for (const ref of [goTimerRef, xTimerRef, waitTimerRef]) {
      if (ref.current !== null) { window.clearTimeout(ref.current); ref.current = null; }
    }
    const active = sequenceRef.current;
    if (!active) return;
    const trial = active.trials[indexRef.current];
    if (!trial) return;

    const rtMs = clicked ? performance.now() - goAtRef.current : undefined;
    const ssdMs = trial.isStop ? (trialSsdRef.current || ssdRef.current) : undefined;
    const input: StopJudgeInput = {
      xShown: trialXShownRef.current,
      timedOut: !clicked,
      rtMs,
      ssdMs,
    };
    const { tally: next, judgement } = judgeStop(tallyRef.current, trial, input);
    tallyRef.current = next;
    setTally(next);
    setFeedback(judgement);
    setResolvedCount(count => count + 1);
    setMessage(feedbackText(judgement));
    if (judgement === 'goHit' && rtMs !== undefined) setRtSample(Math.round(rtMs));

    // The within-round SSD staircase is independent from the cross-round level ladder.
    if (trial.isStop) {
      ssdRef.current = nextSSD(ssdRef.current, judgement === 'stopCorrect', config);
      setSsdMs(ssdRef.current);
    }
    if (judgement === 'failedStop' || judgement === 'falseStart') {
      setBraking(true);
      if (config.brakeMs > 0) {
        if (brakeTimerRef.current !== null) window.clearTimeout(brakeTimerRef.current);
        brakeTimerRef.current = window.setTimeout(() => { setBraking(false); }, config.brakeMs);
      }
    }

    const failed = judgement === 'failedStop' || judgement === 'falseStart';
    const tail = failed && config.brakeMs > 0 ? config.brakeMs : 0;
    const nextIndex = indexRef.current + 1;
    if (nextIndex >= active.trials.length) {
      isiTimerRef.current = window.setTimeout(() => { finishRef.current('end'); }, tail);
    } else {
      isiTimerRef.current = window.setTimeout(() => {
        presentTrialRef.current(nextIndex);
      }, levelRef.current.isiMs + tail);
    }
  }, [config]);

  useEffect(() => {
    presentTrialRef.current = presentTrial;
    resolveTrialRef.current = resolveTrial;
  }, [presentTrial, resolveTrial]);

  const start = (): void => {
    finishedRef.current = false;
    clearTimers();
    const chosen = config.levels[levelIndex] ?? config.levels[0];
    const next = createStopSequence(chosen);
    levelRef.current = chosen;
    ssdRef.current = config.ssdStartMs;
    sequenceRef.current = next;
    tallyRef.current = emptyStopTally();
    indexRef.current = 0;
    respondedRef.current = false;
    setSequence(next);
    setTally(emptyStopTally());
    setTrialIndex(0);
    setCurrentTrial(null);
    setAccepting(false);
    setFeedback(null);
    setBraking(false);
    setXShown(false);
    setActualSsd(null);
    setRtSample(null);
    setResolvedCount(0);
    setElapsedMs(0);
    setPhase('playing');
    setMessage('看到小车就点「冲」；出现大红 X 要忍住不点。');
    startRef.current = performance.now();
    clockTimerRef.current = window.setInterval(() => {
      const elapsed = currentElapsed();
      setElapsedMs(elapsed);
      if (config.timeLimitSec > 0 && elapsed >= config.timeLimitSec * 1000) finishRef.current('end');
    }, 200);
    pushStopTelemetry(makeStopEvent('start', emptyStopTally(), 0, ssdRef.current));
    presentTrialRef.current(0);
  };

  const handleGo = (): void => {
    if (phase !== 'playing' || finishedRef.current || !accepting || respondedRef.current) return;
    resolveTrialRef.current(true);
  };

  const boardStyle = { '--brake-ms': `${config.brakeMs}ms` } as React.CSSProperties;

  return <main><ResponsiveContainer className={styles.shell} data-phase={phase}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.intro}>
      <p className={styles.eyebrow}>专注力选题 B2 · 抑制控制</p>
      <h1>急刹车 · Stop-Signal</h1>
      <p className={styles.lead}>看到小车就尽快点「冲」；如果出现大红 X，就忍住别点，千万别抢跑。</p>
      <div className={styles.introRoad} aria-hidden="true">
        <span className={styles.introCar} />
        <span className={styles.introX}>✕</span>
      </div>
      {celebrating && <p className={styles.celebration} role="status">🎉 上一局冲得准！这次 X 来得更快、急刹试次更多。</p>}
      <p className={styles.note}>默认第 {levelIndex + 1} 档 · 急刹试次 {Math.round(level.stopRatio * 100)}% · 共 {level.trials} 次 · 限时 {config.timeLimitSec || '∞'} 秒 · 初始 SSD {config.ssdStartMs} 毫秒</p>
      {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
      <ChildButton variant="primary" size="large" onClick={start}>开始急刹车</ChildButton>
    </section>}

    {phase === 'playing' && <section
      className={styles.board}
      data-motion={motionEnabled ? 'on' : 'off'}
      data-braking={braking || undefined}
      data-ssd={ssdMs}
      data-rt-sample={rtSample ?? ''}
      data-judgement={feedback ?? ''}
      data-resolved-count={resolvedCount}
      style={boardStyle}
      aria-label="急刹车游戏"
    >
      <div className={styles.boardHead}>
        <p className={styles.boardTitle}>第 {levelIndex + 1} 档 · {sequence?.trials.length ?? 0} 次通过 · 急刹 SSD {ssdMs} 毫秒</p>
        <p className={styles.meta}>用时 <strong>{(elapsedMs / 1000).toFixed(1)} 秒</strong> · 冲过头 {tally.stopTotal - tally.stopHits} 次</p>
      </div>
      <ExerciseProgress current={resolvedCount} total={sequence?.trials.length ?? 0} label="试次进度" />

      <div
        className={styles.stimulus}
        data-answer={currentTrial?.expectedAction ?? ''}
        data-trial-index={trialIndex}
        data-is-stop={currentTrial?.isStop || undefined}
        data-x-shown={xShown || undefined}
        data-accepting={accepting || undefined}
        data-sequence={sequence?.trials.map(trial => trial.expectedAction).join(',') ?? ''}
        data-go-at={goAt}
        data-x-at={xAt}
        data-timing={timingSnapshot || undefined}
        data-ssd={currentTrial?.isStop ? (actualSsd ?? ssdMs) : ''}
        role="group"
        aria-label="当前刺激"
      >
        <span className={styles.car} aria-hidden="true" />
        {xShown && <span className={styles.stopX} aria-hidden="true">✕</span>}
      </div>
      <p className={styles.stimulusHint} aria-hidden="true">{xShown ? '急刹！别点' : currentTrial?.isStop ? '看清楚' : currentTrial ? '冲！' : '准备'}</p>

      {feedback && <p className={styles.feedback} data-judgement={feedback} role="status" aria-live="polite">{feedbackText(feedback)}</p>}
      <p className={styles.status} role="status" aria-live="polite">{message}</p>

      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" className={styles.actionButton} data-action="go" onClick={handleGo}>冲</ChildButton>
      </div>
      <div className={styles.exitRow}>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => { finish('exit'); }}>中途退出</ActionLink>
      </div>
    </section>}

    {phase === 'result' && <section
      className={styles.result}
      aria-label="急刹车完成结果"
      data-accuracy={accuracyStop(tally)}
      data-stop-rate={stopSuccessRate(tally)}
      data-avg-rt={Math.round(averageRT(tally))}
      data-avg-ssd={Math.round(averageSSD(tally))}
      data-ssrt={Math.round(ssrtStop(tally))}
      data-elapsed={elapsedMs}
      data-level={levelIndex + 1}
      data-false-start={tally.falseStarts}
      data-failed-stop={tally.failedStops}
      data-go-miss={tally.goTotal - tally.goHits}
    >
      <p className={styles.eyebrow}>芽芽为你鼓掌</p>
      <h1>刹得不错！</h1>
      <p className={styles.lead}>{encouragement(accuracyStop(tally), stopSuccessRate(tally))}</p>
      <dl className={styles.stats}>
        <div><dt>Go 命中率（主指标）</dt><dd>{(accuracyStop(tally) * 100).toFixed(0)}%</dd></div>
        <div><dt>成功抑制率</dt><dd>{(stopSuccessRate(tally) * 100).toFixed(0)}%</dd></div>
        <div><dt>平均 Go 反应</dt><dd>{Math.round(averageRT(tally))} ms</dd></div>
        <div><dt>平均 SSD</dt><dd>{Math.round(averageSSD(tally))} ms</dd></div>
        <div><dt>SSRT</dt><dd>{Math.round(ssrtStop(tally))} ms</dd></div>
        <div><dt>用时</dt><dd>{(elapsedMs / 1000).toFixed(1)} 秒</dd></div>
        <div><dt>档位</dt><dd>{levelIndex + 1}</dd></div>
      </dl>
      <p className={styles.note}>成绩口径：{scoreStop(tally)}。浏览器计时，仅作趋势参考。</p>
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>再玩一次</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
