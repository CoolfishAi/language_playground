'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import {
  CLASSROOM_CONFIG, CLASSROOM_SIMILARITY_DIGITS, accuracyClassroom,
  adaptClassroomLevel, createClassroomBoard, createFloatingDistractors,
  initClassroomTelemetry, makeClassroomEvent, parseClassroomConfig,
  pushClassroomTelemetry, readClassroomRecord, saveClassroomTelemetry,
  scoreClassroom, tallyClassroom,
  type ClassroomCell, type ClassroomConfig, type ClassroomTelemetryEvent,
  type FloatingDistractor,
} from './noisy-classroom-logic';
import styles from './noisy-classroom.module.css';

type Phase = 'intro' | 'playing' | 'result';

interface AudioHandle {
  ctx: AudioContext;
  source: AudioBufferSourceNode;
}

/** Brown-ish loop generated locally; no audio file, network request or CDN. */
function createNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let index = 0; index < data.length; index++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[index] = last * 3.5;
  }
  return buffer;
}

export function NoisyClassroomGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<ClassroomConfig>(CLASSROOM_CONFIG);
  const [levelIndex, setLevelIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [board, setBoard] = useState<ClassroomCell[]>([]);
  const [floating, setFloating] = useState<FloatingDistractor[]>([]);
  const [marked, setMarked] = useState<string[]>([]);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [message, setMessage] = useState('');
  const [noise, setNoise] = useState(false);
  const [confirmingNoise, setConfirmingNoise] = useState(false);
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [celebrating, setCelebrating] = useState(false);
  const startRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const audioRef = useRef<AudioHandle | null>(null);
  const finishedRef = useRef(false);
  const draggingRef = useRef(false);
  const dragModeRef = useRef<'add' | 'remove'>('add');
  const finishRef = useRef<(type: 'end' | 'exit') => void>(() => {});

  const level = config.levels[levelIndex] ?? config.levels[0];
  const currentElapsed = (): number => startRef.current === null ? 0 : Math.max(0, Date.now() - startRef.current);

  const teardownAudio = useCallback((): void => {
    const handle = audioRef.current;
    audioRef.current = null;
    if (!handle) return;
    try { handle.source.stop(); } catch { /* already stopped */ }
    try { void handle.ctx.close().catch(() => {}); } catch { /* already closed */ }
  }, []);

  useEffect(() => () => teardownAudio(), [teardownAudio]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initClassroomTelemetry();
      const parsed = parseClassroomConfig(window.location.search);
      const recent = readClassroomRecord().recentAccuracy;
      const adjusted = adaptClassroomLevel(recent, parsed.startLevel, parsed.levels.length);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      setNoise(parsed.noise);
      if (adjusted !== parsed.startLevel) {
        const type: ClassroomTelemetryEvent['type'] = adjusted > parsed.startLevel ? 'level_up' : 'level_down';
        pushClassroomTelemetry(makeClassroomEvent({
          type, config: parsed, levelIndex: adjusted,
          accuracy: recent[recent.length - 1] ?? 1,
        }));
        if (adjusted > parsed.startLevel) setCelebrating(true);
        setMessage(adjusted > parsed.startLevel
          ? '上一局找得很准！这次干扰更多、更像目标。'
          : '这次干扰少一些，慢慢找，别着急。');
      } else {
        setMessage(`在 ${parsed.size}×${parsed.size} 的数字方阵里找出所有 ${parsed.target}，旁边飘动的数字只是干扰。`);
      }
    });
    void runtime.getRepository().readSettings()
      .then(settings => { if (active) setMotionEnabled(settings.motionEnabled); })
      .catch(() => {});
    return () => { active = false; };
  }, [runtime]);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
  }, []);
  useEffect(() => {
    const stop = (): void => { draggingRef.current = false; };
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    return () => {
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
  }, []);

  const finish = useCallback((type: 'end' | 'exit'): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (timerRef.current !== null) { window.clearInterval(timerRef.current); timerRef.current = null; }
    const elapsed = Math.round(currentElapsed());
    const tally = tallyClassroom(board, marked);
    const accuracy = accuracyClassroom(tally);
    const event = makeClassroomEvent({
      type, config, levelIndex, elapsedMs: elapsed,
      accuracy, tally, noise,
    });
    pushClassroomTelemetry(event);
    saveClassroomTelemetry(event);
    // Never leave sound playing after the round or on the result page.
    teardownAudio();
    setNoise(false);
    setElapsedMs(elapsed);
    if (type === 'end') setPhase('result');
  }, [board, marked, config, levelIndex, noise, teardownAudio]);

  useEffect(() => { finishRef.current = finish; }, [finish]);

  const start = (): void => {
    finishedRef.current = false;
    const chosen = config.levels[levelIndex] ?? config.levels[0];
    setBoard(createClassroomBoard(config, levelIndex));
    setFloating(createFloatingDistractors(chosen));
    setMarked([]);
    setElapsedMs(0);
    setPhase('playing');
    setMessage(`找出所有 ${config.target}。漏划不提示，找完点「交卷」看结果。`);
    startRef.current = Date.now();
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      if (startRef.current === null) return;
      const elapsed = currentElapsed();
      setElapsedMs(elapsed);
      if (config.timeLimitSec > 0 && elapsed >= config.timeLimitSec * 1000) finishRef.current('end');
    }, 200);
    pushClassroomTelemetry(makeClassroomEvent({
      type: 'start', config, levelIndex, accuracy: 1, noise,
    }));
  };

  const beginNoise = useCallback((): void => {
    if (typeof window === 'undefined' || audioRef.current) return;
    try {
      const AudioCtor = window.AudioContext
        ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) {
        setMessage('当前浏览器不支持环境音，不影响继续游戏。');
        return;
      }
      const ctx = new AudioCtor();
      const source = ctx.createBufferSource();
      source.buffer = createNoiseBuffer(ctx);
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1200;
      const gain = ctx.createGain();
      gain.gain.value = 0.08;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start();
      void ctx.resume().catch(() => {});
      audioRef.current = { ctx, source };
      setNoise(true);
      setMessage('环境音已开启，随时可以关掉。');
    } catch {
      setMessage('环境音开启失败，不影响继续游戏。');
    }
  }, []);

  const toggleNoise = (): void => {
    if (noise) {
      teardownAudio();
      setNoise(false);
      setMessage('环境音已关闭。');
    } else {
      setConfirmingNoise(true);
    }
  };

  const applyDrag = (id: string): void => {
    if (phase !== 'playing' || finishedRef.current || !draggingRef.current) return;
    setMarked(previous => {
      const has = previous.includes(id);
      if (dragModeRef.current === 'add' && !has) return [...previous, id];
      if (dragModeRef.current === 'remove' && has) return previous.filter(value => value !== id);
      return previous;
    });
  };

  const beginDrag = (id: string): void => {
    if (phase !== 'playing' || finishedRef.current) return;
    draggingRef.current = true;
    dragModeRef.current = marked.includes(id) ? 'remove' : 'add';
    applyDrag(id);
  };

  const tally = tallyClassroom(board, marked);
  const score = scoreClassroom(tally);
  const targetCount = board.filter(cell => cell.isTarget).length;

  const renderGrid = (reveal: boolean): React.JSX.Element => <div
    className={styles.grid}
    data-target-count={targetCount}
    data-motion={motionEnabled ? 'on' : 'off'}
    style={{ gridTemplateColumns: `repeat(${config.size}, minmax(48px, 1fr))` }}
    role="group"
    aria-label={`${config.size} 乘 ${config.size} 数字方阵`}
  >
    {board.map(cell => {
      const isMarked = marked.includes(cell.id);
      return <button
        key={cell.id}
        type="button"
        className={styles.cell}
        data-marked={isMarked || undefined}
        data-missed={reveal && cell.isTarget && !isMarked || undefined}
        data-false={reveal && !cell.isTarget && isMarked || undefined}
        data-correct={reveal && cell.isTarget && isMarked || undefined}
        disabled={reveal}
        aria-label={`数字 ${cell.value}${isMarked ? '，已划' : ''}${reveal && cell.isTarget && !isMarked ? '，漏划' : ''}${reveal && !cell.isTarget && isMarked ? '，误划' : ''}`}
        aria-pressed={isMarked}
        onPointerDown={event => { if (!reveal) { event.preventDefault(); beginDrag(cell.id); } }}
        onPointerEnter={() => { if (!reveal) applyDrag(cell.id); }}
        onClick={event => { if (!reveal && event.detail === 0) beginDrag(cell.id); }}
      >{cell.value}</button>;
    })}
  </div>;

  const noiseButton = <ChildButton
    variant="secondary"
    data-noise-state={noise ? 'on' : 'off'}
    aria-pressed={noise}
    onClick={toggleNoise}
  >{noise ? '关闭环境音' : '开启环境音'}</ChildButton>;

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.intro}>
      <p className={styles.eyebrow}>专注力选题 B4 · 抗干扰划消</p>
      <h1>嘈杂教室·找目标</h1>
      <p className={styles.lead}>旁边有图形飘来飘去，也可能有轻轻的教室背景声。别被它们带走，把数字 {config.target} 全部找出来。</p>
      <div className={styles.introGrid} aria-hidden="true">
        {[8, 6, 9, 8, 3, 8, 0, 6, 8].map((value, index) => <span key={index} data-target={value === config.target}>{value}</span>)}
      </div>
      <p className={styles.note}>默认 {config.size}×{config.size} 格、限时 {config.timeLimitSec || '∞'} 秒，干扰图形 {CLASSROOM_CONFIG.levels[0].distractors}→{CLASSROOM_CONFIG.levels[2].distractors} 个。背景音默认关闭，开启需要再确认一次；关掉声音也完全能玩。</p>
      {celebrating && <p className={styles.celebration}>升级啦！这次更像真的教室 ✨</p>}
      {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
      <div className={styles.actions}>
        <ChildButton variant="primary" onClick={start}>开始找目标</ChildButton>
        {noiseButton}
      </div>
    </section>}

    {phase === 'playing' && <section className={styles.boardCard} aria-label="嘈杂教室找目标游戏">
      <div className={styles.boardHead}>
        <p className={styles.boardTitle}>嘈杂教室 · {config.size}×{config.size}</p>
        <p className={styles.meta}>用时 <strong>{(elapsedMs / 1000).toFixed(1)} 秒</strong> · 已划 <strong>{marked.length}</strong> 格</p>
      </div>
      <p className={styles.hint}>找出所有的 <strong>{config.target}</strong>（漏划不提示，交卷后统一显示）</p>
      <div className={styles.stage} data-motion={motionEnabled ? 'on' : 'off'} data-noise-state={noise ? 'on' : 'off'}>
        <div className={styles.floatLayer} aria-hidden="true">
          {floating.map(item => <span
            key={item.id}
            data-floating="true"
            className={styles.floatingDigit}
            style={{
              left: `${item.x}%`, top: `${item.y}%`,
              animationDuration: `${item.durationMs}ms`,
              animationDelay: `${item.delayMs}ms`,
            }}
          >{item.digit}</span>)}
        </div>
        {renderGrid(false)}
      </div>
      <p className={styles.status} role="status" aria-live="polite">{message}</p>
      <p className={styles.noiseHint}><span data-similarity={level.similarity}>干扰强度：{level.distractors} 个 · {level.similarity === 'high' ? '很像' : level.similarity === 'medium' ? '有点像' : '不太像'}</span> · 相似数字 {CLASSROOM_SIMILARITY_DIGITS[level.similarity].join('、')}</p>
      <div className={styles.actions}>
        <ChildButton variant="primary" onClick={() => { finish('end'); }}>交卷看结果</ChildButton>
        {noiseButton}
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => { finish('exit'); }}>中途退出</ActionLink>
      </div>
    </section>}

    {phase === 'result' && <section
      className={styles.result}
      aria-label="嘈杂教室找目标完成结果"
      data-accuracy={accuracyClassroom(tally)}
      data-omissions={tally.omissions}
      data-false-alarms={tally.falseAlarms}
      data-elapsed={elapsedMs}
      data-level={levelIndex + 1}
      data-distractors={level.distractors}
      data-similarity={level.similarity}
      data-noise={noise ? 'on' : 'off'}
    >
      <p className={styles.eyebrow}>芽芽为你鼓掌</p>
      <h1>交卷啦！</h1>
      <p className={styles.lead}>你在 {config.size}×{config.size} 的数字方阵里找 {config.target}，看看漏划和误划各有多少。</p>
      <dl className={styles.stats}>
        <div><dt>用时</dt><dd>{(elapsedMs / 1000).toFixed(1)} 秒</dd></div>
        <div><dt>漏划</dt><dd>{tally.omissions} 处</dd></div>
        <div><dt>误划</dt><dd>{tally.falseAlarms} 处</dd></div>
        <div><dt>成绩</dt><dd>{score}</dd></div>
      </dl>
      <p className={styles.revealNote}>红色虚线是被漏掉的目标，黄色是对错划的干扰数字；绿色的是你找对的。</p>
      {renderGrid(true)}
      <p className={styles.note}>成绩是漏划加误划，数字越小越好。漏掉的目标和划错的格子已经分别标出来啦。</p>
      <div className={styles.actions}>
        <ChildButton variant="primary" onClick={start}>再玩一次</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}

    {confirmingNoise && <div className={styles.confirmOverlay} role="alertdialog" aria-modal="true" aria-labelledby="noise-confirm-title" data-noise-dialog="true">
      <div className={styles.confirmCard}>
        <h2 id="noise-confirm-title">确定开启环境音吗？</h2>
        <p>会播放一段轻柔的教室背景声，关掉声音也完全能玩。在公共场合请自觉保持安静。</p>
        <div className={styles.actions}>
          <ChildButton variant="primary" onClick={() => { setConfirmingNoise(false); beginNoise(); }}>确认开启</ChildButton>
          <ChildButton variant="secondary" onClick={() => setConfirmingNoise(false)}>先不开</ChildButton>
        </div>
      </div>
    </div>}
  </ResponsiveContainer></main>;
}
