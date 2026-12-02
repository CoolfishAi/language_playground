'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import { createAudioLab, scheduleTone, type AudioLab } from './web-audio-lab';
import {
  RHYTHM_CONFIG, adaptRhythmLevel, createRhythm, encouragementForRhythm,
  estimateLatency, initRhythmTelemetry, judgeRhythm, makeRhythmEvent,
  parseRhythmConfig, pushRhythmTelemetry, readRhythmRecord, roundLevelIndices,
  saveRhythmTelemetry, type RhythmConfig, type RhythmJudgement, type RhythmPattern,
} from './rhythm-recall-logic';
import styles from './rhythm-recall.module.css';

type UiPhase = 'intro' | 'calibrating' | 'listening' | 'recording' | 'between' | 'result';

interface RoundPlan {
  index: number;
  levelIndex: number;
  pattern: RhythmPattern;
  expected: number[];
  listenStart: number;
  recordStart: number;
  recordEnd: number;
  taps: number[];
}

function DrumArt({ pulse }: { pulse: number }): React.JSX.Element {
  return <div className={styles.drumArt} data-pulse={pulse} aria-hidden="true">
    <span className={styles.drumBody} />
    <span className={styles.drumStick} />
    <span className={styles.drumRing} />
    <i className={styles.drumWave} /><i className={styles.drumWave} /><i className={styles.drumWave} />
  </div>;
}

