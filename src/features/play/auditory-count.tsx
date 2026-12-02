'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import { createAudioLab, createNoiseLoop, type AudioLab, type NoiseLoop } from './web-audio-lab';
import { createSpeechStream, type SpeechStream } from './auditory-speech';
import {
  AUDITORY_COUNT_CONFIG, adaptAuditoryCountLevel, createDigitStream,
  encouragementForCount, initAuditoryCountTelemetry, judgeDigitCount,
  makeAuditoryCountEvent, parseAuditoryCountConfig, pushAuditoryCountTelemetry,
  readAuditoryCountRecord, saveAuditoryCountTelemetry,
  type AuditoryCountConfig, type DigitStream,
} from './auditory-count-logic';
import styles from './auditory-count.module.css';

type Phase = 'intro' | 'playing' | 'input' | 'result';

function EarSignal(): React.JSX.Element {
  return <svg className={styles.earArt} viewBox="0 0 220 160" role="img" aria-label="耳朵在听数字">
    <path d="M92 40c-18 0-31 13-31 34 0 16 7 24 7 34 0 12-8 18-8 26 0 14 12 22 26 22 17 0 27-11 27-27 0-12-6-19-6-29 0-9 12-13 12-26 0-20-12-34-27-34Z" fill="#fff4dd" stroke="#9a6a2f" strokeWidth="4" />
    <path d="M86 54c-10 2-15 10-15 19 0 9 5 14 5 22 0 7-4 11-4 17" fill="none" stroke="#d29a52" strokeWidth="4" strokeLinecap="round" />
    <path d="M124 75c18 0 30 12 30 29" fill="none" stroke="#ffb347" strokeWidth="5" strokeLinecap="round" className={styles.waveOne} />
    <path d="M128 92c11 0 19 8 19 19" fill="none" stroke="#ffc96b" strokeWidth="5" strokeLinecap="round" className={styles.waveTwo} />
    <path d="M131 108c5 0 9 4 9 9" fill="none" stroke="#ffdd99" strokeWidth="5" strokeLinecap="round" />
  </svg>;
}

