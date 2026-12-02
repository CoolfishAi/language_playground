'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import { createSpeechStream, type SpeechStream } from './auditory-speech';
import {
  NBACK_CONFIG, NBACK_LETTERS, NBACK_POSITIONS, adaptNbackLevel, createNbackTrials,
  describeNback, emptyNbackTally, initNbackTelemetry, letterAccuracy, makeNbackEvent,
  overallAccuracy, parseNbackConfig, positionAccuracy, pushNbackTelemetry, readNbackRecord,
  saveNbackTelemetry, tallyNback, trialCount, truthFor,
  type NbackAnswer, type NbackConfig, type NbackLevel, type NbackStream,
  type NbackTelemetryEvent, type NbackTrial,
} from './dual-nback-logic';
import styles from './dual-nback.module.css';

type Phase = 'intro' | 'playing' | 'result';

const encouragement = (accuracy: number, dual: boolean): string => {
  if (accuracy >= 0.9) return dual ? '两条线都能跟上，注意力像小雷达一样！' : '记得又准又稳，N 步前的变化都抓住了！';
  if (accuracy >= 0.7) return '大部分都判断对了，再稳一点就更厉害。';
  if (accuracy >= 0.5) return '已经抓到一半规律，慢慢来，先盯住位置这一条线。';
  return '别急，先只盯位置：和上一次比，一样就点「一样」。';
};