export function RhythmRecallGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<RhythmConfig>(RHYTHM_CONFIG);
  const [levelIndex, setLevelIndex] = useState(0);
  const [phase, setPhase] = useState<UiPhase>('intro');
  const [roundIndex, setRoundIndex] = useState(0);
  const [roundsTotal, setRoundsTotal] = useState(4);
  const [listenPass, setListenPass] = useState(1);
  const [tapCount, setTapCount] = useState(0);
  const [latencyMs, setLatencyMs] = useState(0);
  const [remainingSec, setRemainingSec] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [message, setMessage] = useState('');
  const [celebrating, setCelebrating] = useState(false);
  const [result, setResult] = useState<RhythmJudgement | null>(null);

  const configRef = useRef(config);
  const levelRef = useRef(0);
  const uiPhaseRef = useRef<UiPhase>('intro');
  const listenPassRef = useRef(1);
  const startedAtRef = useRef<number | null>(null);
  const labRef = useRef<AudioLab | null>(null);
  const rafRef = useRef<number | null>(null);
  const tickRef = useRef<() => void>(() => {});
  const roundRef = useRef<RoundPlan | null>(null);
  const roundIndexRef = useRef(0);
  const roundLevelsRef = useRef<number[]>([0]);
  const latencyRef = useRef(0);
  const calibStartRef = useRef(0);
  const calibExpectedRef = useRef<number[]>([]);
  const calibTapsRef = useRef<number[]>([]);
  const nextRoundAtRef = useRef(0);
  const hitsRef = useRef(0);
  const totalBeatsRef = useRef(0);
  const longestRef = useRef(0);
  const extraRef = useRef(0);
  const playingRef = useRef(false);
  const finishedRef = useRef(false);
  const finishRef = useRef<(type: 'end' | 'exit') => void>(() => {});

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initRhythmTelemetry();
      const parsed = parseRhythmConfig(window.location.search);
      configRef.current = parsed;
      const recent = readRhythmRecord().recentAccuracy;
      const adjusted = adaptRhythmLevel(recent, parsed.startLevel, parsed.levels.length);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      levelRef.current = adjusted;
      setRoundsTotal(parsed.rounds);
      latencyRef.current = parsed.latencyMs;
      setLatencyMs(parsed.latencyMs);
      if (adjusted !== parsed.startLevel) {
        const type = adjusted > parsed.startLevel ? 'level_up' : 'level_down';
        pushRhythmTelemetry(makeRhythmEvent({
          type, levelIndex: adjusted, elapsedMs: 0,
          judgement: judgeRhythm([], [], parsed.toleranceMs, parsed.latencyMs),
        }));
        if (adjusted > parsed.startLevel) setCelebrating(true);
        setMessage(adjusted > parsed.startLevel
          ? '上一局节奏跟得准！这次序列更长、拍子更快。'
          : '这次先把短一点的节奏跟稳。');
      } else {
        setMessage('先安静听两遍，再跟着拍；拍点越接近，成绩越好。');
      }
    });
    return () => { active = false; };
  }, []);

  const audioNow = useCallback((): number => {
    const lab = labRef.current;
    return lab ? lab.context.currentTime : performance.now() / 1000;
  }, []);

  const stopAudio = useCallback((): void => {
    if (rafRef.current !== null) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
    labRef.current?.close();
    labRef.current = null;
  }, []);

  const aggregate = useCallback((): RhythmJudgement => {
    const hitRate = totalBeatsRef.current > 0 ? hitsRef.current / totalBeatsRef.current : 0;
    return {
      hits: hitsRef.current,
      hitRate,
      longestStreak: longestRef.current,
      extraTaps: extraRef.current,
      matched: Array.from({ length: totalBeatsRef.current }, (_, index) => index < hitsRef.current),
      score: Math.round(hitRate * 100) + longestRef.current,
    };
  }, []);

  const finish = useCallback((type: 'end' | 'exit'): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    playingRef.current = false;
    uiPhaseRef.current = 'result';
    stopAudio();
    const elapsed = startedAtRef.current === null ? 0 : Date.now() - startedAtRef.current;
    const judgement = aggregate();
    const event = makeRhythmEvent({
      type, levelIndex: levelRef.current, judgement, elapsedMs: elapsed,
    });
    pushRhythmTelemetry(event);
    saveRhythmTelemetry(event);
    if (type === 'end') {
      setResult(judgement);
      setPhase('result');
    }
  }, [aggregate, stopAudio]);
  useEffect(() => { finishRef.current = finish; }, [finish]);

  useEffect(() => () => {
    if (playingRef.current && !finishedRef.current) finishRef.current('exit');
    stopAudio();
  }, [stopAudio]);

  const schedulePattern = useCallback((pattern: RhythmPattern, listenStart: number): void => {
    const lab = labRef.current;
    if (!lab || configRef.current.mute) return;
    for (let pass = 0; pass < 2; pass += 1) {
      const offset = pass * (pattern.lengthMs / 1000 + 1);
      pattern.onsetsMs.forEach((onset, index) => {
        scheduleTone(lab, {
          when: listenStart + offset + onset / 1000,
          frequency: pattern.accents[index] ? 880 : 620,
          durationMs: pattern.accents[index] ? 130 : 90,
          volume: 0.24,
        });
      });
    }
  }, []);

  const startRound = useCallback((index: number): void => {
    if (finishedRef.current) return;
    if (index >= roundLevelsRef.current.length) { finishRef.current('end'); return; }
    const levelIndexForRound = roundLevelsRef.current[index];
    const activeLevel = configRef.current.levels[levelIndexForRound] ?? configRef.current.levels[0];
    const pattern = createRhythm(activeLevel, `${configRef.current.seed}-${index}`);
    const now = audioNow();
    const listenStart = now + 0.12;
    const recordStart = listenStart + (pattern.lengthMs / 1000 + 1) * 2 + 0.35;
    const recordEnd = recordStart + pattern.lengthMs / 1000 + configRef.current.toleranceMs / 1000 + 0.3;
    const round: RoundPlan = {
      index, levelIndex: levelIndexForRound, pattern,
      expected: pattern.onsetsMs.map(onset => recordStart + onset / 1000),
      listenStart,
      recordStart,
      recordEnd,
      taps: [],
    };
    roundRef.current = round;
    roundIndexRef.current = index;
    setRoundIndex(index);
    setListenPass(1);
    listenPassRef.current = 1;
    setTapCount(0);
    setFeedback('');
    uiPhaseRef.current = 'listening';
    setPhase('listening');
    schedulePattern(pattern, listenStart);
  }, [audioNow, schedulePattern]);

  const finishCalibration = useCallback((): void => {
    const measured = configRef.current.latencyMs > 0
      ? configRef.current.latencyMs
      : estimateLatency(calibTapsRef.current, calibExpectedRef.current);
    latencyRef.current = measured;
    setLatencyMs(measured);
    setFeedback(measured > 0 ? `校准完成，延迟按 ${measured}ms 计算。` : '校准完成，开始第一轮。');
    startRound(0);
  }, [startRound]);

  const resolveRound = useCallback((): void => {
    const round = roundRef.current;
    if (!round || finishedRef.current) return;
    const tolerance = configRef.current.toleranceMs;
    const judgement = judgeRhythm(round.expected, round.taps, tolerance, latencyRef.current);
    hitsRef.current += judgement.hits;
    totalBeatsRef.current += round.expected.length;
    longestRef.current = Math.max(longestRef.current, judgement.longestStreak);
    extraRef.current += judgement.extraTaps;
    setFeedback(`这一轮 ${judgement.hits}/${round.expected.length} 拍命中，最长连续 ${judgement.longestStreak} 拍。`);
    if (roundIndexRef.current + 1 >= roundLevelsRef.current.length
      || (startedAtRef.current !== null && Date.now() - startedAtRef.current >= configRef.current.seconds * 1000)) {
      finishRef.current('end');
      return;
    }
    uiPhaseRef.current = 'between';
    setPhase('between');
    nextRoundAtRef.current = audioNow() + 0.8;
  }, [audioNow]);

  const tick = useCallback((): void => {
    if (finishedRef.current) return;
    const now = audioNow();
    if (startedAtRef.current !== null) {
      const left = Math.max(0, Math.ceil((configRef.current.seconds * 1000 - (Date.now() - startedAtRef.current)) / 1000));
      setRemainingSec(previous => previous === left ? previous : left);
    }
    if (uiPhaseRef.current === 'calibrating') {
      if (now >= calibStartRef.current + 2.7 || (calibTapsRef.current.length >= 4
        && now >= calibStartRef.current + 2.1)) {
        finishCalibration();
      }
    } else if (uiPhaseRef.current === 'listening') {
      const round = roundRef.current;
      if (round) {
        const secondPass = round.listenStart + round.pattern.lengthMs / 1000 + 1;
        const pass = now >= secondPass ? 2 : 1;
        if (pass !== listenPassRef.current) {
          listenPassRef.current = pass;
          setListenPass(pass);
        }
        if (now >= round.recordStart) {
          uiPhaseRef.current = 'recording';
          setPhase('recording');
          setTapCount(0);
          round.taps = [];
        }
      }
    } else if (uiPhaseRef.current === 'recording') {
      const round = roundRef.current;
      if (round) {
        if (configRef.current.autotap) {
          round.expected.forEach(time => {
            if (now >= time && !round.taps.some(tap => Math.abs(tap - time) < 0.001)) {
              round.taps.push(time);
            }
          });
          setTapCount(round.taps.length);
        }
        if (now >= round.recordEnd) resolveRound();
      }
    } else if (uiPhaseRef.current === 'between') {
      if (now >= nextRoundAtRef.current) startRound(roundIndexRef.current + 1);
    }
    rafRef.current = requestAnimationFrame(() => tickRef.current());
  }, [audioNow, finishCalibration, resolveRound, startRound]);
  useEffect(() => { tickRef.current = tick; }, [tick]);

  const start = (): void => {
    const activeConfig = configRef.current;
    roundLevelsRef.current = roundLevelIndices(levelRef.current, activeConfig.rounds, activeConfig.levels.length);
    setRoundsTotal(roundLevelsRef.current.length);
    hitsRef.current = 0;
    totalBeatsRef.current = 0;
    longestRef.current = 0;
    extraRef.current = 0;
    latencyRef.current = activeConfig.latencyMs;
    calibTapsRef.current = [];
    roundRef.current = null;
    roundIndexRef.current = 0;
    startedAtRef.current = Date.now();
    finishedRef.current = false;
    playingRef.current = true;
    setResult(null);
    setFeedback('');
    setMessage('');
    setTapCount(0);
    setRemainingSec(activeConfig.seconds);
    const lab = createAudioLab();
    labRef.current = lab;
    if (lab) void lab.resume();
    if (activeConfig.calibrate) {
      const now = audioNow();
      const startAt = now + 0.2;
      calibStartRef.current = startAt;
      calibExpectedRef.current = Array.from({ length: 4 }, (_, index) => startAt + index * 0.6);
      if (lab && !activeConfig.mute) {
        calibExpectedRef.current.forEach((time, index) => scheduleTone(lab, {
          when: time, frequency: 700 + index * 20, durationMs: 120, volume: 0.22,
        }));
      }
      uiPhaseRef.current = 'calibrating';
      setPhase('calibrating');
      setFeedback('跟着热身拍点 4 下，帮助校准手机延迟。');
    } else {
      startRound(0);
    }
    pushRhythmTelemetry(makeRhythmEvent({
      type: 'start', levelIndex: levelRef.current, elapsedMs: 0,
      judgement: judgeRhythm([], [], activeConfig.toleranceMs, activeConfig.latencyMs),
    }));
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => tickRef.current());
  };

  const tap = useCallback((): void => {
    if (uiPhaseRef.current === 'calibrating') {
      if (calibTapsRef.current.length < 8) {
        calibTapsRef.current = [...calibTapsRef.current, audioNow()];
        setTapCount(calibTapsRef.current.length);
      }
      return;
    }
    if (uiPhaseRef.current !== 'recording') return;
    const round = roundRef.current;
    if (!round) return;
    round.taps = [...round.taps, audioNow()];
    setTapCount(round.taps.length);
  }, [audioNow]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.code !== 'Space' || event.repeat) return;
      if (uiPhaseRef.current !== 'recording' && uiPhaseRef.current !== 'calibrating') return;
      event.preventDefault();
      tap();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tap]);

  const selectLevel = (index: number): void => {
    if (phase !== 'intro') return;
    setLevelIndex(index);
    levelRef.current = index;
  };

  const level = config.levels[levelIndex] ?? config.levels[0];
  const resultText = result ? encouragementForRhythm(result.hitRate) : '';
  const isShortTest = config.seconds !== 45;

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.intro}>
      <p className={styles.eyebrow}>听觉选题 E4 · 节奏复现</p>
      <h1>节奏模仿·拍手复刻</h1>
      <p className={styles.lead}>先听两遍节奏，再跟着拍。每一轮更长、更快；拍点落在 ±120ms 内就算命中。</p>
      <div className={styles.previewCard}>
        <DrumArt pulse={0} />
        <div>
          <strong>从 {level.beats} 拍开始</strong>
          <p>每轮听 2 遍，再录 1 遍；4 轮最多到 12 拍。开始前用 4 下热身拍校准手机延迟。</p>
        </div>
      </div>
      <div className={styles.levelRow} role="group" aria-label="选择起始节奏档位">
        {config.levels.map((item, index) => <button
          key={index} type="button" className={styles.level}
          data-selected={index === levelIndex || undefined}
          aria-pressed={index === levelIndex}
          onClick={() => selectLevel(index)}
        >
          <strong>{item.beats}<small>拍</small></strong><span>{item.intervalMs}ms</span>
        </button>)}
      </div>
      <ol className={styles.rules}>
        <li>每轮先听两遍，不拍；屏幕提示「轮到你」后再拍。</li>
        <li>用大鼓按钮或空格键记录拍点，拍点越接近越容易命中。</li>
        <li>开始前 4 下热身拍用于校准手机音频延迟，不计成绩。</li>
        <li>每轮结束显示命中拍数；全部轮次完成或 45 秒到就结算。</li>
      </ol>
      {celebrating && <p className={styles.celebration}>升级啦！这次节奏更长、更快 ✨</p>}
      {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>开始节奏{isShortTest ? `（${config.seconds} 秒测试）` : ''}</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}

    {(phase === 'calibrating' || phase === 'listening' || phase === 'recording' || phase === 'between') && <section
      className={styles.playing}
      aria-label="节奏模仿阶段"
      data-phase={phase}
      data-e4-round={roundIndex}
      data-e4-rounds={roundsTotal}
      data-e4-listen-pass={listenPass}
      data-e4-taps={tapCount}
      data-e4-latency={latencyMs}
    >
      <div className={styles.stageHead}>
        <div><p className={styles.eyebrow}>第 {roundIndex + 1} / {roundsTotal} 轮</p><h2>{phase === 'calibrating' ? '热身校准' : phase === 'recording' ? '轮到你拍' : phase === 'between' ? '这一轮完成' : `听第 ${listenPass} 遍`}</h2></div>
        <p className={styles.timer}>剩余 {remainingSec || config.seconds} 秒</p>
      </div>
      <div className={styles.pulseStage} data-listening={phase === 'listening' || phase === 'calibrating' || undefined}>
        <DrumArt pulse={tapCount} />
        <p className={styles.pulseHint} aria-live="polite">
          {phase === 'calibrating' ? '听 4 下热身拍，每听一下点一下'
            : phase === 'listening' ? `安静听第 ${listenPass} 遍`
              : phase === 'recording' ? '跟着刚才的节奏拍'
                : '准备下一轮'}
        </p>
      </div>
      <div className={styles.tapRow}>
        <button type="button" className={styles.tapButton}
          disabled={phase !== 'recording' && phase !== 'calibrating'}
          aria-label="拍一下"
          onClick={tap}
        >
          <strong>{phase === 'recording' ? '拍！' : phase === 'calibrating' ? '热身拍' : '等待'}</strong>
          <span>{tapCount} 拍</span>
        </button>
        <div className={styles.tapGuide}>
          <span>已录 {tapCount} 拍</span>
          <span>容差 ±{config.toleranceMs}ms</span>
          <span>延迟 {latencyMs}ms</span>
        </div>
      </div>
      {feedback && <p className={styles.feedback} role="status" aria-live="polite">{feedback}</p>}
      <div className={styles.actions}>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => finish('exit')}>中途退出</ActionLink>
      </div>
    </section>}

    {phase === 'result' && result && <section
      className={styles.result}
      aria-label="节奏模仿结果"
      data-e4-hits={result.hits}
      data-e4-beats={result.matched.length}
      data-e4-accuracy={result.hitRate}
      data-e4-longest={result.longestStreak}
      data-e4-score={result.score}
      data-e4-latency={latencyMs}
    >
      <p className={styles.eyebrow}>本轮结束</p>
      <h1>{result.hitRate >= 0.8 ? '拍得又准又稳！' : '节奏还在路上，再多听一遍'}</h1>
      <p className={styles.lead}>{resultText}</p>
      <dl className={styles.stats}>
        <div><dt>命中</dt><dd>{result.hits} / {result.matched.length}</dd></div>
        <div><dt>命中率</dt><dd>{Math.round(result.hitRate * 100)}%</dd></div>
        <div><dt>最长连续</dt><dd>{result.longestStreak} 拍</dd></div>
        <div><dt>成绩</dt><dd>{result.score}</dd></div>
      </dl>
      <p className={styles.note}>成绩 = 命中率百分比 + 最长连续命中。拍点用 AudioContext 时钟判定，已扣除校准延迟；手机外放和蓝牙耳机仍可能有额外延迟。</p>
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>再来一轮</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
