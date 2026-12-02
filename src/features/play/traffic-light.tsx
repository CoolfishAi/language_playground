'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ExerciseProgress, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import {
  TRAFFIC_CONFIG, adaptTrafficLevel, createTrafficSequence,
  emptyTrafficTally, falseAlarmRateTraffic, initTrafficTelemetry, judgeTraffic,
  makeTrafficEvent, missRateTraffic, parseTrafficConfig, pushTrafficTelemetry,
  readTrafficRecord, saveTrafficTelemetry, scoreTraffic,
  type TrafficAction, type TrafficConfig, type TrafficJudgement,
  type TrafficLevel, type TrafficSequence, type TrafficTally, type TrafficTelemetryEvent,
} from './traffic-light-logic';
import styles from './traffic-light.module.css';

type Phase = 'intro' | 'playing' | 'result';

const feedbackText = (judgement: TrafficJudgement): string => {
  if (judgement === 'goHit') return '走得好！反应很快 ✓';
  if (judgement === 'noGoCorrect') return '刹住了！做得好 ✓';
  if (judgement === 'goMiss') return '绿灯要走哦，漏掉啦';
  return '急刹！红灯要停，别抢跑';
};

const encouragement = (falseAlarmRate: number): string => {
  if (falseAlarmRate <= 0.1) return '刹车稳稳的，像专业小司机！';
  if (falseAlarmRate <= 0.25) return '不错哦，再练几次就更稳啦！';
  return '慢慢看灯再动手，下一次一定会更好！';
};

