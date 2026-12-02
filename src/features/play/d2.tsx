'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import {
  accuracyStroop, colorName, createTrialBlock, describeStroop, emptyStroopTally,
  formatMs, judgeStroop, recordStroopSample, switchCostStroop,
  type StroopColorId, type StroopTally, type StroopTrial,
} from './stroop-logic';
import {
  D2_CONFIG, D2_WARMUP_TRIALS, adaptD2Level, d2SwitchCount, d2TrialKind,
  initD2Telemetry, isD2Warmup, makeD2Event, parseD2Config, pushD2Telemetry, readD2Record,
  registerD2Answer, ruleHint, ruleLabel, saveD2Telemetry, toggleD2Rule, initialD2Window,
  type D2Config, type D2Window,
} from './d2-logic';
import { ColorChoices, StroopDemo, StroopWord } from './stroop-stage';
import styles from './stroop.module.css';

type Phase = 'intro' | 'playing' | 'result';
type FeedbackKind = '' | 'correct' | 'wrong';
type ChoiceState = Partial<Record<StroopColorId, 'correct' | 'wrong'>>;

const encouragement = (tally: StroopTally): string => {
  if (tally.total === 0) return '下一局先看清横幅：这一轮让你看字色还是看字义。';
  if (accuracyStroop(tally) >= 0.9) return '规则换来换去也没把你绕晕，切换得真快！';
  if (accuracyStroop(tally) >= 0.7) return '大部分都跟上了，换规则后的第一下再稳一点。';
  return '换规则时先停半秒，看清横幅再点，会越来越顺。';
};

