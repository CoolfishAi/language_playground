'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import {
  C3_CONFIG, adaptC3Level, initC3Telemetry, makeC3Event,
  parseC3Config, pushC3Telemetry, readC3Record, saveC3Telemetry,
} from './c3-logic';
import {
  accuracyCorsi, createCorsiPads, createCorsiSequence, corsiAnswer,
  corsiPresentationPlan, createTonePlayer, describeCorsi, emptyCorsiTally,
  judgeCorsiInput, resolveCorsiLayer, scoreCorsi,
  type CorsiConfig, type CorsiPad, type CorsiStep, type CorsiTally, type TonePlayer,
} from './corsi-logic';
import { CorsiStage } from './corsi-stage';
import styles from './corsi-game.module.css';

type Phase = 'intro' | 'playing' | 'result';
type SubPhase = 'show' | 'input' | 'feedback';

const encouragement = (tally: CorsiTally): string => {
  if (tally.breadth >= 8) return '能倒着记住这么多片荷叶，你的小脑袋真厉害！';
  if (tally.breadth >= 6) return '倒着跳越来越稳，记住的顺序越来越长！';
  if (tally.passed >= 2) return '已经能倒着跳好几步了，继续加油！';
  return '别着急，看清荷叶亮起的顺序，再从最后一片倒着点回去。';
};

