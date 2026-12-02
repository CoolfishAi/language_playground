'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import { createAudioLab, createNoiseLoop, scheduleSpatialCue, type AudioLab, type NoiseLoop } from './web-audio-lab';
import {
  DIRECTION_SHORTCUTS, SOUND_LOCALIZATION_CONFIG, adaptSoundLocalizationLevel,
  createLocalizationTrials, directionLabel, emptyLocalizationTally,
  encouragementForLocalization, initSoundLocalizationTelemetry, judgeLocalization,
  localizationAccuracy, makeSoundLocalizationEvent, parseSoundLocalizationConfig,
  pushSoundLocalizationTelemetry, readSoundLocalizationRecord, saveSoundLocalizationTelemetry,
  tallyLocalization, type LocalizationTrial, type SoundLocalizationConfig,
  type SoundLocalizationTally,
} from './sound-localization-logic';
import styles from './sound-localization.module.css';

type Phase = 'intro' | 'playing' | 'result';

function CompassArt({ angle, active }: { angle: number; active: boolean }): React.JSX.Element {
  return <div className={styles.compass} data-active={active || undefined} aria-hidden="true">
    <div className={styles.compassRing} />
    <span className={styles.compassNorth}>前</span>
    <span className={styles.compassEast}>右</span>
    <span className={styles.compassSouth}>后</span>
    <span className={styles.compassWest}>左</span>
    <div className={styles.compassNeedle} style={{ transform: `rotate(${angle}deg)` }} />
    <div className={styles.compassCenter} />
  </div>;
}

async function detectHeadphones(): Promise<boolean> {
  try {
    if (!navigator.mediaDevices?.enumerateDevices) return false;
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.some(device => device.kind === 'audiooutput'
      && /耳机|headphone|headset|earbud|buds/i.test(device.label));
  } catch {
    return false;
  }
}

