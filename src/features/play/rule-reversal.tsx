'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import { createAudioLab, createNoiseLoop, scheduleTone, type AudioLab, type NoiseLoop } from './web-audio-lab';
import { createSpeechStream, type SpeechStream } from './auditory-speech';
import {
  RULE_REVERSAL_CONFIG, adaptRuleReversalLevel, correctSide, createWordStream,
  emptyRuleReversalTally, encouragementForRule, initRuleReversalTelemetry,
  judgeWordAnswer, makeRuleReversalEvent, parseRuleReversalConfig, pushRuleReversalTelemetry,
  readRuleReversalRecord, saveRuleReversalTelemetry, scoreRuleReversal, tallyWord,
  type RuleReversalConfig, type RuleReversalTally, type Side, type WordToken,
} from './rule-reversal-logic';
import styles from './rule-reversal.module.css';

type Phase = 'intro' | 'playing' | 'result';

function WaveBadge({ muted }: { muted: boolean }): React.JSX.Element {
  return <span className={styles.waveBadge} aria-hidden="true">
    <span data-muted={muted || undefined}>◖</span><span data-muted={muted || undefined}>◗</span>
    <i /><i /><i />
  </span>;
}

export function RuleReversalGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<RuleReversalConfig>(RULE_REVERSAL_CONFIG);
  const [levelIndex, setLevelIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [tokens, setTokens] = useState<WordToken[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [pressSide, setPressSide] = useState<Side | null>(null);
  const [message, setMessage] = useState('');
  const [celebrating, setCelebrating] = useState(false);
  const [result, setResult] = useState<{ tally: RuleReversalTally; elapsedMs: number } | null>(null);
  const [voiceSupported, setVoiceSupported] = useState(true);
  const [ruleFlash, setRuleFlash] = useState(false);

  const configRef = useRef(config);
  const levelRef = useRef(0);
  const tokensRef = useRef<WordToken[]>([]);
  const responsesRef = useRef<Array<Side | null>>([]);
  const spokenRef = useRef(0);
  const currentRef = useRef(0);
  const startedAtRef = useRef<number | null>(null);
  const tickRef = useRef<number | null>(null);
  const speechRef = useRef<SpeechStream | null>(null);
  const noiseRef = useRef<NoiseLoop | null>(null);
  const labRef = useRef<AudioLab | null>(null);
  const playingRef = useRef(false);
  const finishedRef = useRef(false);
  const finishRef = useRef<(type: 'end' | 'exit') => void>(() => {});

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initRuleReversalTelemetry();
      const parsed = parseRuleReversalConfig(window.location.search);
      configRef.current = parsed;
      const recent = readRuleReversalRecord().recentAccuracy;
      const adjusted = adaptRuleReversalLevel(recent, parsed.startLevel, parsed.levels.length);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      levelRef.current = adjusted;
      if (adjusted !== parsed.startLevel) {
        const type = adjusted > parsed.startLevel ? 'level_up' : 'level_down';
        pushRuleReversalTelemetry(makeRuleReversalEvent({
          type, levelIndex: adjusted, tally: emptyRuleReversalTally(), elapsedMs: 0,
        }));
        if (adjusted > parsed.startLevel) setCelebrating(true);
        setMessage(adjusted > parsed.startLevel
          ? '上一局反应得很准！这次词语更快、规则换得更勤。'
          : '这次说慢一点，先听清再拍。');
      } else {
        setMessage('听清词语是动物还是水果，再看横幅决定拍哪边。');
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

  const buildTally = useCallback((spoken: number): RuleReversalTally => {
    const activeTokens = tokensRef.current.slice(0, Math.max(0, Math.min(spoken, tokensRef.current.length)));
    let tally = emptyRuleReversalTally();
    activeTokens.forEach((token, index) => {
      const result = judgeWordAnswer(token, responsesRef.current[index] ?? null);
      tally = tallyWord(tally, result);
    });
    return tally;
  }, []);

  const finish = useCallback((type: 'end' | 'exit'): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    playingRef.current = false;
    stopAudio();
    const elapsed = startedAtRef.current === null ? 0 : Date.now() - startedAtRef.current;
    const tally = buildTally(spokenRef.current);
    const event = makeRuleReversalEvent({
      type, levelIndex: levelRef.current, tally, elapsedMs: elapsed,
    });
    pushRuleReversalTelemetry(event);
    saveRuleReversalTelemetry(event);
    if (type === 'end') {
      setResult({ tally, elapsedMs: elapsed });
      setPhase('result');
    }
  }, [buildTally, stopAudio]);
  useEffect(() => { finishRef.current = finish; }, [finish]);

  useEffect(() => () => {
    if (playingRef.current && !finishedRef.current) finishRef.current('exit');
    stopAudio();
  }, [stopAudio]);

  const registerTick = (): void => {
    if (finishedRef.current || startedAtRef.current === null) return;
    const activeConfig = configRef.current;
    const activeLevel = activeConfig.levels[levelRef.current] ?? activeConfig.levels[0];
    const elapsed = Date.now() - startedAtRef.current;
    const index = Math.min(
      tokensRef.current.length - 1,
      Math.floor(elapsed / activeLevel.wordMs),
    );
    if (index !== currentRef.current) {
      const previous = currentRef.current;
      currentRef.current = index;
      spokenRef.current = Math.max(spokenRef.current, index + 1);
      setCurrentIndex(index);
      setPressSide(null);
      const token = tokensRef.current[index];
      if (token && token.reversed !== tokensRef.current[index - 1]?.reversed) setRuleFlash(true);
      else setRuleFlash(false);
      if (token) speechRef.current?.speak(token.text, activeLevel.rate);
      if (activeConfig.autosolve) {
        for (let skipped = previous; skipped <= index; skipped++) {
          const skippedToken = tokensRef.current[skipped];
          if (skippedToken && responsesRef.current[skipped] === null) {
            responsesRef.current[skipped] = correctSide(skippedToken.category, skippedToken.reversed);
          }
        }
        if (token) setPressSide(correctSide(token.category, token.reversed));
      }
    }
    if (elapsed >= activeConfig.seconds * 1000) finishRef.current('end');
  };

  const start = (): void => {
    const activeConfig = configRef.current;
    const activeLevel = activeConfig.levels[levelRef.current] ?? activeConfig.levels[0];
    const activeTokens = createWordStream(activeLevel, activeConfig.seconds, activeConfig.seed);
    tokensRef.current = activeTokens;
    responsesRef.current = Array.from({ length: activeTokens.length }, () => null);
    spokenRef.current = Math.min(1, activeTokens.length);
    currentRef.current = 0;
    startedAtRef.current = Date.now();
    finishedRef.current = false;
    playingRef.current = true;
    setTokens(activeTokens);
    setCurrentIndex(0);
    setPressSide(null);
    setRuleFlash(false);
    setResult(null);
    setMessage('');
    setPhase('playing');
    const speech = createSpeechStream(activeConfig.voice);
    speechRef.current = speech;
    setVoiceSupported(activeConfig.voice && speech.supported);
    const lab = createAudioLab();
    labRef.current = lab;
    if (lab && activeLevel.noise > 0) {
      void lab.resume();
      noiseRef.current = createNoiseLoop(lab, activeLevel.noise);
    }
    if (activeTokens[0]) speech.speak(activeTokens[0].text, activeLevel.rate);
    if (activeTokens[0] && activeConfig.autosolve) {
      const side = correctSide(activeTokens[0].category, activeTokens[0].reversed);
      responsesRef.current[0] = side;
      setPressSide(side);
    }
    pushRuleReversalTelemetry(makeRuleReversalEvent({
      type: 'start', levelIndex: levelRef.current,
      tally: emptyRuleReversalTally(), elapsedMs: 0,
    }));
    if (tickRef.current !== null) window.clearInterval(tickRef.current);
    tickRef.current = window.setInterval(registerTick, 100);
  };

  const press = (side: Side): void => {
    if (finishedRef.current) return;
    const token = tokensRef.current[currentRef.current];
    if (!token) return;
    if (responsesRef.current[currentRef.current] !== null) return;
    responsesRef.current[currentRef.current] = side;
    setPressSide(side);
    if (labRef.current) {
      void labRef.current.resume();
      scheduleTone(labRef.current, { frequency: 420, durationMs: 60, volume: 0.1 });
    }
  };

  const selectLevel = (index: number): void => {
    if (phase !== 'intro') return;
    setLevelIndex(index);
    levelRef.current = index;
  };

  const token = tokens[currentIndex];
  const reversed = token?.reversed ?? false;
  const score = result ? scoreRuleReversal(result.tally) : null;
  const encouragement = score ? encouragementForRule(score) : '';
  const isShortTest = config.seconds !== 60;

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.intro}>
      <p className={styles.eyebrow}>听觉选题 E2 · 听觉 Go / No-Go</p>
      <h1>听词做动作·规则反转</h1>
      <p className={styles.lead}>听到动物点左边，听到水果点右边。做到一半，横幅会变色，左右规则也会跟着换。</p>

      <div className={styles.rulePreview} data-reversed="false">
        <div><span>动物</span><strong>动物</strong><small>点左边</small></div>
        <div><span>水果</span><strong>水果</strong><small>点右边</small></div>
        <WaveBadge muted={false} />
      </div>

      <div className={styles.levelRow} role="group" aria-label="选择语速档位">
        {config.levels.map((item, index) => <button
          key={index} type="button" className={styles.level}
          data-selected={index === levelIndex || undefined}
          aria-pressed={index === levelIndex}
          onClick={() => selectLevel(index)}
        >
          <strong>{item.rate.toFixed(2)}×</strong><span>{item.flipEvery} 词一换</span>
        </button>)}
      </div>

      <ol className={styles.rules}>
        <li>只播放词语，不显示文字；听到动物或水果才需要拍。</li>
        <li>动物先点左，水果先点右；规则反转后看横幅，左右跟着换。</li>
        <li>听到桌子、书包这类干扰词不要点；点错会算虚警。</li>
        <li>语音由浏览器朗读，音色因设备不同；前半程不显示对错，结束时一起结算。</li>
      </ol>

      {celebrating && <p className={styles.celebration}>升级啦！这次词语更快、反转更多 ✨</p>}
      {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>开始听词{isShortTest ? `（${config.seconds} 秒测试）` : ''}</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}

    {phase === 'playing' && token && <section
      className={styles.playing}
      aria-label="听词做动作阶段"
      data-phase="playing"
      data-e2-current={currentIndex}
      data-e2-category={token.category}
      data-e2-reversed={reversed}
      data-e2-word-count={tokens.length}
    >
      <div className={styles.ruleBanner} data-reversed={reversed} data-flash={ruleFlash || undefined} role="status" aria-live="polite">
        {reversed ? '规则反转：水果 → 左 · 动物 → 右' : '动物 → 左 · 水果 → 右'}
      </div>
      <div className={styles.wordStage}>
        <WaveBadge muted={!voiceSupported} />
        <p className={styles.ruleHint} aria-hidden="true">{reversed ? '这次反过来！' : '听清词语，再拍'}</p>
      </div>
      <div className={styles.callButtons}>
        <button type="button" className={styles.callButton} data-side="left" aria-label="拍左边"
          data-pressed={pressSide === 'left' || undefined}
          onClick={() => press('left')}
        ><span aria-hidden="true">←</span><strong>左边</strong></button>
        <button type="button" className={styles.callButton} data-side="right" aria-label="拍右边"
          data-pressed={pressSide === 'right' || undefined}
          onClick={() => press('right')}
        ><span aria-hidden="true">→</span><strong>右边</strong></button>
      </div>
      <p className={styles.progressText} aria-live="polite">第 {currentIndex + 1} 个词{token.category === 'distractor' ? ' · 干扰词' : ''}</p>
      <div className={styles.progressTrack} aria-hidden="true">
        <span style={{ width: `${Math.round(((currentIndex + 1) / tokens.length) * 100)}%` }} />
      </div>
      <div className={styles.actions}>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => finish('exit')}>中途退出</ActionLink>
      </div>
    </section>}

    {phase === 'result' && result && score && <section
      className={styles.result}
      aria-label="规则反转结果"
      data-e2-correct={result.tally.correct}
      data-e2-relevant={result.tally.relevant}
      data-e2-misses={result.tally.misses}
      data-e2-false-alarms={result.tally.falseAlarms}
      data-e2-accuracy={score.accuracy}
      data-e2-score={Math.round(score.composite * 100)}
    >
      <p className={styles.eyebrow}>本轮结束</p>
      <h1>{score.accuracy >= 0.8 ? '耳朵和手配合得真快！' : '规则换了，再慢一点也没关系'}</h1>
      <p className={styles.lead}>{encouragement}</p>
      <dl className={styles.stats}>
        <div><dt>正确率</dt><dd>{Math.round(score.accuracy * 100)}%</dd></div>
        <div><dt>虚警率</dt><dd>{Math.round(score.falseAlarmRate * 100)}%</dd></div>
        <div><dt>拍对</dt><dd>{result.tally.correct} / {result.tally.relevant}</dd></div>
        <div><dt>漏拍</dt><dd>{result.tally.misses}</dd></div>
      </dl>
      <p className={styles.note}>成绩综合分 = 正确率 − 虚警率；正确率用于自适应。语音为浏览器朗读，规则反转时只看横幅，不额外播报规则。</p>
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>再来一轮</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
