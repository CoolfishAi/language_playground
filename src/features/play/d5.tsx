'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import {
  adaptD5Level, averageD5Rt, buildD5Round, describeD5, d5Accuracy, emptyD5Tally,
  explainD5, initD5Telemetry, judgeD5, makeD5Event, parseD5Config, pushD5Telemetry,
  readD5Record, recordD5Sample, saveD5Telemetry,
  type D5Config, type D5Round, type D5Tally,
} from './d5-logic';
import styles from './d5.module.css';

type Phase = 'intro' | 'playing' | 'result';
type FeedbackKind = '' | 'correct' | 'wrong';

export function SequenceGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<D5Config>(parseD5Config(''));
  const [levelIndex, setLevelIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [round, setRound] = useState<D5Round | null>(null);
  const [tally, setTally] = useState<D5Tally>(emptyD5Tally());
  const [elapsedMs, setElapsedMs] = useState(0);
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState('');
  const [feedbackKind, setFeedbackKind] = useState<FeedbackKind>('');
  const [wrongChoice, setWrongChoice] = useState<number | null>(null);
  const [locked, setLocked] = useState(false);
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [celebrating, setCelebrating] = useState(false);

  const configRef = useRef(config);
  const levelIndexRef = useRef(0);
  const tallyRef = useRef<D5Tally>(emptyD5Tally());
  const roundRef = useRef<D5Round | null>(null);
  const roundNumberRef = useRef(0);
  const roundStartRef = useRef(0);
  const startRef = useRef<number | null>(null);
  const tickRef = useRef<number | null>(null);
  const nextTimerRef = useRef<number | null>(null);
  const autoTimerRef = useRef<number | null>(null);
  const lockedRef = useRef(false);
  const finishedRef = useRef(false);
  const beginRoundRef = useRef<() => void>(() => {});
  const answerRef = useRef<(choice: number) => void>(() => {});
  const finishRef = useRef<(type: 'end' | 'exit') => void>(() => {});

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initD5Telemetry();
      const parsed = parseD5Config(window.location.search);
      configRef.current = parsed;
      const recent = readD5Record().recentAccuracy;
      const adjusted = adaptD5Level(recent, parsed.startLevel);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      levelIndexRef.current = adjusted;
      if (adjusted !== parsed.startLevel) {
        const type = adjusted > parsed.startLevel ? 'level_up' : 'level_down';
        pushD5Telemetry(makeD5Event({
          type, config: parsed, levelIndex: adjusted, tally: emptyD5Tally(), elapsedMs: 0,
          accuracy: recent[recent.length - 1] ?? 1,
        }));
        if (adjusted > parsed.startLevel) setCelebrating(true);
        setMessage(adjusted > parsed.startLevel ? '上一局找得又快又准，这次数更大、规律更多。' : '这次数域小一点，先练熟等差和交替。');
      } else {
        setMessage('先看相邻两个数差多少，再往前推一个。');
      }
    });
    void runtime.getRepository().readSettings()
      .then(settings => { if (active) setMotionEnabled(settings.motionEnabled); })
      .catch(() => {});
    return () => { active = false; };
  }, [runtime]);

  const clearTimers = useCallback((): void => {
    if (tickRef.current !== null) { window.clearInterval(tickRef.current); tickRef.current = null; }
    if (nextTimerRef.current !== null) { window.clearTimeout(nextTimerRef.current); nextTimerRef.current = null; }
    if (autoTimerRef.current !== null) { window.clearTimeout(autoTimerRef.current); autoTimerRef.current = null; }
  }, []);

  useEffect(() => () => { clearTimers(); }, [clearTimers]);

  const spec = config.levels[levelIndex] ?? config.levels[0];

  const finish = useCallback((type: 'end' | 'exit'): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearTimers();
    const elapsed = Math.round(startRef.current === null ? 0 : Date.now() - startRef.current);
    const event = makeD5Event({
      type, config: configRef.current, levelIndex: levelIndexRef.current,
      tally: tallyRef.current, elapsedMs: elapsed,
    });
    pushD5Telemetry(event);
    saveD5Telemetry(event);
    setTally(tallyRef.current);
    setElapsedMs(elapsed);
    if (type === 'end') setPhase('result');
  }, [clearTimers]);
  useEffect(() => { finishRef.current = finish; }, [finish]);

  const beginRound = useCallback((): void => {
    if (finishedRef.current) return;
    if (autoTimerRef.current !== null) { window.clearTimeout(autoTimerRef.current); autoTimerRef.current = null; }
    const activeSpec = configRef.current.levels[levelIndexRef.current] ?? configRef.current.levels[0];
    roundNumberRef.current += 1;
    const next = buildD5Round(roundNumberRef.current, activeSpec, Math.random());
    roundRef.current = next;
    setRound(next);
    setFeedback('');
    setFeedbackKind('');
    setWrongChoice(null);
    setLocked(false);
    lockedRef.current = false;
    roundStartRef.current = performance.now();
    if (configRef.current.autosolve) {
      autoTimerRef.current = window.setTimeout(() => answerRef.current(next.answer), 300);
    }
  }, []);
  useEffect(() => { beginRoundRef.current = beginRound; }, [beginRound]);

  const answer = useCallback((choice: number): void => {
    if (finishedRef.current || lockedRef.current) return;
    const active = roundRef.current;
    if (!active) return;
    lockedRef.current = true;
    setLocked(true);
    const rtMs = Math.max(0, performance.now() - roundStartRef.current);
    const correct = judgeD5(active, choice);
    const nextTally = recordD5Sample(tallyRef.current, correct, rtMs);
    tallyRef.current = nextTally;
    setTally(nextTally);
    setFeedbackKind(correct ? 'correct' : 'wrong');
    if (correct) {
      setFeedback('答对啦！');
    } else {
      setWrongChoice(choice);
      setFeedback(`正确答案是 ${active.answer}。${explainD5(active.family)}`);
    }
    nextTimerRef.current = window.setTimeout(() => { beginRoundRef.current(); }, correct ? 520 : 1600);
  }, []);
  useEffect(() => { answerRef.current = answer; }, [answer]);

  const start = (): void => {
    finishedRef.current = false;
    tallyRef.current = emptyD5Tally();
    roundNumberRef.current = 0;
    roundRef.current = null;
    setTally(emptyD5Tally());
    setRound(null);
    setElapsedMs(0);
    setFeedback('');
    setFeedbackKind('');
    setWrongChoice(null);
    startRef.current = Date.now();
    setPhase('playing');
    pushD5Telemetry(makeD5Event({
      type: 'start', config: configRef.current, levelIndex: levelIndexRef.current,
      tally: emptyD5Tally(), elapsedMs: 0, accuracy: 1,
    }));
    if (tickRef.current !== null) window.clearInterval(tickRef.current);
    tickRef.current = window.setInterval(() => {
      if (startRef.current === null) return;
      const elapsed = Date.now() - startRef.current;
      setElapsedMs(elapsed);
      if (elapsed >= configRef.current.timeLimitSec * 1000) finishRef.current('end');
    }, 200);
    beginRoundRef.current();
  };

  const accuracy = d5Accuracy(tally);
  const averageRt = averageD5Rt(tally);
  const timerPercent = Math.min(100, (elapsedMs / (config.timeLimitSec * 1000)) * 100);

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.intro}>
      <p className={styles.eyebrow}>专注力选题 D5 · 规律推理</p>
      <h1>找规律·数字接龙</h1>
      <p className={styles.lead}>一排骨牌排好队，最后一张藏起来了。找出规律，从四个选项里挑出下一个数。</p>
      <div className={styles.demo} aria-hidden="true">
        <span className={styles.demoTerm}>2</span>
        <span className={styles.demoTerm}>4</span>
        <span className={styles.demoTerm}>6</span>
        <span className={styles.demoTerm}>8</span>
        <span className={styles.demoTerm}>?</span>
      </div>
      <p className={styles.note}>单局 60 秒。数域随年级放大，规律从等差扩到交替、平方和「乘 2 加 1」。答错会立刻给出正确答案和规律解释。成绩看正确率和平均用时。</p>
      {celebrating && <p className={styles.celebration}>升级啦！这次数更大、规律更多 ✨</p>}
      {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>开始接龙</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}

    {phase === 'playing' && <section className={styles.boardCard} aria-label="找规律数字接龙游戏">
      <div className={styles.boardHead}>
        <div>
          <p className={styles.eyebrow}>找规律 · 第 {levelIndex + 1} 档</p>
          <h2>下一个数是多少？</h2>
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
      {round && <div className={styles.stage} data-family={round.family} data-motion={motionEnabled ? 'on' : 'off'}>
        <ol className={styles.terms} aria-label="数列">
          {round.terms.map((term, index) => <li key={`${round.index}-${index}`} className={styles.term}>{term}</li>)}
          <li className={`${styles.term} ${styles.blank}`} aria-label="要填的数">?</li>
        </ol>
        <div className={styles.options}>
          {round.options.map(option => <button
            key={option}
            type="button"
            className={styles.option}
            data-option={option}
            data-state={wrongChoice === option ? 'wrong' : (feedbackKind !== '' && option === round.answer ? 'correct' : undefined)}
            disabled={locked}
            onClick={() => answer(option)}
          >{option}</button>)}
        </div>
        <p className={styles.feedback} role="status" aria-live="polite">{feedback || `这一档数最大到 ${spec.max}，规律：${spec.families.map(explainD5).join(' ')}`}</p>
      </div>}
      <div className={styles.actions}>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => { finish('exit'); }}>中途退出</ActionLink>
      </div>
    </section>}

    {phase === 'result' && <section
      className={styles.result}
      aria-label="找规律数字接龙完成结果"
      data-accuracy={accuracy}
      data-trials={tally.total}
      data-misses={tally.misses}
      data-average-rt={averageRt === null ? '' : averageRt}
      data-elapsed={elapsedMs}
      data-level={levelIndex + 1}
    >
      <p className={styles.eyebrow}>芽芽为你鼓掌</p>
      <h1>{accuracy >= 0.8 ? '规律抓得真准！' : '一局接完啦！'}</h1>
      <p className={styles.lead}>{accuracy >= 0.8 ? '数列换了花样也没骗过你，下一步算得又稳又快。' : '先算相邻两个数的差，规律露出来就快了。'}</p>
      <dl className={styles.stats}>
        <div><dt>正确率</dt><dd>{Math.round(accuracy * 100)}%</dd></div>
        <div><dt>答对</dt><dd>{tally.correct}/{tally.total}</dd></div>
        <div><dt>答错</dt><dd>{tally.misses} 次</dd></div>
        <div><dt>平均用时</dt><dd>{averageRt === null ? '样本不足' : `${(averageRt / 1000).toFixed(1)} 秒`}</dd></div>
        <div><dt>用时</dt><dd>{(elapsedMs / 1000).toFixed(1)} 秒</dd></div>
      </dl>
      <p className={styles.note}>成绩口径：{describeD5(averageRt)}浏览器计时，仅作趋势参考。</p>
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>再玩一次</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
