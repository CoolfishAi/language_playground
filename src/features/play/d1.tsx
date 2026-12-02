'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import {
  accuracyStroop, colorName, createTrialBlock, describeStroop, emptyStroopTally,
  interferenceStroop, judgeStroop, recordStroopSample, type StroopColorId, type StroopTally,
  type StroopTrial,
} from './stroop-logic';
import {
  D1_CONFIG, adaptD1Level, initD1Telemetry, makeD1Event, parseD1Config, pushD1Telemetry,
  readD1Record, saveD1Telemetry, type D1Config,
} from './d1-logic';
import { ColorChoices, StroopDemo, StroopWord } from './stroop-stage';
import styles from './stroop.module.css';

type Phase = 'intro' | 'playing' | 'result';
type FeedbackKind = '' | 'correct' | 'wrong';
type ChoiceState = Partial<Record<StroopColorId, 'correct' | 'wrong'>>;

const encouragement = (tally: StroopTally): string => {
  if (tally.total === 0) return '下一局先点一个颜色试试，看清字是用什么颜色写的。';
  if (accuracyStroop(tally) >= 0.9) return '眼睛真利索，字义跑出来干扰也不上当！';
  if (accuracyStroop(tally) >= 0.7) return '大部分都看对了，再练一练会更快。';
  return '不着急，先盯住字的颜色，想清楚再点。';
};