export function TrafficLightGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<TrafficConfig>(TRAFFIC_CONFIG);
  const [levelIndex, setLevelIndex] = useState(config.startLevel);
  const [phase, setPhase] = useState<Phase>('intro');
  const [sequence, setSequence] = useState<TrafficSequence | null>(null);
  const [trialIndex, setTrialIndex] = useState(0);
  const [currentTrial, setCurrentTrial] = useState<TrafficSequence['trials'][number] | null>(null);
  const [accepting, setAccepting] = useState(false);
  const [tally, setTally] = useState<TrafficTally>(emptyTrafficTally());
  const [elapsedMs, setElapsedMs] = useState(0);
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState<TrafficJudgement | null>(null);
  const [braking, setBraking] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [motionEnabled, setMotionEnabled] = useState(true);

  const startRef = useRef<number | null>(null);
  const sequenceRef = useRef<TrafficSequence | null>(null);
  const indexRef = useRef(0);
  const tallyRef = useRef<TrafficTally>(emptyTrafficTally());
  const respondedRef = useRef(false);
  const stimulusTimerRef = useRef<number | null>(null);
  const gapTimerRef = useRef<number | null>(null);
  const brakeTimerRef = useRef<number | null>(null);
  const clockTimerRef = useRef<number | null>(null);
  const finishedRef = useRef(false);
  const levelRef = useRef<TrafficLevel>(TRAFFIC_CONFIG.levels[0]);
  const reverseRef = useRef(false);
  const finishRef = useRef<(type: 'end' | 'exit') => void>(() => {});
  const presentTrialRef = useRef<(index: number) => void>(() => {});
  const resolveTrialRef = useRef<(action: TrafficAction | null) => void>(() => {});

  const level = config.levels[levelIndex] ?? config.levels[0];
  const reversed = sequence?.reverse ?? false;
  const currentElapsed = (): number => startRef.current === null ? 0 : Math.max(0, Date.now() - startRef.current);

  const clearTimers = (): void => {
    if (stimulusTimerRef.current !== null) { window.clearTimeout(stimulusTimerRef.current); stimulusTimerRef.current = null; }
    if (gapTimerRef.current !== null) { window.clearTimeout(gapTimerRef.current); gapTimerRef.current = null; }
    if (brakeTimerRef.current !== null) { window.clearTimeout(brakeTimerRef.current); brakeTimerRef.current = null; }
    if (clockTimerRef.current !== null) { window.clearInterval(clockTimerRef.current); clockTimerRef.current = null; }
  };

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initTrafficTelemetry();
      const parsed = parseTrafficConfig(window.location.search);
      const recent = readTrafficRecord().recentAccuracy;
      const adjusted = adaptTrafficLevel(recent, parsed.startLevel, parsed.levels.length);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      const chosen = parsed.levels[adjusted] ?? parsed.levels[0];
      const isReverse = chosen.reverse || parsed.reverseForced;
      if (adjusted !== parsed.startLevel) {
        const type: TrafficTelemetryEvent['type'] = adjusted > parsed.startLevel ? 'level_up' : 'level_down';
        pushTrafficTelemetry(makeTrafficEvent(type, isReverse, emptyTrafficTally(), 0, recent[recent.length - 1] ?? 1));
        if (adjusted > parsed.startLevel) setCelebrating(true);
        setMessage(adjusted > parsed.startLevel
          ? '上一局刹得稳！这次灯更快、红灯更多。'
          : '这次灯慢一点，慢慢看再动手。');
      } else {
        setMessage('绿灯点「走」，红灯点「停」。看到红灯先停一下，别抢跑。');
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
    const event = makeTrafficEvent(type, reverseRef.current, tallyRef.current, elapsed);
    pushTrafficTelemetry(event);
    saveTrafficTelemetry(event);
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
    setTrialIndex(index);
    setCurrentTrial(trial);
    setAccepting(true);
    setFeedback(null);
    setBraking(false);
    if (config.stimulusMs > 0) {
      stimulusTimerRef.current = window.setTimeout(() => {
        resolveTrialRef.current(null);
      }, config.stimulusMs);
    }
  }, [config.stimulusMs]);

  const resolveTrial = useCallback((action: TrafficAction | null): void => {
    if (finishedRef.current || respondedRef.current) return;
    respondedRef.current = true;
    setAccepting(false);
    if (stimulusTimerRef.current !== null) { window.clearTimeout(stimulusTimerRef.current); stimulusTimerRef.current = null; }
    const active = sequenceRef.current;
    if (!active) return;
    const trial = active.trials[indexRef.current];
    if (!trial) return;
    const { tally: next, judgement } = judgeTraffic(tallyRef.current, trial, action);
    tallyRef.current = next;
    setTally(next);
    setFeedback(judgement);
    if (judgement === 'falseAlarm') {
      setBraking(true);
      if (config.brakeMs > 0) {
        if (brakeTimerRef.current !== null) window.clearTimeout(brakeTimerRef.current);
        brakeTimerRef.current = window.setTimeout(() => { setBraking(false); }, config.brakeMs);
      }
    }
    setMessage(feedbackText(judgement));
    const nextIndex = indexRef.current + 1;
    if (nextIndex >= active.trials.length) {
      const tail = judgement === 'falseAlarm' && config.brakeMs > 0 ? config.brakeMs : 200;
      gapTimerRef.current = window.setTimeout(() => { finishRef.current('end'); }, tail);
    } else {
      gapTimerRef.current = window.setTimeout(() => {
        presentTrialRef.current(nextIndex);
      }, levelRef.current.intervalMs);
    }
  }, [config.brakeMs]);

  useEffect(() => {
    presentTrialRef.current = presentTrial;
    resolveTrialRef.current = resolveTrial;
  }, [presentTrial, resolveTrial]);

  const start = (): void => {
    finishedRef.current = false;
    clearTimers();
    const chosen = config.levels[levelIndex] ?? config.levels[0];
    const next = createTrafficSequence(chosen, config.reverseForced);
    levelRef.current = chosen;
    reverseRef.current = next.reverse;
    sequenceRef.current = next;
    tallyRef.current = emptyTrafficTally();
    indexRef.current = 0;
    respondedRef.current = false;
    setSequence(next);
    setTally(emptyTrafficTally());
    setTrialIndex(0);
    setCurrentTrial(null);
    setAccepting(false);
    setFeedback(null);
    setBraking(false);
    setElapsedMs(0);
    setPhase('playing');
    setMessage(next.reverse ? '反向规则：绿灯要停，红灯要走。看清楚再动手！' : '看准灯再动手：绿灯走、红灯停。');
    startRef.current = Date.now();
    clockTimerRef.current = window.setInterval(() => {
      const elapsed = currentElapsed();
      setElapsedMs(elapsed);
      if (config.timeLimitSec > 0 && elapsed >= config.timeLimitSec * 1000) finishRef.current('end');
    }, 200);
    pushTrafficTelemetry(makeTrafficEvent('start', next.reverse));
    presentTrialRef.current(0);
  };

  const handleAction = (action: TrafficAction): void => {
    if (phase !== 'playing' || finishedRef.current || !accepting || respondedRef.current) return;
    resolveTrialRef.current(action);
  };

  const lightStyle = { '--brake-ms': `${config.brakeMs}ms` } as React.CSSProperties;

  return <main><ResponsiveContainer className={styles.shell} data-phase={phase}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.intro}>
      <p className={styles.eyebrow}>专注力选题 B1 · 抑制控制</p>
      <h1>红绿灯 · 反应刹车</h1>
      <p className={styles.lead}>绿灯点「走」，红灯点「停」。看到红灯先停一下，别抢跑。</p>
      <div className={styles.introSignal} aria-hidden="true">
        <span className={styles.lamp} data-lamp="red" />
        <span className={styles.lamp} data-lamp="amber" />
        <span className={styles.lamp} data-lamp="green" />
      </div>
      {celebrating && <p className={styles.celebration} role="status">🎉 上一局刹得稳！这次灯更快、红灯更多。</p>}
      <p className={styles.note}>默认第 {levelIndex + 1} 档 · 灯间隔 {level.intervalMs} 毫秒 · 共 {level.trials} 次 · 限时 {config.timeLimitSec || '∞'} 秒{level.reverse || config.reverseForced ? ' · 反向规则：绿灯停、红灯走' : ''}</p>
      {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
      <ChildButton variant="primary" size="large" onClick={start}>开始反应刹车</ChildButton>
    </section>}

    {phase === 'playing' && <section
      className={styles.board}
      data-motion={motionEnabled ? 'on' : 'off'}
      data-braking={braking || undefined}
      data-reverse={reversed || undefined}
      style={lightStyle}
      aria-label="红绿灯反应刹车游戏"
    >
      <div className={styles.boardHead}>
        <p className={styles.boardTitle}>第 {levelIndex + 1} 档 · {sequence?.trials.length ?? 0} 次灯{reversed ? ' · 反向规则' : ''}</p>
        <p className={styles.meta}>用时 <strong>{(elapsedMs / 1000).toFixed(1)} 秒</strong> · 急刹 {tally.noGoTotal - tally.noGoHits} 次</p>
      </div>
      <ExerciseProgress current={trialIndex + (accepting ? 0 : 1)} total={sequence?.trials.length ?? 0} label="试次进度" />

      <div
        className={styles.signal}
        data-answer={currentTrial?.expectedAction ?? ''}
        data-trial-index={trialIndex}
        data-light={currentTrial?.light ?? ''}
        data-no-go={currentTrial?.isNoGo || undefined}
        data-accepting={accepting || undefined}
        data-sequence={sequence?.trials.map(trial => trial.expectedAction).join(',') ?? ''}
        role="group"
        aria-label="当前信号灯"
      >
        {(['red', 'amber', 'green'] as const).map(color => (
          <span
            key={color}
            className={styles.lamp}
            data-lamp={color}
            data-lit={currentTrial?.light === color || undefined}
            aria-hidden="true"
          />
        ))}
      </div>
      <p className={styles.signalHint} aria-hidden="true">{currentTrial?.light === 'green' ? '绿灯' : currentTrial?.light === 'red' ? '红灯' : '看灯'}</p>

      {feedback && <p className={styles.feedback} data-judgement={feedback} role="status" aria-live="polite">{feedbackText(feedback)}</p>}
      <p className={styles.status} role="status" aria-live="polite">{message}</p>

      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" className={styles.actionButton} data-action="go" onClick={() => { handleAction('go'); }}>走</ChildButton>
        <ChildButton variant="secondary" size="large" className={styles.actionButton} data-action="stop" onClick={() => { handleAction('stop'); }}>停</ChildButton>
      </div>
      <div className={styles.exitRow}>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => { finish('exit'); }}>中途退出</ActionLink>
      </div>
    </section>}

    {phase === 'result' && <section
      className={styles.result}
      aria-label="红绿灯完成结果"
      data-false-alarm={falseAlarmRateTraffic(tally)}
      data-miss-rate={missRateTraffic(tally)}
    >
      <p className={styles.eyebrow}>芽芽为你鼓掌</p>
      <h1>刹得不错！</h1>
      <p className={styles.lead}>{encouragement(falseAlarmRateTraffic(tally))}</p>
      <dl className={styles.stats}>
        <div><dt>虚警率（主指标）</dt><dd>{(falseAlarmRateTraffic(tally) * 100).toFixed(0)}%</dd></div>
        <div><dt>漏报率</dt><dd>{(missRateTraffic(tally) * 100).toFixed(0)}%</dd></div>
        <div><dt>用时</dt><dd>{(elapsedMs / 1000).toFixed(1)} 秒</dd></div>
        <div><dt>档位</dt><dd>{levelIndex + 1}</dd></div>
      </dl>
      <p className={styles.note}>成绩口径：{scoreTraffic(tally)}。看准灯再动手，比点得快更重要。</p>
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>再玩一次</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