export function DualNbackGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<NbackConfig>(NBACK_CONFIG);
  const [levelIndex, setLevelIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [dual, setDual] = useState(false);
  const [trials, setTrials] = useState<NbackTrial[]>([]);
  const [index, setIndex] = useState(-1);
  const [lit, setLit] = useState<number | null>(null);
  const [answers, setAnswers] = useState<{ position: NbackAnswer | null; letter: NbackAnswer | null }>({
    position: null, letter: null,
  });
  const [tally, setTally] = useState(emptyNbackTally());
  const [elapsedMs, setElapsedMs] = useState(0);
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState('');
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [celebrating, setCelebrating] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);

  const configRef = useRef<NbackConfig>(NBACK_CONFIG);
  const levelIndexRef = useRef(0);
  const dualRef = useRef(false);
  const trialsRef = useRef<NbackTrial[]>([]);
  const positionAnswersRef = useRef<(NbackAnswer | null)[]>([]);
  const letterAnswersRef = useRef<(NbackAnswer | null)[]>([]);
  const indexRef = useRef(-1);
  const startRef = useRef<number | null>(null);
  const tickRef = useRef<number | null>(null);
  const litTimerRef = useRef<number | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const autoTimersRef = useRef<number[]>([]);
  const speechRef = useRef<SpeechStream | null>(null);
  const finishedRef = useRef(false);
  const finishRef = useRef<(type: 'end' | 'exit') => void>(() => {});
  const presentRef = useRef<(next: number) => void>(() => {});
  const respondRef = useRef<(stream: NbackStream, answer: NbackAnswer) => void>(() => {});

  const level: NbackLevel = config.levels[levelIndex] ?? config.levels[0];
  const activeTrial = index >= 0 && index < trials.length ? trials[index] : null;
  const activeTruth = activeTrial ? { position: truthFor(activeTrial, level.n, 'position'), letter: truthFor(activeTrial, level.n, 'letter') } : null;
  const presented = index >= 0 ? index + 1 : 0;

  const clearTrialTimers = useCallback((): void => {
    if (litTimerRef.current !== null) window.clearTimeout(litTimerRef.current);
    if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
    for (const timer of autoTimersRef.current) window.clearTimeout(timer);
    litTimerRef.current = null;
    feedbackTimerRef.current = null;
    autoTimersRef.current = [];
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initNbackTelemetry();
      const parsed = parseNbackConfig(window.location.search);
      configRef.current = parsed;
      const recent = readNbackRecord().recentAccuracy;
      const adjusted = adaptNbackLevel(recent, parsed.startLevel, parsed.levels.length);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      levelIndexRef.current = adjusted;
      setSpeechSupported(typeof window !== 'undefined' && 'speechSynthesis' in window);
      if (adjusted !== parsed.startLevel) {
        const type: NbackTelemetryEvent['type'] = adjusted > parsed.startLevel ? 'level_up' : 'level_down';
        pushNbackTelemetry(makeNbackEvent({
          type, config: parsed, levelIndex: adjusted, dual: false,
          trials: 20 + parsed.levels[adjusted].n, presented: 0,
          tally: emptyNbackTally(), elapsedMs: 0, accuracyOverride: 1,
        }));
        if (adjusted > parsed.startLevel) setCelebrating(true);
        setMessage(adjusted > parsed.startLevel
          ? '上一局判断得准！这次 N 更大，或者节奏更快。'
          : '这次把 N 调小一点，先把规则摸熟。');
      } else {
        setMessage('先拿位置练熟：和 N 次前的位置一样，就点「一样」。');
      }
    });
    void runtime.getRepository().readSettings()
      .then(settings => { if (active) setMotionEnabled(settings.motionEnabled); })
      .catch(() => {});
    return () => { active = false; };
  }, [runtime]);

  useEffect(() => () => {
    if (tickRef.current !== null) window.clearInterval(tickRef.current);
    clearTrialTimers();
    speechRef.current?.cancel();
  }, [clearTrialTimers]);

  const finish = useCallback((type: 'end' | 'exit'): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (tickRef.current !== null) { window.clearInterval(tickRef.current); tickRef.current = null; }
    clearTrialTimers();
    speechRef.current?.cancel();
    const elapsed = Math.round(startRef.current === null ? 0 : Date.now() - startRef.current);
    const count = trialsRef.current.length;
    const completed = Math.min(count, Math.max(0, indexRef.current + 1));
    const result = tallyNback(
      trialsRef.current, configRef.current.levels[levelIndexRef.current].n, completed,
      positionAnswersRef.current, letterAnswersRef.current, dualRef.current,
    );
    const event = makeNbackEvent({
      type, config: configRef.current, levelIndex: levelIndexRef.current, dual: dualRef.current,
      trials: count, presented: completed, tally: result, elapsedMs: elapsed,
    });
    pushNbackTelemetry(event);
    saveNbackTelemetry(event);
    setTally(result);
    setElapsedMs(elapsed);
    setLit(null);
    if (type === 'end') setPhase('result');
  }, [clearTrialTimers]);
  useEffect(() => { finishRef.current = finish; }, [finish]);

  const respond = useCallback((stream: NbackStream, answer: NbackAnswer): void => {
    if (finishedRef.current || phase !== 'playing') return;
    const current = indexRef.current;
    const trial = trialsRef.current[current];
    if (!trial) return;
    const n = configRef.current.levels[levelIndexRef.current].n;
    if (current < n) {
      setFeedback('前几步是热身，先跟着看，不用点。');
      return;
    }
    const already = stream === 'position' ? positionAnswersRef.current[current] : letterAnswersRef.current[current];
    if (already !== null) return;
    if (stream === 'letter' && !dualRef.current) return;
    const truth = stream === 'position' ? trial.posMatch : trial.letterMatch;
    const correct = answer === (truth ? 'same' : 'diff');
    if (stream === 'position') {
      positionAnswersRef.current[current] = answer;
      setAnswers(prev => ({ ...prev, position: answer }));
    } else {
      letterAnswersRef.current[current] = answer;
      setAnswers(prev => ({ ...prev, letter: answer }));
    }
    const nextTally = tallyNback(
      trialsRef.current, n, current + 1,
      positionAnswersRef.current, letterAnswersRef.current, dualRef.current,
    );
    setTally(nextTally);
    setFeedback(correct ? '答对啦 ✓' : `这次其实${truth ? '一样' : '不一样'}，记住这个感觉。`);
    if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => { setFeedback(''); }, 900);
  }, [phase]);
  useEffect(() => { respondRef.current = respond; }, [respond]);

  const present = useCallback((next: number): void => {
    if (finishedRef.current) return;
    const list = trialsRef.current;
    if (next < 0 || next >= list.length) return;
    const trial = list[next];
    const activeLevel = configRef.current.levels[levelIndexRef.current];
    indexRef.current = next;
    setIndex(next);
    setAnswers({ position: null, letter: null });
    setFeedback('');
    setLit(trial.position);
    if (litTimerRef.current !== null) window.clearTimeout(litTimerRef.current);
    litTimerRef.current = window.setTimeout(() => { setLit(null); }, Math.min(700, Math.round(activeLevel.trialMs / 2)));
    if (configRef.current.voice && speechRef.current?.supported) {
      speechRef.current.speak(NBACK_LETTERS[trial.letter], 1);
    }
    if (next >= activeLevel.n) {
      if (configRef.current.autosolve) {
        const delay = 240;
        autoTimersRef.current.push(window.setTimeout(() => {
          respondRef.current('position', trial.posMatch ? 'same' : 'diff');
        }, delay));
        if (dualRef.current) {
          autoTimersRef.current.push(window.setTimeout(() => {
            respondRef.current('letter', trial.letterMatch ? 'same' : 'diff');
          }, delay + 60));
        }
      }
      if (configRef.current.wrongFirst && next === activeLevel.n) {
        autoTimersRef.current.push(window.setTimeout(() => {
          respondRef.current('position', trial.posMatch ? 'diff' : 'same');
        }, 120));
      }
    }
  }, []);
  useEffect(() => { presentRef.current = present; }, [present]);

  const start = (requestDual: boolean): void => {
    const activeConfig = configRef.current;
    const useDual = requestDual && activeConfig.dualAllowed;
    const activeLevel = activeConfig.levels[levelIndexRef.current];
    dualRef.current = useDual;
    setDual(useDual);
    finishedRef.current = false;
    const list = createNbackTrials(activeLevel.n, trialCount(activeConfig, activeLevel), activeConfig.seed);
    trialsRef.current = list;
    positionAnswersRef.current = new Array<NbackAnswer | null>(list.length).fill(null);
    letterAnswersRef.current = new Array<NbackAnswer | null>(list.length).fill(null);
    indexRef.current = -1;
    speechRef.current = createSpeechStream(activeConfig.voice);
    setSpeechSupported(speechRef.current.supported);
    setTrials(list);
    setIndex(-1);
    setAnswers({ position: null, letter: null });
    setTally(emptyNbackTally(useDual));
    setElapsedMs(0);
    setLit(null);
    setFeedback('');
    setPhase('playing');
    startRef.current = Date.now();
    if (tickRef.current !== null) window.clearInterval(tickRef.current);
    tickRef.current = window.setInterval(() => {
      if (startRef.current === null) return;
      const elapsed = Date.now() - startRef.current;
      setElapsedMs(elapsed);
      const next = Math.floor(elapsed / activeLevel.trialMs);
      if (next > indexRef.current) {
        if (next >= trialsRef.current.length) { finishRef.current('end'); return; }
        presentRef.current(next);
      }
      if (activeConfig.timeLimitSec > 0 && elapsed >= activeConfig.timeLimitSec * 1000) {
        finishRef.current('end');
      }
    }, 100);
    pushNbackTelemetry(makeNbackEvent({
      type: 'start', config: activeConfig, levelIndex: levelIndexRef.current, dual: useDual,
      trials: list.length, presented: 0, tally: emptyNbackTally(useDual), elapsedMs: 0, accuracyOverride: 1,
    }));
    presentRef.current(0);
  };

  const accuracy = overallAccuracy(tally);
  const missed = tally.wrongPos + tally.missedPos
    + (tally.dual ? tally.wrongLetter + tally.missedLetter : 0);

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.intro}>
      <p className={styles.eyebrow}>专注力选题 C5 · 工作记忆 n-back</p>
      <h1>双流小侦探·n-back</h1>
      <p className={styles.lead}>每次亮一个格子、读一个字母，看看它和 N 次前是不是一样。</p>
      <div className={styles.demo} aria-hidden="true">
        <span className={styles.demoGrid}>
          <i /><i data-lit="true" /><i /><i /><i /><i /><i /><i /><i />
        </span>
        <span className={styles.demoLetter}>A</span>
      </div>
      <p className={styles.note}>
        N=1 就是和上一次比；判断对了会亮 ✓，漏答和点错都算一次。<br />
        默认只练位置这一条线；双流挑战会同时加一条字母线，需要家长陪同（适合 10 岁以上）。
      </p>
      {config.voice && !speechSupported && phase === 'intro' && <p className={styles.note}>这台设备没有可用的语音，字母线会静默，建议先用位置单流。</p>}
      {celebrating && <p className={styles.celebration}>升级啦！这次 N 更大、节奏更快 ✨</p>}
      {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={() => { start(false); }}>开始单流</ChildButton>
        {config.dualAllowed && <ChildButton variant="secondary" size="large" onClick={() => { start(true); }}>开始双流挑战（家长陪同）</ChildButton>}
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}

    {phase === 'playing' && <section className={styles.boardCard} aria-label="n-back 游戏">
      <div className={styles.boardHead}>
        <div>
          <p className={styles.eyebrow}>{dual ? '双流挑战' : '单流位置'} · 第 {levelIndex + 1} 档 · N={level.n}</p>
          <h2>{dual ? '位置 + 字母，两条线都要判断' : '这个位置，和 N 次前一样吗？'}</h2>
        </div>
        <p className={styles.status}>第 {presented}/{trials.length} 步 · 准确率 {(accuracy * 100).toFixed(0)}%</p>
      </div>

      <div
        className={styles.stage}
        data-phase={lit === null ? 'response' : 'show'}
        data-level={levelIndex + 1}
        data-n={level.n}
        data-dual={dual ? '1' : '0'}
        data-trial={presented}
        data-trials={trials.length}
        data-trial-ms={level.trialMs}
        data-index={index}
        data-scored={!activeTruth || activeTruth.position === null ? 'warmup' : 'scored'}
        data-position={activeTrial?.position ?? -1}
        data-letter={activeTrial ? NBACK_LETTERS[activeTrial.letter] : ''}
        data-truth-pos={activeTruth ? (activeTruth.position === null ? 'warmup' : activeTruth.position ? 'same' : 'diff') : 'warmup'}
        data-truth-letter={activeTruth ? (activeTruth.letter === null ? 'warmup' : activeTruth.letter ? 'same' : 'diff') : 'warmup'}
        data-answer-pos={answers.position ?? 'none'}
        data-answer-letter={answers.letter ?? 'none'}
        data-scorable={tally.scorable}
        data-correct-pos={tally.correctPos}
        data-correct-letter={tally.correctLetter}
        data-accuracy={accuracy}
        data-elapsed={Math.round(elapsedMs / 1000)}
        data-motion={motionEnabled ? 'on' : 'off'}
        role="group"
        aria-label="3 乘 3 位置与字母 n-back"
      >
        <div className={styles.grid} aria-label="位置方格">
          {Array.from({ length: NBACK_POSITIONS }, (_, position) =>
            <span
              key={position}
              className={styles.cell}
              data-position-index={position}
              data-lit={lit === position || undefined}
              aria-hidden="true"
            />)}
        </div>
        <p className={styles.speaker} aria-live="polite">
          {config.voice ? (speechSupported ? '🔊 听字母…' : '🔇 语音不可用') : '🔇 语音已关闭'}
        </p>
      </div>

      <div className={styles.responses}>
        <div className={styles.responseRow}>
          <span className={styles.responseLabel}>位置：和 {level.n} 步前一样吗？</span>
          <div className={styles.responseButtons}>
            <button type="button" className={styles.answerButton} data-answer="same" aria-label="位置 一样" disabled={answers.position !== null || presented <= level.n} onClick={() => { respond('position', 'same'); }}>一样</button>
            <button type="button" className={styles.answerButton} data-answer="diff" aria-label="位置 不一样" disabled={answers.position !== null || presented <= level.n} onClick={() => { respond('position', 'diff'); }}>不一样</button>
          </div>
        </div>
        {dual && <div className={styles.responseRow}>
          <span className={styles.responseLabel}>字母：和 {level.n} 步前一样吗？</span>
          <div className={styles.responseButtons}>
            <button type="button" className={styles.answerButton} data-answer="same" aria-label="字母 一样" disabled={answers.letter !== null || presented <= level.n} onClick={() => { respond('letter', 'same'); }}>一样</button>
            <button type="button" className={styles.answerButton} data-answer="diff" aria-label="字母 不一样" disabled={answers.letter !== null || presented <= level.n} onClick={() => { respond('letter', 'diff'); }}>不一样</button>
          </div>
        </div>}
      </div>

      <p className={styles.feedback} role="status" aria-live="polite">
        {presented <= level.n ? `热身 ${presented}/${level.n}：先跟着看，不用点。` : feedback || '听完就判断，别等太久。'}
      </p>
      <div className={styles.actions}>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => { finish('exit'); }}>中途退出</ActionLink>
      </div>
    </section>}

    {phase === 'result' && <section
      className={styles.result}
      aria-label="双流小侦探完成结果"
      data-accuracy={accuracy}
      data-position-accuracy={positionAccuracy(tally)}
      data-letter-accuracy={letterAccuracy(tally)}
      data-dual={tally.dual ? '1' : '0'}
      data-scorable={tally.scorable}
      data-missed={missed}
      data-elapsed={elapsedMs}
      data-level={levelIndex + 1}
    >
      <p className={styles.eyebrow}>小侦探收工</p>
      <h1>判断得真不错！</h1>
      <p className={styles.lead}>{encouragement(accuracy, dual)}</p>
      <dl className={styles.stats}>
        <div><dt>{dual ? '位置正确率' : '正确率'}</dt><dd>{(positionAccuracy(tally) * 100).toFixed(0)}%</dd></div>
        {dual && <div><dt>字母正确率</dt><dd>{(letterAccuracy(tally) * 100).toFixed(0)}%</dd></div>}
        <div><dt>综合成绩</dt><dd>{(overallAccuracy(tally) * 100).toFixed(0)}%</dd></div>
        <div><dt>通关档位</dt><dd>第 {levelIndex + 1} 档 · N={level.n}</dd></div>
        <div><dt>判断步数</dt><dd>{tally.scorable}</dd></div>
        <div><dt>漏答/点错</dt><dd>{missed}</dd></div>
        <div><dt>用时</dt><dd>{(elapsedMs / 1000).toFixed(1)} 秒</dd></div>
      </dl>
      <p className={styles.note}>成绩口径：{describeNback(tally)}。n-back 只是注意力练习，不作为智力或诊断评价。</p>
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={() => { start(false); }}>再玩一次</ChildButton>
        {config.dualAllowed && <ChildButton variant="secondary" size="large" onClick={() => { start(true); }}>再来双流</ChildButton>}
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