export function StroopGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<D1Config>(D1_CONFIG);
  const [levelIndex, setLevelIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [trial, setTrial] = useState<StroopTrial | null>(null);
  const [tally, setTally] = useState<StroopTally>(emptyStroopTally());
  const [elapsedMs, setElapsedMs] = useState(0);
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState('');
  const [feedbackKind, setFeedbackKind] = useState<FeedbackKind>('');
  const [choiceState, setChoiceState] = useState<ChoiceState>({});
  const [locked, setLocked] = useState(false);
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [celebrating, setCelebrating] = useState(false);

  const configRef = useRef<D1Config>(D1_CONFIG);
  const levelIndexRef = useRef(0);
  const tallyRef = useRef<StroopTally>(emptyStroopTally());
  const trialRef = useRef<StroopTrial | null>(null);
  const blockRef = useRef<StroopTrial[]>([]);
  const blockIndexRef = useRef(0);
  const trialNumberRef = useRef(0);
  const trialStartRef = useRef(0);
  const startRef = useRef<number | null>(null);
  const tickRef = useRef<number | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const autoTimerRef = useRef<number | null>(null);
  const lockedRef = useRef(false);
  const finishedRef = useRef(false);
  const beginTrialRef = useRef<() => void>(() => {});
  const answerRef = useRef<(color: StroopColorId) => void>(() => {});
  const finishRef = useRef<(type: 'end' | 'exit') => void>(() => {});

  const level = config.levels[levelIndex] ?? config.levels[0];

  const clearTimers = useCallback((): void => {
    if (tickRef.current !== null) { window.clearInterval(tickRef.current); tickRef.current = null; }
    if (feedbackTimerRef.current !== null) { window.clearTimeout(feedbackTimerRef.current); feedbackTimerRef.current = null; }
    if (autoTimerRef.current !== null) { window.clearTimeout(autoTimerRef.current); autoTimerRef.current = null; }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initD1Telemetry();
      const parsed = parseD1Config(window.location.search);
      configRef.current = parsed;
      const recent = readD1Record().recentAccuracy;
      const adjusted = adaptD1Level(recent, parsed.startLevel);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      levelIndexRef.current = adjusted;
      if (adjusted !== parsed.startLevel) {
        const type = adjusted > parsed.startLevel ? 'level_up' : 'level_down';
        pushD1Telemetry(makeD1Event({
          type, config: parsed, levelIndex: adjusted, tally: emptyStroopTally(),
          elapsedMs: 0, accuracy: recent[recent.length - 1] ?? 1,
        }));
        if (adjusted > parsed.startLevel) setCelebrating(true);
        setMessage(adjusted > parsed.startLevel
          ? '上一局看得又快又准，这次颜色更多、字义更容易捣乱。'
          : '这次颜色少一点，先练稳「只看字色」。');
      } else {
        setMessage('字写的是什么不重要，只看它用什么颜色写。');
      }
    });
    void runtime.getRepository().readSettings()
      .then(settings => { if (active) setMotionEnabled(settings.motionEnabled); })
      .catch(() => {});
    return () => { active = false; };
  }, [runtime]);

  useEffect(() => () => { clearTimers(); }, [clearTimers]);

  const beginTrial = useCallback((): void => {
    if (finishedRef.current) return;
    if (autoTimerRef.current !== null) { window.clearTimeout(autoTimerRef.current); autoTimerRef.current = null; }
    if (blockIndexRef.current >= blockRef.current.length) {
      const activeLevel = configRef.current.levels[levelIndexRef.current] ?? configRef.current.levels[0];
      blockRef.current = createTrialBlock(Math.random, activeLevel, 8);
      blockIndexRef.current = 0;
    }
    const nextTrial = blockRef.current[blockIndexRef.current];
    blockIndexRef.current += 1;
    trialNumberRef.current += 1;
    trialRef.current = nextTrial;
    setTrial(nextTrial);
    setFeedback('');
    setFeedbackKind('');
    setChoiceState({});
    setLocked(false);
    lockedRef.current = false;
    trialStartRef.current = performance.now();
    const activeConfig = configRef.current;
    if (activeConfig.wrongFirst && trialNumberRef.current === 1) {
      const wrong = nextTrial.options.find(id => id !== nextTrial.ink);
      if (wrong) autoTimerRef.current = window.setTimeout(() => answerRef.current(wrong), 420);
    } else if (activeConfig.autosolve) {
      autoTimerRef.current = window.setTimeout(() => answerRef.current(nextTrial.ink), 260);
    }
  }, []);
  useEffect(() => { beginTrialRef.current = beginTrial; }, [beginTrial]);

  const finish = useCallback((type: 'end' | 'exit'): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearTimers();
    const elapsed = Math.round(startRef.current === null ? 0 : Date.now() - startRef.current);
    const event = makeD1Event({
      type, config: configRef.current, levelIndex: levelIndexRef.current,
      tally: tallyRef.current, elapsedMs: elapsed,
    });
    pushD1Telemetry(event);
    saveD1Telemetry(event);
    setTally(tallyRef.current);
    setElapsedMs(elapsed);
    if (type === 'end') setPhase('result');
  }, [clearTimers]);
  useEffect(() => { finishRef.current = finish; }, [finish]);

  const answer = useCallback((choice: StroopColorId): void => {
    if (finishedRef.current || lockedRef.current) return;
    const activeTrial = trialRef.current;
    if (!activeTrial) return;
    lockedRef.current = true;
    setLocked(true);
    const rtMs = Math.max(0, performance.now() - trialStartRef.current);
    const correct = judgeStroop(activeTrial, 'ink', choice);
    const nextTally = recordStroopSample(tallyRef.current, {
      congruent: activeTrial.congruent, correct, rtMs, scored: true, kind: 'repeat',
    });
    tallyRef.current = nextTally;
    setTally(nextTally);
    setFeedbackKind(correct ? 'correct' : 'wrong');
    setFeedback(correct
      ? `对！这个字是用${colorName(activeTrial.ink)}写的。`
      : `它其实是用${colorName(activeTrial.ink)}写的，再来一次。`);
    const state: ChoiceState = correct
      ? { [activeTrial.ink]: 'correct' }
      : { [choice]: 'wrong', [activeTrial.ink]: 'correct' };
    setChoiceState(state);
    feedbackTimerRef.current = window.setTimeout(() => { beginTrialRef.current(); }, 560);
  }, []);
  useEffect(() => { answerRef.current = answer; }, [answer]);

  const start = (): void => {
    finishedRef.current = false;
    tallyRef.current = emptyStroopTally();
    setTally(emptyStroopTally());
    setElapsedMs(0);
    setTrial(null);
    setFeedback('');
    setFeedbackKind('');
    setChoiceState({});
    blockRef.current = [];
    blockIndexRef.current = 0;
    trialNumberRef.current = 0;
    startRef.current = Date.now();
    setPhase('playing');
    pushD1Telemetry(makeD1Event({
      type: 'start', config: configRef.current, levelIndex: levelIndexRef.current,
      tally: emptyStroopTally(), elapsedMs: 0, accuracy: 1,
    }));
    if (tickRef.current !== null) window.clearInterval(tickRef.current);
    tickRef.current = window.setInterval(() => {
      if (startRef.current === null) return;
      const elapsed = Date.now() - startRef.current;
      setElapsedMs(elapsed);
      if (elapsed >= configRef.current.timeLimitSec * 1000) finishRef.current('end');
    }, 200);
    beginTrialRef.current();
  };

  const accuracy = accuracyStroop(tally);
  const interference = interferenceStroop(tally);
  const timerPercent = config.timeLimitSec === 0 ? 0
    : Math.min(100, (elapsedMs / (config.timeLimitSec * 1000)) * 100);

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.intro}>
      <p className={styles.eyebrow}>专注力选题 D1 · 抑制控制</p>
      <h1>色词大作战</h1>
      <p className={styles.lead}>字写的是「蓝」，却是用红色写出来的——这时要按字的颜色点色块。</p>
      <StroopDemo />
      <p className={styles.note}>单局 60 秒，不限试次。从 3 种颜色、三成干扰开始，连对会加颜色、加干扰。结果会分别记录一致与不一致时的反应，算出「干扰量」。</p>
      {celebrating && <p className={styles.celebration}>升级啦！这次更有挑战性 ✨</p>}
      {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>开始看颜色</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}

    {phase === 'playing' && <section className={styles.boardCard} aria-label="色词大作战游戏">
      <div className={styles.boardHead}>
        <div>
          <p className={styles.eyebrow}>色词大作战 · 第 {levelIndex + 1} 档</p>
          <h2>只看字的颜色</h2>
        </div>
        <ul className={styles.hud}>
          <li>正确率 {Math.round(accuracy * 100)}%</li>
          <li>已答 {tally.total} 题</li>
          <li>{Math.max(0, config.timeLimitSec - Math.floor(elapsedMs / 1000))} 秒</li>
        </ul>
      </div>
      <div className={styles.timerTrack} role="progressbar" aria-label="本局剩余时间" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(100 - timerPercent)}>
        <div className={styles.timerFill} style={{ width: `${100 - timerPercent}%` }} />
      </div>
      {trial && <div className={styles.stage} data-phase={phase} data-level={levelIndex + 1} data-trial={trial.index} data-motion={motionEnabled ? 'on' : 'off'}>
        <StroopWord word={trial.word} ink={trial.ink} shake={feedbackKind === 'wrong'} />
        <ColorChoices options={trial.options} labels={config.labels} disabled={locked} state={choiceState} onChoose={answer} />
      </div>}
      <p className={styles.feedback} role="status" aria-live="polite">
        {feedback || `这一档 ${level.palette} 种颜色、${Math.round(level.incongruent * 100)}% 不一致。`}
      </p>
      <div className={styles.actions}>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => { finish('exit'); }}>中途退出</ActionLink>
      </div>
    </section>}

    {phase === 'result' && <section
      className={styles.result}
      aria-label="色词大作战完成结果"
      data-accuracy={accuracy}
      data-misses={tally.misses}
      data-trials={tally.total}
      data-interference={interference === null ? '' : Math.round(interference)}
      data-elapsed={elapsedMs}
      data-level={levelIndex + 1}
    >
      <p className={styles.eyebrow}>芽芽为你鼓掌</p>
      <h1>{accuracy >= 0.8 ? '眼睛真厉害！' : '一局练完啦！'}</h1>
      <p className={styles.lead}>{encouragement(tally)}</p>
      <dl className={styles.stats}>
        <div><dt>正确率</dt><dd>{Math.round(accuracy * 100)}%</dd></div>
        <div><dt>答对</dt><dd>{tally.correct}/{tally.total}</dd></div>
        <div><dt>点错</dt><dd>{tally.misses} 次</dd></div>
        <div><dt>干扰量</dt><dd>{interference === null ? '样本不足' : `${Math.round(interference)} ms`}</dd></div>
        <div><dt>一致 / 不一致</dt><dd>{tally.congruentRt.length} / {tally.incongruentRt.length}</dd></div>
        <div><dt>用时</dt><dd>{(elapsedMs / 1000).toFixed(1)} 秒</dd></div>
      </dl>
      <p className={styles.note}>成绩口径：{describeStroop(tally)}「一致 / 不一致」是算得出平均反应时的正确题数。浏览器计时，仅作趋势参考。</p>
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>再玩一次</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