export function ReverseStroopGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<D2Config>(D2_CONFIG);
  const [levelIndex, setLevelIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [trial, setTrial] = useState<StroopTrial | null>(null);
  const [tally, setTally] = useState<StroopTally>(emptyStroopTally());
  const [ruleWindow, setRuleWindow] = useState<D2Window>(initialD2Window());
  const [elapsedMs, setElapsedMs] = useState(0);
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState('');
  const [feedbackKind, setFeedbackKind] = useState<FeedbackKind>('');
  const [choiceState, setChoiceState] = useState<ChoiceState>({});
  const [locked, setLocked] = useState(false);
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [celebrating, setCelebrating] = useState(false);
  const [switchPulse, setSwitchPulse] = useState(false);

  const configRef = useRef<D2Config>(D2_CONFIG);
  const levelIndexRef = useRef(0);
  const tallyRef = useRef<StroopTally>(emptyStroopTally());
  const trialRef = useRef<StroopTrial | null>(null);
  const trialRuleRef = useRef<'ink' | 'meaning'>('ink');
  const ruleWindowRef = useRef<D2Window>(initialD2Window());
  const blockRef = useRef<StroopTrial[]>([]);
  const blockIndexRef = useRef(0);
  const trialNumberRef = useRef(0);
  const trialStartRef = useRef(0);
  const startRef = useRef<number | null>(null);
  const tickRef = useRef<number | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const autoTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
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
    if (pulseTimerRef.current !== null) { window.clearTimeout(pulseTimerRef.current); pulseTimerRef.current = null; }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initD2Telemetry();
      const parsed = parseD2Config(window.location.search);
      configRef.current = parsed;
      const recent = readD2Record().recentAccuracy;
      const adjusted = adaptD2Level(recent, parsed.startLevel);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      levelIndexRef.current = adjusted;
      if (adjusted !== parsed.startLevel) {
        const type = adjusted > parsed.startLevel ? 'level_up' : 'level_down';
        pushD2Telemetry(makeD2Event({
          type, config: parsed, levelIndex: adjusted, tally: emptyStroopTally(),
          window: initialD2Window(), elapsedMs: 0, accuracy: recent[recent.length - 1] ?? 1,
        }));
        if (adjusted > parsed.startLevel) setCelebrating(true);
        setMessage(adjusted > parsed.startLevel
          ? '上一局跟得上变化，这次颜色更多、干扰更强。'
          : '这次颜色少一点，先练「规则变了马上跟上」。');
      } else {
        setMessage('横幅写着看字色还是看字义，每 10 秒换一次，换完先有两个热身题。');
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
    if (feedbackTimerRef.current !== null) { window.clearTimeout(feedbackTimerRef.current); feedbackTimerRef.current = null; }
    const activeLevel = configRef.current.levels[levelIndexRef.current] ?? configRef.current.levels[0];
    if (blockIndexRef.current >= blockRef.current.length) {
      blockRef.current = createTrialBlock(Math.random, activeLevel, 8);
      blockIndexRef.current = 0;
    }
    const nextTrial = blockRef.current[blockIndexRef.current];
    blockIndexRef.current += 1;
    trialNumberRef.current += 1;
    trialRef.current = nextTrial;
    trialRuleRef.current = ruleWindowRef.current.rule;
    setTrial(nextTrial);
    setFeedback('');
    setFeedbackKind('');
    setChoiceState({});
    setLocked(false);
    lockedRef.current = false;
    trialStartRef.current = performance.now();
    const activeConfig = configRef.current;
    if (activeConfig.wrongFirst && trialNumberRef.current === D2_WARMUP_TRIALS + 1) {
      const expected = trialRuleRef.current === 'ink' ? nextTrial.ink : nextTrial.word;
      const wrong = nextTrial.options.find(option => option !== expected);
      if (wrong) autoTimerRef.current = window.setTimeout(() => answerRef.current(wrong), 420);
    } else if (activeConfig.autosolve) {
      const expected = trialRuleRef.current === 'ink' ? nextTrial.ink : nextTrial.word;
      autoTimerRef.current = window.setTimeout(() => answerRef.current(expected), 280);
    }
  }, []);
  useEffect(() => { beginTrialRef.current = beginTrial; }, [beginTrial]);

  const finish = useCallback((type: 'end' | 'exit'): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearTimers();
    const elapsed = Math.round(startRef.current === null ? 0 : Date.now() - startRef.current);
    const event = makeD2Event({
      type, config: configRef.current, levelIndex: levelIndexRef.current,
      tally: tallyRef.current, window: ruleWindowRef.current, elapsedMs: elapsed,
    });
    pushD2Telemetry(event);
    saveD2Telemetry(event);
    setTally(tallyRef.current);
    setElapsedMs(elapsed);
    if (type === 'end') setPhase('result');
  }, [clearTimers]);
  useEffect(() => { finishRef.current = finish; }, [finish]);

  const applyRuleSwitch = useCallback((targetSwitches: number): void => {
    let next = ruleWindowRef.current;
    while (next.switches < targetSwitches) next = toggleD2Rule(next);
    ruleWindowRef.current = next;
    setRuleWindow(next);
    setSwitchPulse(true);
    if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = window.setTimeout(() => setSwitchPulse(false), 1600);
    if (!lockedRef.current) beginTrialRef.current();
  }, []);

  const answer = useCallback((choice: StroopColorId): void => {
    if (finishedRef.current || lockedRef.current) return;
    const activeTrial = trialRef.current;
    if (!activeTrial) return;
    lockedRef.current = true;
    setLocked(true);
    const activeWindow = ruleWindowRef.current;
    const rule = trialRuleRef.current;
    const expected = rule === 'ink' ? activeTrial.ink : activeTrial.word;
    const correct = judgeStroop(activeTrial, rule, choice);
    const nextTally = recordStroopSample(tallyRef.current, {
      congruent: activeTrial.congruent,
      correct,
      rtMs: Math.max(0, performance.now() - trialStartRef.current),
      scored: !isD2Warmup(activeWindow),
      kind: d2TrialKind(activeWindow),
    });
    tallyRef.current = nextTally;
    setTally(nextTally);
    const afterAnswer = registerD2Answer(activeWindow);
    ruleWindowRef.current = afterAnswer;
    setRuleWindow(afterAnswer);
    if (isD2Warmup(activeWindow)) {
      setFeedback(`热身题：这一轮${ruleLabel(rule)}，答案应该是${colorName(expected)}。`);
      setFeedbackKind('');
    } else if (correct) {
      setFeedbackKind('correct');
      setFeedback(`对！按「${ruleLabel(rule)}」看，就是${colorName(expected)}。`);
    } else {
      setFeedbackKind('wrong');
      setFeedback(`这轮要${ruleLabel(rule)}，正确答案是${colorName(expected)}。`);
    }
    const state: ChoiceState = correct
      ? { [expected]: 'correct' }
      : { [choice]: 'wrong', [expected]: 'correct' };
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
    setSwitchPulse(false);
    blockRef.current = [];
    blockIndexRef.current = 0;
    trialNumberRef.current = 0;
    ruleWindowRef.current = initialD2Window();
    setRuleWindow(initialD2Window());
    startRef.current = Date.now();
    setPhase('playing');
    pushD2Telemetry(makeD2Event({
      type: 'start', config: configRef.current, levelIndex: levelIndexRef.current,
      tally: emptyStroopTally(), window: initialD2Window(), elapsedMs: 0, accuracy: 1,
    }));
    if (tickRef.current !== null) window.clearInterval(tickRef.current);
    tickRef.current = window.setInterval(() => {
      if (startRef.current === null) return;
      const elapsed = Date.now() - startRef.current;
      setElapsedMs(elapsed);
      const target = d2SwitchCount(elapsed, configRef.current.switchEverySec);
      if (target > ruleWindowRef.current.switches) applyRuleSwitch(target);
      if (elapsed >= configRef.current.timeLimitSec * 1000) finishRef.current('end');
    }, 200);
    beginTrialRef.current();
  };

  const accuracy = accuracyStroop(tally);
  const switchCost = switchCostStroop(tally);
  const timerPercent = config.timeLimitSec === 0 ? 0
    : Math.min(100, (elapsedMs / (config.timeLimitSec * 1000)) * 100);

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.intro}>
      <p className={styles.eyebrow}>专注力选题 D2 · 认知灵活性</p>
      <h1>反转 Stroop·读字</h1>
      <p className={styles.lead}>这次有时要按「字写的意思」点颜色，有时又要改回「字的颜色」，规则每 {config.switchEverySec} 秒换一次。</p>
      <StroopDemo />
      <p className={styles.note}>横幅是唯一的规则提示，换规则后的前两个题只是热身、不计成绩。成绩看正确率，另外单独记录换规则后头几个题慢了多少（切换代价）。</p>
      {celebrating && <p className={styles.celebration}>升级啦！这次更有挑战性 ✨</p>}
      {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>开始换规则</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}

    {phase === 'playing' && <section className={styles.boardCard} aria-label="反转 Stroop 游戏">
      <div className={styles.boardHead}>
        <div>
          <p className={styles.eyebrow}>反转 Stroop · 第 {levelIndex + 1} 档</p>
          <h2>{ruleLabel(ruleWindow.rule)} · {ruleHint(ruleWindow.rule)}</h2>
        </div>
        <ul className={styles.hud}>
          <li>正确率 {Math.round(accuracy * 100)}%</li>
          <li>已答 {tally.total} 题</li>
          <li>换了 {ruleWindow.switches} 次</li>
          <li>{Math.max(0, config.timeLimitSec - Math.floor(elapsedMs / 1000))} 秒</li>
        </ul>
      </div>
      <p className={styles.ruleBanner} data-switching={switchPulse || undefined} data-rule={ruleWindow.rule} role="status" aria-live="polite">
        {switchPulse ? `规则变了：现在${ruleLabel(ruleWindow.rule)}` : `这一轮：${ruleLabel(ruleWindow.rule)}（每 ${config.switchEverySec} 秒换一次）`}
      </p>
      <div className={styles.timerTrack} role="progressbar" aria-label="本局剩余时间" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(100 - timerPercent)}>
        <div className={styles.timerFill} style={{ width: `${100 - timerPercent}%` }} />
      </div>
      {trial && <div className={styles.stage} data-phase={phase} data-level={levelIndex + 1} data-trial={trial.index} data-rule={ruleWindow.rule} data-motion={motionEnabled ? 'on' : 'off'}>
        <StroopWord word={trial.word} ink={trial.ink} hint={ruleHint(ruleWindow.rule)} shake={feedbackKind === 'wrong'} />
        <ColorChoices options={trial.options} labels={config.labels} disabled={locked} state={choiceState} groupLabel={`按${ruleLabel(ruleWindow.rule)}选颜色`} onChoose={answer} />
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
      aria-label="反转 Stroop 完成结果"
      data-accuracy={accuracy}
      data-misses={tally.misses}
      data-trials={tally.total}
      data-switches={ruleWindow.switches}
      data-switch-cost={switchCost === null ? '' : Math.round(switchCost)}
      data-elapsed={elapsedMs}
      data-level={levelIndex + 1}
    >
      <p className={styles.eyebrow}>芽芽为你鼓掌</p>
      <h1>{accuracy >= 0.8 ? '规则切换也难不倒你！' : '一局练完啦！'}</h1>
      <p className={styles.lead}>{encouragement(tally)}</p>
      <dl className={styles.stats}>
        <div><dt>正确率</dt><dd>{Math.round(accuracy * 100)}%</dd></div>
        <div><dt>答对</dt><dd>{tally.correct}/{tally.total}</dd></div>
        <div><dt>点错</dt><dd>{tally.misses} 次</dd></div>
        <div><dt>切换代价</dt><dd>{switchCost === null ? '样本不足' : `${Math.round(switchCost)} ms`}</dd></div>
        <div><dt>换规则</dt><dd>{ruleWindow.switches} 次</dd></div>
        <div><dt>热身题</dt><dd>每次 {D2_WARMUP_TRIALS} 个不计分</dd></div>
      </dl>
      <p className={styles.note}>成绩口径：{describeStroop(tally)}切换代价 = 换规则后前 5 个计分试次 − 稳定期平均反应时（{formatMs(switchCost)}）。浏览器计时，仅作趋势参考。</p>
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>再玩一次</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
