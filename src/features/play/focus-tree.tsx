'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import { FocusTreeArt } from './focus-tree-art';
import {
  FOCUS_TREE_CONFIG, FOCUS_TREE_AWAY_LIMIT_MS, adaptFocusTreeLevel,
  chooseSpecies, clearActiveSession, durationMs, focusAccuracy, focusScore, initFocusTreeTelemetry,
  judgeAway, makeFocusTreeEvent, notifyFocusComplete, parseFocusTreeConfig, pushFocusTreeTelemetry,
  readActiveSession, readFocusTreeRecord, readUnlockedSpecies, requestNotificationPermission,
  saveActiveSession, saveFocusTreeTelemetry, speciesById, unlockSpecies, visibleTreeStage,
  type FocusTreeConfig, type FocusTreeTelemetryEvent, type TreeSpeciesId,
} from './focus-tree-logic';
import styles from './focus-tree.module.css';

type Phase = 'intro' | 'playing' | 'result';

interface ResultState {
  elapsedMs: number;
  targetMs: number;
  violations: number;
  completed: boolean;
  species: TreeSpeciesId;
  unlockedNow: boolean;
}

const formatClock = (ms: number): string => {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

export function FocusTreeGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<FocusTreeConfig>(FOCUS_TREE_CONFIG);
  const [levelIndex, setLevelIndex] = useState(1);
  const [species, setSpecies] = useState<TreeSpeciesId>('apple');
  const [unlocked, setUnlocked] = useState<TreeSpeciesId[]>([]);
  const [phase, setPhase] = useState<Phase>('intro');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [violations, setViolations] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [message, setMessage] = useState('');
  const [celebrating, setCelebrating] = useState(false);
  const [result, setResult] = useState<ResultState | null>(null);
  const [notifyAllowed, setNotifyAllowed] = useState(false);
  const [motionEnabled, setMotionEnabled] = useState(true);

  const configRef = useRef<FocusTreeConfig>(FOCUS_TREE_CONFIG);
  const levelIndexRef = useRef(1);
  const speciesRef = useRef<TreeSpeciesId>('apple');
  const targetRef = useRef(10 * 60_000);
  const startedAtRef = useRef<number | null>(null);
  const violationsRef = useRef(0);
  const elapsedRef = useRef(0);
  const tickRef = useRef<number | null>(null);
  const hiddenAtRef = useRef<number | null>(null);
  const playingRef = useRef(false);
  const finishedRef = useRef(false);
  const finishRef = useRef<(type: 'end' | 'exit') => void>(() => {});

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initFocusTreeTelemetry();
      const parsed = parseFocusTreeConfig(window.location.search);
      configRef.current = parsed;
      const recent = readFocusTreeRecord().recentAccuracy;
      const adjusted = adaptFocusTreeLevel(recent, parsed.startLevel, parsed.levels.length);
      if (!active) return;
      const unlockedNow = readUnlockedSpecies();
      setConfig(parsed);
      setLevelIndex(adjusted);
      levelIndexRef.current = adjusted;
      setUnlocked(unlockedNow);
      const chosen = parsed.species === 'auto'
        ? chooseSpecies(unlockedNow, recent.length) : parsed.species;
      setSpecies(chosen);
      speciesRef.current = chosen;
      targetRef.current = durationMs(parsed.levels[adjusted], parsed.seconds);
      if (parsed.species !== 'auto') {
        setMessage(`这次专门种一棵${speciesById(parsed.species).name}。`);
      } else if (adjusted !== parsed.startLevel) {
        const type: FocusTreeTelemetryEvent['type'] = adjusted > parsed.startLevel ? 'level_up' : 'level_down';
        pushFocusTreeTelemetry(makeFocusTreeEvent({
          type, config: parsed, levelIndex: adjusted, focusedMs: 0,
          targetMs: targetRef.current, violations: 0, stage: 0,
          accuracy: recent[recent.length - 1] ?? 1,
        }));
        if (adjusted > parsed.startLevel) setCelebrating(true);
        setMessage(adjusted > parsed.startLevel
          ? '上一轮专注完成得稳！这次时间更长一点。'
          : '这次时间短一点，先把小树好好种起来。');
      } else {
        setMessage('选一个专注时长，完成后就能解锁一种新树。');
      }
      const abandoned = readActiveSession();
      if (abandoned) {
        clearActiveSession();
        setFeedback('上次专注中途离开了，小树没有长成。重新开始，把这段时间留给小树吧。');
      }
    });
    void runtime.getRepository().readSettings()
      .then(settings => { if (active) setMotionEnabled(settings.motionEnabled); })
      .catch(() => {});
    return () => { active = false; };
  }, [runtime]);

  const clearTimer = useCallback((): void => {
    if (tickRef.current !== null) { window.clearInterval(tickRef.current); tickRef.current = null; }
  }, []);

  const finish = useCallback((type: 'end' | 'exit'): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    playingRef.current = false;
    clearTimer();
    const elapsed = startedAtRef.current === null ? elapsedRef.current
      : Math.min(targetRef.current, Date.now() - startedAtRef.current);
    const activeSpecies = speciesRef.current;
    const targetMs = targetRef.current;
    const stage = visibleTreeStage(targetMs > 0 ? elapsed / targetMs : 0, violationsRef.current);
    const completed = type === 'end' && elapsed >= targetMs;
    const event = makeFocusTreeEvent({
      type, config: configRef.current, levelIndex: levelIndexRef.current,
      focusedMs: elapsed, targetMs, violations: violationsRef.current, stage,
    });
    pushFocusTreeTelemetry(event);
    saveFocusTreeTelemetry(event);
    clearActiveSession();
    setElapsedMs(elapsed);
    if (type === 'end') {
      const previous = readUnlockedSpecies();
      const nextUnlocked = completed ? unlockSpecies(activeSpecies) : previous;
      setUnlocked(nextUnlocked);
      if (completed) notifyFocusComplete(speciesById(activeSpecies).name, Math.round(targetMs / 60_000));
      setResult({
        elapsedMs: elapsed,
        targetMs,
        violations: violationsRef.current,
        completed,
        species: activeSpecies,
        unlockedNow: completed && !previous.includes(activeSpecies),
      });
      setPhase('result');
    }
  }, [clearTimer]);
  useEffect(() => { finishRef.current = finish; }, [finish]);

  useEffect(() => () => {
    if (playingRef.current && !finishedRef.current) {
      const elapsed = startedAtRef.current === null ? 0 : Date.now() - startedAtRef.current;
      const event = makeFocusTreeEvent({
        type: 'exit', config: configRef.current, levelIndex: levelIndexRef.current,
        focusedMs: elapsed, targetMs: targetRef.current, violations: violationsRef.current,
        stage: 0,
      });
      pushFocusTreeTelemetry(event);
      saveFocusTreeTelemetry(event);
      clearActiveSession();
      playingRef.current = false;
    }
  }, []);

  useEffect(() => {
    const onVisibility = (): void => {
      if (!playingRef.current) return;
      if (document.hidden) {
        hiddenAtRef.current = Date.now();
        return;
      }
      const hiddenAt = hiddenAtRef.current;
      hiddenAtRef.current = null;
      if (hiddenAt === null) return;
      const awayMs = Date.now() - hiddenAt;
      if (judgeAway(awayMs, FOCUS_TREE_AWAY_LIMIT_MS)) {
        violationsRef.current += 1;
        setViolations(violationsRef.current);
        setFeedback(`离开页面超过 ${FOCUS_TREE_AWAY_LIMIT_MS / 1000} 秒，小树枯萎一档。回来继续，还能把时间种完。`);
      } else if (awayMs > 1200) {
        setFeedback('回来啦，小树还在。切后台时间不会算作专注只会记一次违约。');
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => { document.removeEventListener('visibilitychange', onVisibility); };
  }, []);

  const registerTick = (): void => {
    if (finishedRef.current) return;
    if (startedAtRef.current === null) return;
    const elapsed = Date.now() - startedAtRef.current;
    elapsedRef.current = elapsed;
    setElapsedMs(elapsed);
    if (elapsed >= targetRef.current) finishRef.current('end');
  };

  const start = (): void => {
    const activeConfig = configRef.current;
    const activeLevel = activeConfig.levels[levelIndexRef.current] ?? activeConfig.levels[0];
    const targetMs = durationMs(activeLevel, activeConfig.seconds);
    const chosen = activeConfig.species === 'auto'
      ? chooseSpecies(readUnlockedSpecies(), 0) : activeConfig.species;
    speciesRef.current = chosen;
    setSpecies(chosen);
    targetRef.current = targetMs;
    startedAtRef.current = Date.now();
    violationsRef.current = 0;
    elapsedRef.current = 0;
    hiddenAtRef.current = null;
    finishedRef.current = false;
    playingRef.current = true;
    setElapsedMs(0);
    setViolations(0);
    setFeedback('小树正在长大，把页面留在前台陪它。');
    setResult(null);
    setPhase('playing');
    saveActiveSession({ startedAt: startedAtRef.current, targetMs, species: chosen });
    clearTimer();
    tickRef.current = window.setInterval(registerTick, 250);
    pushFocusTreeTelemetry(makeFocusTreeEvent({
      type: 'start', config: activeConfig, levelIndex: levelIndexRef.current,
      focusedMs: 0, targetMs, violations: 0, stage: 0,
    }));
    if (activeConfig.notify) {
      void requestNotificationPermission().then(granted => {
        if (granted) setNotifyAllowed(true);
      });
    }
  };

  const selectDuration = (index: number): void => {
    if (phase !== 'intro') return;
    const nextLevel = config.levels[index];
    if (!nextLevel) return;
    setLevelIndex(index);
    levelIndexRef.current = index;
    targetRef.current = durationMs(nextLevel, config.seconds);
  };

  const level = config.levels[levelIndex] ?? config.levels[0];
  const targetMs = config.seconds !== null ? config.seconds * 1000 : level.minutes * 60_000;
  const progress = targetMs > 0 ? Math.min(1, elapsedMs / targetMs) : 0;
  const stage = visibleTreeStage(progress, violations);
  const speciesInfo = speciesById(species);
  const previewTarget = durationMs(level, config.seconds);

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.intro}>
      <p className={styles.eyebrow}>专注力选题 F4 · 承诺装置</p>
      <h1>专注小树·番茄钟</h1>
      <p className={styles.lead}>选一段时间，认真做自己的事，让屏幕里的小树慢慢长大。中途切到别的页面超过 10 秒，小树就会枯萎一档；坚持到时间结束，就能解锁一棵新树。</p>

      <div className={styles.previewCard}>
        <div className={styles.previewTree}><FocusTreeArt species={species} stage={2} /></div>
        <div>
          <strong>这次种{speciesInfo.name}</strong>
          <p>{level.minutes} 分钟 · {config.seconds !== null ? `${config.seconds} 秒（测试）` : '安静陪着小树长大'}</p>
        </div>
      </div>

      <div className={styles.durationRow} role="group" aria-label="选择专注时长">
        {config.levels.map((item, index) => <button
          key={index}
          type="button"
          className={styles.duration}
          data-selected={index === levelIndex || undefined}
          aria-pressed={index === levelIndex}
          onClick={() => selectDuration(index)}
        >
          <strong>{item.minutes}</strong><span>分钟</span>
        </button>)}
      </div>

      <ol className={styles.rules}>
        <li><strong>把页面留在前台</strong>，小树会随专注进度长高。</li>
        <li>切到别的应用或标签页超过 10 秒，记一次违约，小树枯萎一档。</li>
        <li>完成时尝试发送一条本地通知（需要浏览器授权），并解锁一种树种。</li>
        <li>成绩 = 专注时长 + 违约次数。H5 在后台无法可靠常驻，所以只记录“离开超过 10 秒”，不会在后台偷偷继续。</li>
      </ol>

      {unlocked.length > 0 && <p className={styles.unlocked}>已解锁：{unlocked.map(id => speciesById(id).name).join('、')}</p>}
      {celebrating && <p className={styles.celebration}>升级啦！这次可以挑战更长的专注时间 ✨</p>}
      {(message || feedback) && <p className={styles.status} role="status" aria-live="polite">{feedback || message}</p>}
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>开始专注 {config.seconds !== null ? `${config.seconds} 秒` : `${level.minutes} 分钟`}</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}

    {phase === 'playing' && <section className={styles.stage} aria-label="专注小树计时">
      <div className={styles.stageHead}>
        <div>
          <p className={styles.eyebrow}>{speciesInfo.name} · 第 {levelIndex + 1} 档</p>
          <h2>小树正在长大</h2>
        </div>
        <p className={styles.hud} role="timer" aria-label="剩余专注时间">
          剩余 <strong>{formatClock(previewTarget - elapsedMs)}</strong>
          <span>违约 {violations}</span>
        </p>
      </div>

      <div className={styles.timerCard} data-stage={stage} data-violations={violations} data-progress={Math.round(progress * 100)} data-motion={motionEnabled ? 'on' : 'off'}>
        <div className={styles.treeStage} data-withered={violations > 0 || undefined}>
          <FocusTreeArt species={species} stage={stage} withered={violations > 0} />
        </div>
        <div className={styles.progressTrack} aria-hidden="true">
          <span style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
        <p className={styles.progressLabel}>{Math.round(progress * 100)}% · {stage === 0 ? '种子在土里' : stage === 1 ? '冒出了小芽' : stage === 2 ? '长成小树苗' : '专注小树长成啦'}</p>
      </div>

      <p className={styles.feedback} role="status" aria-live="polite">
        {feedback || (notifyAllowed ? '完成后会发一条通知提醒你。' : '把页面留在前台，小树才不会枯萎。')}
      </p>
      <div className={styles.actions}>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => finish('exit')}>中途退出</ActionLink>
      </div>
    </section>}

    {phase === 'result' && result && <section
      className={styles.result}
      aria-label="专注小树结果"
      data-completed={result.completed}
      data-elapsed={Math.round(result.elapsedMs / 1000)}
      data-target={Math.round(result.targetMs / 1000)}
      data-violations={result.violations}
      data-stage={visibleTreeStage(result.targetMs > 0 ? result.elapsedMs / result.targetMs : 0, result.violations)}
      data-score={focusScore(result.elapsedMs, result.violations)}
      data-accuracy={focusAccuracy(result.elapsedMs, result.targetMs, result.violations)}
      data-species={result.species}
      data-unlocked={result.unlockedNow}
    >
      <p className={styles.eyebrow}>{result.completed ? '专注完成' : '这次没有种完'}</p>
      <h1>{result.completed ? `${speciesById(result.species).name}长成啦！` : '小树停在这里了'}</h1>
      <div className={styles.resultTree}>
        <FocusTreeArt
          species={result.species}
          stage={visibleTreeStage(result.targetMs > 0 ? result.elapsedMs / result.targetMs : 0, result.violations)}
          withered={result.violations > 0}
        />
      </div>
      <p className={styles.lead}>
        {result.completed
          ? result.unlockedNow
            ? `坚持了 ${Math.round(result.targetMs / 60_000)} 分钟，解锁了新树种：${speciesById(result.species).name}。`
            : `又完成一次专注，${speciesById(result.species).name}已经在你收藏里了。`
          : '时间还没到就离开了。下次选短一点的时间，先把一棵小树完整种起来。'}
      </p>
      <dl className={styles.stats}>
        <div><dt>专注时长</dt><dd>{(result.elapsedMs / 60_000).toFixed(1)} 分钟</dd></div>
        <div><dt>目标</dt><dd>{Math.round(result.targetMs / 60_000)} 分钟</dd></div>
        <div><dt>违约</dt><dd>{result.violations} 次</dd></div>
        <div><dt>成绩</dt><dd>{focusScore(result.elapsedMs, result.violations)}</dd></div>
      </dl>
      {unlocked.length > 0 && <p className={styles.unlocked}>已解锁树种：{unlocked.map(id => speciesById(id).name).join('、')}</p>}
      <p className={styles.note}>成绩口径：专注分钟数加违约次数。H5 无法可靠后台常驻，离开页面超过 10 秒只记违约，不会把后台时间算作专注。浏览器计时，仅作趋势参考。</p>
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>再种一棵</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