export function C3Game(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<CorsiConfig>(C3_CONFIG);
  const [levelIndex, setLevelIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [subphase, setSubphase] = useState<SubPhase>('show');
  const [pads, setPads] = useState<CorsiPad[]>([]);
  const [sequence, setSequence] = useState<string[]>([]);
  const [answer, setAnswer] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [litId, setLitId] = useState('');
  const [wrongId, setWrongId] = useState('');
  const [tally, setTally] = useState<CorsiTally>(emptyCorsiTally());
  const [elapsedMs, setElapsedMs] = useState(0);
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState('');
  const [celebrating, setCelebrating] = useState(false);

  const padsRef = useRef<CorsiPad[]>([]);
  const answerRef = useRef<string[]>([]);
  const selectedRef = useRef<string[]>([]);
  const tallyRef = useRef<CorsiTally>(emptyCorsiTally());
  const configRef = useRef<CorsiConfig>(C3_CONFIG);
  const levelIndexRef = useRef(0);
  const subphaseRef = useRef<SubPhase>('show');
  const startRef = useRef<number | null>(null);
  const tickRef = useRef<number | null>(null);
  const flashTimersRef = useRef<number[]>([]);
  const layerTimerRef = useRef<number | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const autoTimersRef = useRef<number[]>([]);
  const finishedRef = useRef(false);
  const toneRef = useRef<TonePlayer | null>(null);
  const finishRef = useRef<(type: 'end' | 'exit') => void>(() => {});
  const beginLayerRef = useRef<() => void>(() => {});

  const level = config.levels[levelIndex] ?? config.levels[0];

  const clearLayerTimers = useCallback((): void => {
    for (const timer of flashTimersRef.current) window.clearTimeout(timer);
    for (const timer of autoTimersRef.current) window.clearTimeout(timer);
    if (layerTimerRef.current !== null) window.clearTimeout(layerTimerRef.current);
    if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
    flashTimersRef.current = [];
    autoTimersRef.current = [];
    layerTimerRef.current = null;
    feedbackTimerRef.current = null;
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initC3Telemetry();
      const parsed = parseC3Config(window.location.search);
      configRef.current = parsed;
      const recent = readC3Record().recentAccuracy;
      const adjusted = adaptC3Level(recent, parsed.startLevel, parsed.levels.length);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      levelIndexRef.current = adjusted;
      if (adjusted !== parsed.startLevel) {
        const type = adjusted > parsed.startLevel ? 'level_up' : 'level_down';
        pushC3Telemetry(makeC3Event({
          type, config: parsed, levelIndex: adjusted,
          accuracy: recent[recent.length - 1] ?? 1,
        }));
        if (adjusted > parsed.startLevel) setCelebrating(true);
        setMessage(adjusted > parsed.startLevel
          ? '上一局倒着跳得准！这次荷叶更多、亮得更快。'
          : '这次少几片荷叶，慢慢看顺序，再倒着点。');
      } else {
        setMessage('看清荷叶依次亮起的顺序，再倒着从最后一片点回去。');
      }
    });
    return () => { active = false; };
  }, []);

  useEffect(() => () => {
    if (tickRef.current !== null) window.clearInterval(tickRef.current);
    clearLayerTimers();
    toneRef.current?.close();
    toneRef.current = null;
  }, [clearLayerTimers]);

  const finish = useCallback((type: 'end' | 'exit'): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (tickRef.current !== null) { window.clearInterval(tickRef.current); tickRef.current = null; }
    clearLayerTimers();
    const elapsed = Math.round(startRef.current === null ? 0 : Date.now() - startRef.current);
    const event = makeC3Event({
      type, config: configRef.current, levelIndex: levelIndexRef.current,
      tally: tallyRef.current, elapsedMs: elapsed,
    });
    pushC3Telemetry(event);
    saveC3Telemetry(event);
    setTally(tallyRef.current);
    setElapsedMs(elapsed);
    if (type === 'end') setPhase('result');
  }, [clearLayerTimers]);
  useEffect(() => { finishRef.current = finish; }, [finish]);

  const resolveLayer = useCallback((success: boolean, wrongClick: boolean): void => {
    if (finishedRef.current || subphaseRef.current !== 'input') return;
    const activeConfig = configRef.current;
    const activeLevel = activeConfig.levels[levelIndexRef.current] ?? activeConfig.levels[0];
    const step: CorsiStep = resolveCorsiLayer(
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
      ? step.promoted ? '全对！倒着跳得更远啦 ✨' : '全对！已经是最长的一串啦。'
      : step.demoted ? '顺序错啦，要倒着点哦，退回上一层再试试。' : '顺序错啦，再仔细看一遍，记得倒着点。');
    feedbackTimerRef.current = window.setTimeout(() => { beginLayerRef.current(); }, 700);
  }, []);

  const beginLayer = useCallback((): void => {
    if (finishedRef.current) return;
    clearLayerTimers();
    const activeConfig = configRef.current;
    const activeIndex = levelIndexRef.current;
    const activeLevel = activeConfig.levels[activeIndex] ?? activeConfig.levels[0];
    const board = createCorsiPads(activeLevel.padCount);
    const order = createCorsiSequence(board, activeLevel.span);
    const solution = corsiAnswer(order, activeConfig.direction);
    padsRef.current = board;
    answerRef.current = solution;
    selectedRef.current = [];
    setPads(board);
    setSequence(order);
    setAnswer(solution);
    setSelected([]);
    setLitId('');
    setWrongId('');
    setFeedback('');
    subphaseRef.current = 'show';
    setSubphase('show');

    const plan = corsiPresentationPlan(order, activeLevel.intervalMs);
    plan.forEach((flash, index) => {
      flashTimersRef.current.push(window.setTimeout(() => {
        if (finishedRef.current || subphaseRef.current !== 'show') return;
        setLitId(flash.padId);
        toneRef.current?.play(index, plan.length);
      }, flash.atMs));
    });
    layerTimerRef.current = window.setTimeout(() => {
      if (finishedRef.current) return;
      setLitId('');
      subphaseRef.current = 'input';
      setSubphase('input');
      if (activeConfig.wrongFirst) {
        const wrong = board.find(pad => pad.id !== solution[0]);
        if (wrong) {
          selectedRef.current = [wrong.id];
          setSelected([wrong.id]);
          setWrongId(wrong.id);
          resolveLayer(false, true);
          return;
        }
      }
      if (activeConfig.autosolve) {
        solution.forEach((padId, index) => {
          autoTimersRef.current.push(window.setTimeout(() => {
            if (finishedRef.current || subphaseRef.current !== 'input') return;
            selectedRef.current = [...selectedRef.current, padId];
            setSelected(selectedRef.current);
            const judged = judgeCorsiInput(selectedRef.current, answerRef.current);
            if (judged.complete) resolveLayer(true, false);
          }, index * 60));
        });
      }
    }, plan.length * activeLevel.intervalMs);
  }, [clearLayerTimers, resolveLayer]);
  useEffect(() => { beginLayerRef.current = beginLayer; }, [beginLayer]);

  const start = (): void => {
    finishedRef.current = false;
    toneRef.current?.close();
    toneRef.current = createTonePlayer(configRef.current.voice);
    tallyRef.current = emptyCorsiTally();
    setTally(emptyCorsiTally());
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
    pushC3Telemetry(makeC3Event({
      type: 'start', config: configRef.current, levelIndex: levelIndexRef.current, accuracy: 1,
    }));
    beginLayer();
  };

  const onPadClick = (id: string): void => {
    if (phase !== 'playing' || subphaseRef.current !== 'input' || finishedRef.current) return;
    const expected = answerRef.current[selectedRef.current.length];
    if (id !== expected) {
      selectedRef.current = [...selectedRef.current, id];
      setSelected(selectedRef.current);
      setWrongId(id);
      resolveLayer(false, true);
      return;
    }
    selectedRef.current = [...selectedRef.current, id];
    setSelected(selectedRef.current);
    const judged = judgeCorsiInput(selectedRef.current, answerRef.current);
    if (judged.complete) resolveLayer(true, false);
  };

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.intro}>
      <p className={styles.eyebrow}>专注力选题 C3 · 工作记忆</p>
      <h1>倒着跳·逆序复现</h1>
      <p className={styles.lead}>荷叶会一片接一片亮起来，这次要看清顺序，再倒着从最后一片点回去。</p>
      <div className={styles.demo} aria-hidden="true">
        {[3, 2, 1].map((step, index) => <span key={index} data-step={step}>{step}</span>)}
      </div>
      <p className={styles.note}>从 3 片开始，答对就多一片，点错顺序就退回上一层。记住亮起顺序后，要一片片倒着点回去。</p>
      {celebrating && <p className={styles.celebration}>升级啦！这次更有挑战性 ✨</p>}
      {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>开始倒着跳</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}

    {phase === 'playing' && <section className={styles.boardCard} aria-label="倒着跳游戏">
      <div className={styles.boardHead}>
        <div>
          <p className={styles.eyebrow}>倒着跳 · 第 {levelIndex + 1} 关</p>
          <h2>{subphase === 'show' ? '仔细看荷叶亮起的顺序' : subphase === 'input' ? '轮到你啦，倒着点回去' : feedback}</h2>
        </div>
        <p className={styles.reverseHint} data-hint="reverse" aria-label="倒着跳，按相反顺序点">↩ 倒着跳</p>
        <p className={styles.status}>广度 {tally.breadth} · 连对 {tally.streak}</p>
      </div>
      <CorsiStage
        pads={pads}
        sequence={sequence}
        answer={answer}
        direction="reverse"
        phase={subphase}
        litId={litId}
        selected={selected}
        wrongId={wrongId}
        level={levelIndex + 1}
        span={level.span}
        breadth={tally.breadth}
        passed={tally.passed}
        attempts={tally.attempts}
        streak={tally.streak}
        label={`${level.span} 片荷叶顺序记忆`}
        onPadClick={onPadClick}
      />
      <p className={styles.feedback} role="status" aria-live="polite">{subphase === 'show' ? '记住亮起的顺序…' : subphase === 'input' ? '现在从最后一片倒着点！' : feedback}</p>
      <div className={styles.actions}>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => { finish('exit'); }}>中途退出</ActionLink>
      </div>
    </section>}

    {phase === 'result' && <section
      className={styles.result}
      aria-label="倒着跳完成结果"
      data-accuracy={accuracyCorsi(tally)}
      data-breadth={tally.breadth}
      data-attempts={tally.attempts}
      data-passed={tally.passed}
      data-elapsed={elapsedMs}
      data-level={levelIndex + 1}
    >
      <p className={styles.eyebrow}>芽芽为你鼓掌</p>
      <h1>倒着跳得真棒！</h1>
      <p className={styles.lead}>{encouragement(tally)}</p>
      <dl className={styles.stats}>
        <div><dt>广度</dt><dd>{tally.breadth} 片</dd></div>
        <div><dt>正确率</dt><dd>{(accuracyCorsi(tally) * 100).toFixed(0)}%</dd></div>
        <div><dt>通关关数</dt><dd>{tally.passed}/{tally.attempts}</dd></div>
        <div><dt>点错</dt><dd>{tally.wrongClicks} 次</dd></div>
        <div><dt>综合成绩</dt><dd>{scoreCorsi(tally).toFixed(2)}</dd></div>
        <div><dt>用时</dt><dd>{(elapsedMs / 1000).toFixed(1)} 秒</dd></div>
      </dl>
      <p className={styles.note}>成绩口径：{describeCorsi(tally)}。浏览器计时，仅作趋势参考。</p>
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>再玩一次</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