export function SoundLocalizationGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<SoundLocalizationConfig>(SOUND_LOCALIZATION_CONFIG);
  const [levelIndex, setLevelIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [checking, setChecking] = useState(false);
  const [headphonesFound, setHeadphonesFound] = useState(false);
  const [showHeadphoneDialog, setShowHeadphoneDialog] = useState(false);
  const [trials, setTrials] = useState<LocalizationTrial[]>([]);
  const [trialIndex, setTrialIndex] = useState(0);
  const [trialActive, setTrialActive] = useState(false);
  const [selectedAngle, setSelectedAngle] = useState(0);
  const [lastCorrect, setLastCorrect] = useState<boolean | null>(null);
  const [lastFeedback, setLastFeedback] = useState('');
  const [replayUsed, setReplayUsed] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [message, setMessage] = useState('');
  const [celebrating, setCelebrating] = useState(false);
  const [audioMode, setAudioMode] = useState<'hrtf' | 'stereo'>('hrtf');
  const [result, setResult] = useState<{ tally: SoundLocalizationTally; elapsedMs: number } | null>(null);

  const configRef = useRef(config);
  const levelRef = useRef(0);
  const trialsRef = useRef<LocalizationTrial[]>([]);
  const indexRef = useRef(0);
  const selectedRef = useRef(0);
  const tallyRef = useRef<SoundLocalizationTally>(emptyLocalizationTally());
  const startedAtRef = useRef<number | null>(null);
  const trialStartedRef = useRef<number | null>(null);
  const tickRef = useRef<number | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const autoTimerRef = useRef<number | null>(null);
  const labRef = useRef<AudioLab | null>(null);
  const noiseRef = useRef<NoiseLoop | null>(null);
  const playingRef = useRef(false);
  const trialActiveRef = useRef(false);
  const finishedRef = useRef(false);
  const submitRef = useRef<(angle: number) => void>(() => {});

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initSoundLocalizationTelemetry();
      const parsed = parseSoundLocalizationConfig(window.location.search);
      configRef.current = parsed;
      const recent = readSoundLocalizationRecord().recentAccuracy;
      const adjusted = adaptSoundLocalizationLevel(recent, parsed.startLevel, parsed.levels.length);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      levelRef.current = adjusted;
      if (adjusted !== parsed.startLevel) {
        const type = adjusted > parsed.startLevel ? 'level_up' : 'level_down';
        pushSoundLocalizationTelemetry(makeSoundLocalizationEvent({
          type, levelIndex: adjusted, tally: emptyLocalizationTally(), elapsedMs: 0,
        }));
        if (adjusted > parsed.startLevel) setCelebrating(true);
        setMessage(adjusted > parsed.startLevel
          ? '上一局听得很准！这次方向分得更细。'
          : '这次方向宽一点，先听清左右。');
      } else {
        setMessage('戴好耳机，听声音从哪边来，再转到那个方向。');
      }
    });
    return () => { active = false; };
  }, []);

  const stopAudio = useCallback((): void => {
    if (tickRef.current !== null) { window.clearInterval(tickRef.current); tickRef.current = null; }
    if (feedbackTimerRef.current !== null) { window.clearTimeout(feedbackTimerRef.current); feedbackTimerRef.current = null; }
    if (autoTimerRef.current !== null) { window.clearTimeout(autoTimerRef.current); autoTimerRef.current = null; }
    noiseRef.current?.stop();
    noiseRef.current = null;
    labRef.current?.close();
    labRef.current = null;
  }, []);

  const finish = useCallback((type: 'end' | 'exit'): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    playingRef.current = false;
    if (trialActiveRef.current) {
      tallyRef.current = tallyLocalization(tallyRef.current, null);
    }
    trialActiveRef.current = false;
    setTrialActive(false);
    stopAudio();
    const elapsed = startedAtRef.current === null ? 0 : Date.now() - startedAtRef.current;
    const event = makeSoundLocalizationEvent({
      type, levelIndex: levelRef.current, tally: tallyRef.current, elapsedMs: elapsed,
    });
    pushSoundLocalizationTelemetry(event);
    saveSoundLocalizationTelemetry(event);
    if (type === 'end') {
      setResult({ tally: tallyRef.current, elapsedMs: elapsed });
      setPhase('result');
    }
  }, [stopAudio]);
  const finishRef = useRef(finish);
  useEffect(() => { finishRef.current = finish; }, [finish]);

  useEffect(() => () => {
    if (playingRef.current && !finishedRef.current) finishRef.current('exit');
    stopAudio();
  }, [stopAudio]);

  const playCue = useCallback((trial: LocalizationTrial): void => {
    const lab = labRef.current;
    if (!lab || configRef.current.mute) return;
    void lab.resume().then(() => {
      if (!labRef.current || finishedRef.current) return;
      const when = lab.context.currentTime + 0.05;
      const mode = scheduleSpatialCue(lab, { angle: trial.angle, when });
      setAudioMode(mode);
      scheduleSpatialCue(lab, { angle: trial.angle, when: when + 0.32, durationMs: 180 });
      scheduleSpatialCue(lab, { angle: trial.angle, when: when + 0.64, durationMs: 180 });
    });
  }, []);

  const beginTrial = useCallback((index: number): void => {
    if (finishedRef.current) return;
    if (index >= trialsRef.current.length) { finishRef.current('end'); return; }
    indexRef.current = index;
    setTrialIndex(index);
    selectedRef.current = 0;
    setSelectedAngle(0);
    setLastCorrect(null);
    setLastFeedback('');
    setReplayUsed(false);
    trialActiveRef.current = true;
    setTrialActive(true);
    trialStartedRef.current = Date.now();
    playCue(trialsRef.current[index]);
    if (configRef.current.autosolve) {
      autoTimerRef.current = window.setTimeout(() => {
        submitRef.current(trialsRef.current[index].angle);
      }, 450);
    }
  }, [playCue]);

  const submit = useCallback((angle: number): void => {
    if (!trialActiveRef.current || finishedRef.current) return;
    const trial = trialsRef.current[indexRef.current];
    if (!trial) return;
    trialActiveRef.current = false;
    setTrialActive(false);
    if (autoTimerRef.current !== null) { window.clearTimeout(autoTimerRef.current); autoTimerRef.current = null; }
    const activeLevel = configRef.current.levels[levelRef.current] ?? configRef.current.levels[0];
    const judgement = judgeLocalization(angle, trial.angle, activeLevel.precisionDeg);
    tallyRef.current = tallyLocalization(tallyRef.current, judgement);
    setLastCorrect(judgement.correct);
    setLastFeedback(judgement.correct
      ? `找对啦，声音在${directionLabel(trial.angle)}方。`
      : `差一点，声音在${directionLabel(trial.angle)}方，再听一轮。`);
    if (startedAtRef.current !== null && Date.now() - startedAtRef.current >= configRef.current.seconds * 1000) {
      finishRef.current('end');
      return;
    }
    feedbackTimerRef.current = window.setTimeout(() => beginTrial(indexRef.current + 1), 650);
  }, [beginTrial]);
  useEffect(() => { submitRef.current = submit; }, [submit]);

  useEffect(() => {
    if (phase !== 'playing') return;
    if (tickRef.current !== null) window.clearInterval(tickRef.current);
    tickRef.current = window.setInterval(() => {
      if (finishedRef.current || startedAtRef.current === null) return;
      const elapsed = Date.now() - startedAtRef.current;
      setElapsedMs(elapsed);
      if (elapsed >= configRef.current.seconds * 1000) { finishRef.current('end'); return; }
      if (trialActiveRef.current && trialStartedRef.current !== null) {
        const activeLevel = configRef.current.levels[levelRef.current] ?? configRef.current.levels[0];
        if (Date.now() - trialStartedRef.current >= activeLevel.trialMs) {
          trialActiveRef.current = false;
          setTrialActive(false);
          tallyRef.current = tallyLocalization(tallyRef.current, null);
          setLastCorrect(null);
          setLastFeedback('这一轮没来得及选，下一轮再听。');
          feedbackTimerRef.current = window.setTimeout(() => beginTrial(indexRef.current + 1), 500);
        }
      }
    }, 100);
    return () => {
      if (tickRef.current !== null) { window.clearInterval(tickRef.current); tickRef.current = null; }
    };
  }, [phase, beginTrial]);

  const start = (): void => {
    const activeConfig = configRef.current;
    const activeLevel = activeConfig.levels[levelRef.current] ?? activeConfig.levels[0];
    const activeTrials = createLocalizationTrials(
      activeLevel, activeConfig.seconds, activeConfig.seed,
    );
    trialsRef.current = activeTrials;
    tallyRef.current = emptyLocalizationTally();
    indexRef.current = 0;
    selectedRef.current = 0;
    startedAtRef.current = Date.now();
    finishedRef.current = false;
    playingRef.current = true;
    setTrials(activeTrials);
    setTrialIndex(0);
    setSelectedAngle(0);
    setLastCorrect(null);
    setLastFeedback('');
    setElapsedMs(0);
    setResult(null);
    setMessage('');
    setPhase('playing');
    const lab = createAudioLab();
    labRef.current = lab;
    if (activeConfig.mute) setAudioMode('stereo');
    if (lab) {
      void lab.resume();
      if (activeLevel.noise > 0) noiseRef.current = createNoiseLoop(lab, activeLevel.noise);
    } else {
      setAudioMode('stereo');
      setMessage('这个浏览器没有 Web Audio，方向声暂时不可用；仍可练习点选。');
    }
    pushSoundLocalizationTelemetry(makeSoundLocalizationEvent({
      type: 'start', levelIndex: levelRef.current, tally: emptyLocalizationTally(), elapsedMs: 0,
    }));
    beginTrial(0);
  };

  const beginAfterHeadphoneCheck = async (): Promise<void> => {
    setChecking(true);
    setShowHeadphoneDialog(true);
    const found = configRef.current.headphones || await detectHeadphones();
    setHeadphonesFound(found);
    setChecking(false);
  };

  const replay = (): void => {
    if (replayUsed || !trialActiveRef.current) return;
    const trial = trialsRef.current[indexRef.current];
    if (!trial) return;
    setReplayUsed(true);
    playCue(trial);
  };

  const setDirection = (angle: number): void => {
    const normalized = ((Math.round(angle) % 360) + 360) % 360;
    selectedRef.current = normalized;
    setSelectedAngle(normalized);
  };

  const moveNeedle = (clientX: number, clientY: number, element: HTMLElement): void => {
    const rect = element.getBoundingClientRect();
    const dx = clientX - (rect.left + rect.width / 2);
    const dy = clientY - (rect.top + rect.height / 2);
    const angle = Math.round((Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360);
    setDirection(angle);
  };

  const selectLevel = (index: number): void => {
    if (phase !== 'intro') return;
    setLevelIndex(index);
    levelRef.current = index;
  };

  const level = config.levels[levelIndex] ?? config.levels[0];
  const trial = trials[trialIndex];
  const accuracy = result ? localizationAccuracy(result.tally) : 0;
  const isShortTest = config.seconds !== 45;

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.intro}>
      <p className={styles.eyebrow}>听觉选题 E3 · 空间听觉</p>
      <h1>声音在哪里·听声辨位</h1>
      <p className={styles.lead}>戴上耳机，听声音从哪个方向传来。拖动方向盘，或点方位快捷键，让指针面向声音，再点「听到了」。</p>

      <div className={styles.previewCard}>
        <CompassArt angle={45} active={false} />
        <div>
          <strong>请先戴耳机</strong>
          <p>手机外放会让左右、前后失真。浏览器只能检查输出设备名称，无法确认耳机真的戴在耳朵上。</p>
        </div>
      </div>

      <div className={styles.levelRow} role="group" aria-label="选择方向精度">
        {config.levels.map((item, index) => <button
          key={index} type="button" className={styles.level}
          data-selected={index === levelIndex || undefined}
          aria-pressed={index === levelIndex}
          onClick={() => selectLevel(index)}
        >
          <strong>{item.precisionDeg}°</strong><span>精度</span>
        </button>)}
      </div>

      <ol className={styles.rules}>
        <li>点击开始后，会先检查输出设备并提示佩戴耳机。</li>
        <li>每轮听 3 下短音，再拖动指针到声音来的方向。</li>
        <li>越往后方向分得越细，15° 档需要慢慢转、仔细听。</li>
        <li>45 秒内尽可能多找对；没作答的轮次按未命中计。</li>
      </ol>

      {celebrating && <p className={styles.celebration}>升级啦！这次方向更细，注意听左右前后 ✨</p>}
      {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={() => void beginAfterHeadphoneCheck()}>开始听声{isShortTest ? `（${config.seconds} 秒测试）` : ''}</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}

    {showHeadphoneDialog && <section className={styles.dialog} role="dialog" aria-modal="true" aria-label="耳机检查">
      <div className={styles.dialogCard}>
        <p className={styles.eyebrow}>耳机检查</p>
        <h2>{checking ? '正在检查输出设备…' : headphonesFound ? '检测到耳机设备' : '没有检测到耳机'}</h2>
        <p>{headphonesFound
          ? '检测到耳机输出。确认戴好后开始，声音会从不同方向传来。'
          : '没有确认到耳机。外放会让前后左右失真，建议先戴耳机；如果坚持外放，方向感可能不准。'}</p>
        <div className={styles.actions}>
          <ChildButton variant="primary" size="large" disabled={checking} onClick={() => {
            setShowHeadphoneDialog(false);
            start();
          }}>我已戴耳机，开始</ChildButton>
          <ChildButton variant="secondary" size="large" onClick={() => setShowHeadphoneDialog(false)}>返回说明</ChildButton>
        </div>
      </div>
    </section>}

    {phase === 'playing' && trial && <section
      className={styles.playing}
      aria-label="听声辨位阶段"
      data-phase="playing"
      data-e3-target={trial.angle}
      data-e3-trial={trialIndex}
      data-e3-trials={trials.length}
      data-e3-mode={audioMode}
    >
      <div className={styles.stageHead}>
        <div><p className={styles.eyebrow}>第 {trialIndex + 1} 轮 · {level.precisionDeg}° 精度</p><h2>声音在哪一边？</h2></div>
        <p className={styles.timer}>剩余 {Math.max(0, Math.ceil((config.seconds * 1000 - elapsedMs) / 1000))} 秒</p>
      </div>

      <div className={styles.listeningStage}>
        <CompassArt angle={selectedAngle} active={trialActive} />
        <div className={styles.dial} role="slider" tabIndex={0}
          aria-label="拖动调整听声方向" aria-valuemin={0} aria-valuemax={359} aria-valuenow={selectedAngle}
          onPointerDown={event => {
            event.currentTarget.setPointerCapture(event.pointerId);
            moveNeedle(event.clientX, event.clientY, event.currentTarget);
          }}
          onPointerMove={event => {
            if (event.buttons !== 0) moveNeedle(event.clientX, event.clientY, event.currentTarget);
          }}
          onKeyDown={event => {
            if (event.key === 'ArrowLeft') { event.preventDefault(); setDirection(selectedRef.current - 5); }
            if (event.key === 'ArrowRight') { event.preventDefault(); setDirection(selectedRef.current + 5); }
            if (event.key === 'Enter') submit(selectedRef.current);
          }}
        >
          <span>拖动转方向</span>
        </div>
      </div>

      <p className={styles.readout} aria-live="polite">指针：{directionLabel(selectedAngle)} · {selectedAngle}°</p>
      <div className={styles.shortcuts} role="group" aria-label="方位快捷键">
        {DIRECTION_SHORTCUTS.map(item => <button key={item.label} type="button" className={styles.shortcut}
          data-angle={item.angle}
          data-selected={selectedAngle === item.angle || undefined}
          onClick={() => setDirection(item.angle)}
        >{item.label}</button>)}
      </div>
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" disabled={!trialActive} onClick={() => submit(selectedRef.current)}>听到了</ChildButton>
        <ChildButton variant="secondary" size="large" disabled={replayUsed || !trialActive} onClick={replay}>再听一次</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => finish('exit')}>中途退出</ActionLink>
      </div>
      {lastFeedback && <p className={styles.feedback} role="status" aria-live="polite" data-correct={lastCorrect ?? undefined}>{lastFeedback}</p>}
      {audioMode === 'stereo' && <p className={styles.note}>当前浏览器只能立体声左右，前后方向可能不明显。建议使用支持 HRTF 的 Chrome/Edge 和耳机。</p>}
    </section>}

    {phase === 'result' && result && <section
      className={styles.result}
      aria-label="听声辨位结果"
      data-e3-correct={result.tally.correct}
      data-e3-trials={result.tally.trials}
      data-e3-accuracy={accuracy}
      data-e3-score={Math.round(accuracy * 100)}
    >
      <p className={styles.eyebrow}>本轮结束</p>
      <h1>{accuracy >= 0.8 ? '方向感很灵敏！' : '再听三下，方向会更清楚'}</h1>
      <p className={styles.lead}>{encouragementForLocalization(accuracy)}</p>
      <dl className={styles.stats}>
        <div><dt>定位正确</dt><dd>{result.tally.correct} / {result.tally.trials}</dd></div>
        <div><dt>正确率</dt><dd>{Math.round(accuracy * 100)}%</dd></div>
        <div><dt>未作答</dt><dd>{Math.max(0, result.tally.trials - result.tally.answers)}</dd></div>
        <div><dt>平均偏差</dt><dd>{result.tally.answers > 0 ? Math.round(result.tally.totalError / result.tally.answers) : 0}°</dd></div>
      </dl>
      <p className={styles.note}>成绩 = 定位正确率。浏览器无法真正检测耳机是否佩戴，只检查设备名称；外放会失真。HRTF 不可用时会退化为左右立体声。</p>
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>再听一轮</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