export function AuditoryCountGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<AuditoryCountConfig>(AUDITORY_COUNT_CONFIG);
  const [levelIndex, setLevelIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [stream, setStream] = useState<DigitStream | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [inputCount, setInputCount] = useState('');
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState('');
  const [celebrating, setCelebrating] = useState(false);
  const [result, setResult] = useState<{ input: number; error: number; accuracy: number; elapsedMs: number } | null>(null);
  const [voiceSupported, setVoiceSupported] = useState(true);

  const configRef = useRef(config);
  const streamRef = useRef<DigitStream | null>(null);
  const levelRef = useRef(0);
  const startedAtRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const spokenRef = useRef(0);
  const tickRef = useRef<number | null>(null);
  const speechRef = useRef<SpeechStream | null>(null);
  const noiseRef = useRef<NoiseLoop | null>(null);
  const labRef = useRef<AudioLab | null>(null);
  const playingRef = useRef(false);
  const finishedRef = useRef(false);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initAuditoryCountTelemetry();
      const parsed = parseAuditoryCountConfig(window.location.search);
      configRef.current = parsed;
      const recent = readAuditoryCountRecord().recentAccuracy;
      const adjusted = adaptAuditoryCountLevel(recent, parsed.startLevel, parsed.levels.length);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      levelRef.current = adjusted;
      if (adjusted !== parsed.startLevel) {
        const type = adjusted > parsed.startLevel ? 'level_up' : 'level_down';
        pushAuditoryCountTelemetry(makeAuditoryCountEvent({
          type, levelIndex: adjusted, target: parsed.levels[adjusted].target,
          answer: 0, inputCount: 0, elapsedMs: 0,
        }));
        if (adjusted > parsed.startLevel) setCelebrating(true);
        setMessage(adjusted > parsed.startLevel
          ? '上一局数得很准！这次数字说得更快一点。'
          : '这次说慢一点，先盯住目标数字再数。');
      } else {
        setMessage('记住目标数字，听清每一个数字，在心里跟着数。');
      }
    });
    return () => { active = false; };
  }, []);

  const stopAudio = useCallback((): void => {
    if (tickRef.current !== null) { window.clearInterval(tickRef.current); tickRef.current = null; }
    speechRef.current?.cancel();
    speechRef.current = null;
    noiseRef.current?.stop();
    noiseRef.current = null;
    labRef.current?.close();
    labRef.current = null;
  }, []);

  const finish = useCallback((input: number): void => {
    if (!streamRef.current || finishedRef.current) return;
    finishedRef.current = true;
    playingRef.current = false;
    stopAudio();
    const activeStream = streamRef.current;
    const judgement = judgeDigitCount(input, activeStream.answer);
    const elapsed = startedAtRef.current === null ? elapsedRef.current : Date.now() - startedAtRef.current;
    const event = makeAuditoryCountEvent({
      type: 'end', levelIndex: levelRef.current, target: activeStream.target,
      answer: activeStream.answer, inputCount: input, elapsedMs: elapsed,
    });
    pushAuditoryCountTelemetry(event);
    saveAuditoryCountTelemetry(event);
    setResult({ input, error: judgement.error, accuracy: judgement.accuracy, elapsedMs: elapsed });
    setPhase('result');
  }, [stopAudio]);

  useEffect(() => () => {
    if (playingRef.current && !finishedRef.current && streamRef.current) {
      const elapsed = startedAtRef.current === null ? 0 : Date.now() - startedAtRef.current;
      const event = makeAuditoryCountEvent({
        type: 'exit', levelIndex: levelRef.current, target: streamRef.current.target,
        answer: streamRef.current.answer, inputCount: 0, elapsedMs: elapsed,
      });
      pushAuditoryCountTelemetry(event);
      saveAuditoryCountTelemetry(event);
    }
    stopAudio();
  }, [stopAudio]);

  const finishListening = useCallback((): void => {
    if (finishedRef.current) return;
    stopAudio();
    setElapsedMs(configRef.current.seconds * 1000);
    setPhase('input');
    setFeedback('听完了，凭记忆输入你听到的次数。');
  }, [stopAudio]);

  const start = (): void => {
    const activeConfig = configRef.current;
    const activeLevel = activeConfig.levels[levelRef.current] ?? activeConfig.levels[0];
    const activeStream = createDigitStream(activeLevel, activeConfig.seconds, activeConfig.seed);
    streamRef.current = activeStream;
    setStream(activeStream);
    startedAtRef.current = Date.now();
    elapsedRef.current = 0;
    spokenRef.current = 0;
    finishedRef.current = false;
    playingRef.current = true;
    setElapsedMs(0);
    setInputCount('');
    setResult(null);
    setFeedback('');
    setPhase('playing');
    setVoiceSupported('speechSynthesis' in window && activeConfig.voice);

    const speech = createSpeechStream(activeConfig.voice);
    speechRef.current = speech;
    if (activeConfig.voice && !speech.supported) setVoiceSupported(false);
    if (activeLevel.noise > 0) {
      const lab = createAudioLab();
      labRef.current = lab;
      if (lab) {
        void lab.resume();
        noiseRef.current = createNoiseLoop(lab, activeLevel.noise);
      }
    }
    pushAuditoryCountTelemetry(makeAuditoryCountEvent({
      type: 'start', levelIndex: levelRef.current, target: activeLevel.target,
      answer: activeStream.answer, inputCount: 0, elapsedMs: 0,
    }));

    if (tickRef.current !== null) window.clearInterval(tickRef.current);
    tickRef.current = window.setInterval(() => {
      if (finishedRef.current || startedAtRef.current === null) return;
      const elapsed = Date.now() - startedAtRef.current;
      elapsedRef.current = elapsed;
      setElapsedMs(elapsed);
      const index = Math.floor(elapsed / activeLevel.slotMs);
      while (spokenRef.current <= index && spokenRef.current < activeStream.tokens.length) {
        const digit = activeStream.tokens[spokenRef.current];
        speech.speak(String(digit), activeLevel.rate);
        spokenRef.current += 1;
      }
      if (elapsed >= activeConfig.seconds * 1000) {
        finishListening();
        if (activeConfig.autosolve) finish(activeStream.answer);
      }
    }, 100);
  };

  const selectLevel = (index: number): void => {
    if (phase !== 'intro') return;
    setLevelIndex(index);
    levelRef.current = index;
  };

  const pressDigit = (digit: string): void => {
    setInputCount(current => current.length >= 2 ? current : `${current}${digit}`);
  };

  useEffect(() => {
    if (phase !== 'input') return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (/^[0-9]$/.test(event.key)) {
        event.preventDefault();
        setInputCount(current => current.length >= 2 ? current : `${current}${event.key}`);
      } else if (event.key === 'Backspace') {
        event.preventDefault();
        setInputCount(current => current.slice(0, -1));
      } else if (event.key === 'Enter' && inputCount) {
        event.preventDefault();
        finish(Number(inputCount));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finish, inputCount, phase]);

  const level = config.levels[levelIndex] ?? config.levels[0];
  const progress = Math.min(1, elapsedMs / (config.seconds * 1000));
  const encouragement = result ? encouragementForCount(result.error) : '';
  const isShortTest = config.seconds !== 60;

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.intro}>
      <p className={styles.eyebrow}>听觉选题 E1 · 听觉持续注意</p>
      <h1>听数报数·数字捕获</h1>
      <p className={styles.lead}>听一串数字，只数目标数字出现了几次。播放时看不到文字，听完凭记忆输入答案。</p>

      <div className={styles.targetCard}>
        <div><span>这次要数的数字</span><strong data-e1-target={level.target}>{level.target}</strong></div>
        <EarSignal />
      </div>

      <div className={styles.levelRow} role="group" aria-label="选择语速档位">
        {config.levels.map((item, index) => <button
          key={index}
          type="button"
          className={styles.level}
          data-selected={index === levelIndex || undefined}
          aria-pressed={index === levelIndex}
          onClick={() => selectLevel(index)}
        >
          <strong>{item.rate.toFixed(1)}×</strong><span>{item.count} 次</span>
        </button>)}
      </div>

      <ol className={styles.rules}>
        <li>先记住目标数字，再点「开始听」；没点之前不会出声。</li>
        <li>播放时只显示进度条，不看文字，在心里跟着数。</li>
        <li>听完用数字键盘输入次数，差得越少成绩越好。</li>
        <li>语音由浏览器朗读，音色因设备不同；语速 1.0–1.6 倍，音调保持不变。</li>
      </ol>

      {celebrating && <p className={styles.celebration}>升级啦！这次数字更多、说得更快 ✨</p>}
      {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>开始听{isShortTest ? `（${config.seconds} 秒测试）` : ''}</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}

    {phase === 'playing' && stream && <section
      className={styles.playing}
      aria-label="听数字阶段"
      data-phase="playing"
      data-e1-target={stream.target}
      data-e1-answer={stream.answer}
      data-e1-elapsed={Math.round(elapsedMs)}
      data-e1-voice={voiceSupported}
    >
      <div className={styles.soundStage}>
        <EarSignal />
      </div>
      {!voiceSupported && <p className={styles.status} role="status">当前浏览器或设备没有可用的中文语音；本轮仍会按期结束，可凭节奏练习，但无法听清数字。</p>}
      <div className={styles.progressTrack} aria-hidden="true">
        <span style={{ width: `${Math.round(progress * 100)}%` }} />
      </div>
      <button type="button" className={styles.exitIcon} aria-label="中途退出" onClick={() => {
        if (!streamRef.current) return;
        const elapsed = startedAtRef.current === null ? 0 : Date.now() - startedAtRef.current;
        const event = makeAuditoryCountEvent({
          type: 'exit', levelIndex: levelRef.current, target: streamRef.current.target,
          answer: streamRef.current.answer, inputCount: 0, elapsedMs: elapsed,
        });
        pushAuditoryCountTelemetry(event);
        saveAuditoryCountTelemetry(event);
        finishedRef.current = true;
        playingRef.current = false;
        stopAudio();
        window.location.assign(runtime.href('/child/play/games'));
      }}>×</button>
    </section>}

    {phase === 'input' && stream && <section className={styles.inputPanel} aria-label="输入听到的次数">
      <p className={styles.eyebrow}>播放结束</p>
      <h2>你听到几个「{stream.target}」？</h2>
      <p className={styles.answerDisplay} aria-live="polite">{inputCount || '—'}</p>
      <div className={styles.keypad} role="group" aria-label="数字键盘">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(digit => <button
          key={digit} type="button" className={styles.key} onClick={() => pressDigit(digit)}
        >{digit}</button>)}
        <button type="button" className={styles.keyWide} onClick={() => setInputCount('')}>清除</button>
        <button type="button" className={styles.key} onClick={() => pressDigit('0')}>0</button>
        <button type="button" className={styles.keyWide} onClick={() => setInputCount(current => current.slice(0, -1))}>退格</button>
      </div>
      {feedback && <p className={styles.status} role="status">{feedback}</p>}
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" disabled={!inputCount} onClick={() => finish(Number(inputCount))}>提交答案</ChildButton>
      </div>
    </section>}

    {phase === 'result' && result && stream && <section
      className={styles.result}
      aria-label="听数报数结果"
      data-e1-input={result.input}
      data-e1-answer={stream.answer}
      data-e1-error={result.error}
      data-e1-score={result.error}
      data-e1-accuracy={result.accuracy}
    >
      <p className={styles.eyebrow}>{result.error === 0 ? '全部数对' : '本轮结束'}</p>
      <h1>{result.error === 0 ? '小耳朵抓住啦！' : '听听看，再数一次'}</h1>
      <p className={styles.lead}>{encouragement}</p>
      <dl className={styles.stats}>
        <div><dt>目标数字</dt><dd>{stream.target}</dd></div>
        <div><dt>实际次数</dt><dd>{stream.answer}</dd></div>
        <div><dt>你的答案</dt><dd>{result.input}</dd></div>
        <div><dt>误差</dt><dd>{result.error}</dd></div>
      </dl>
      <p className={styles.note}>成绩口径 = 计数误差绝对值，越小越好。浏览器语音合成受设备音色和断句影响，仅作练习参考。</p>
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>再听一次</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
