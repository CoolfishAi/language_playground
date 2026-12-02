'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import {
  CATCH_CONFIG, adaptCatchBallLevel, boostAfterCatch, createCatchBall,
  describeCatch, emptyCatchTally, initCatchBallTelemetry, judgeCatchBall,
  makeCatchBallEvent, moveCatchBalls, parseCatchBallConfig, pushCatchBallTelemetry,
  readCatchBallRecord, registerCatch, saveCatchBallTelemetry, scoreCatch, accuracyCatch,
  type CatchBall, type CatchBallConfig, type CatchBallTelemetryEvent, type CatchTally,
} from './catch-ball-logic';
import styles from './catch-ball.module.css';

type Phase = 'intro' | 'playing' | 'result';

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

const encouragement = (tally: CatchTally): string => {
  if (tally.catches >= 20 && tally.misses <= 1) return '眼睛和手配合得真好，一个都没漏掉！';
  if (tally.bestStreak >= 8) return '连续接住这么多，注意力真稳定！';
  if (tally.catches >= 5) return '接得不错，再练几次会更快！';
  return '没关系，盯住小球慢慢移球拍，下一次一定更好。';
};

export function CatchBallGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<CatchBallConfig>(CATCH_CONFIG);
  const [levelIndex, setLevelIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [renderIds, setRenderIds] = useState<Array<{ id: string }>>([]);
  const [tally, setTally] = useState<CatchTally>(emptyCatchTally());
  const [elapsedMs, setElapsedMs] = useState(0);
  const [message, setMessage] = useState('');
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [celebrating, setCelebrating] = useState(false);
  const [startToken, setStartToken] = useState(0);

  const fieldRef = useRef<HTMLDivElement | null>(null);
  const paddleRef = useRef<HTMLDivElement | null>(null);
  const ballNodesRef = useRef<Map<string, HTMLSpanElement>>(new Map());
  const ballsRef = useRef<CatchBall[]>([]);
  const tallyRef = useRef<CatchTally>(emptyCatchTally());
  const paddleXRef = useRef(0);
  const speedRef = useRef(0);
  const radiusRef = useRef(0);
  const spawnSeqRef = useRef(0);
  const configRef = useRef<CatchBallConfig>(CATCH_CONFIG);
  const levelIndexRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef(0);
  const elapsedRef = useRef(0);
  const uiAccRef = useRef(0);
  const pausedRef = useRef(false);
  const finishedRef = useRef(false);
  const finishRef = useRef<(type: 'end' | 'exit') => void>(() => {});

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initCatchBallTelemetry();
      const parsed = parseCatchBallConfig(window.location.search);
      const recent = readCatchBallRecord().recentAccuracy;
      const adjusted = adaptCatchBallLevel(recent, parsed.startLevel, parsed.levels.length);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      levelIndexRef.current = adjusted;
      if (adjusted !== parsed.startLevel) {
        const type: CatchBallTelemetryEvent['type'] = adjusted > parsed.startLevel ? 'level_up' : 'level_down';
        const chosen = parsed.levels[adjusted];
        pushCatchBallTelemetry(makeCatchBallEvent({
          type, config: parsed, levelIndex: adjusted,
          accuracy: recent[recent.length - 1] ?? 1,
          speed: parsed.baseSpeed * chosen.speedMul, radius: chosen.radius,
        }));
        if (adjusted > parsed.startLevel) setCelebrating(true);
        setMessage(adjusted > parsed.startLevel
          ? '上一局接得准！这次球更快、更小。'
          : '这次慢一点，先练稳稳接住。');
      } else {
        setMessage('手指左右移动球拍，接住落下来的小球；漏掉 3 个就结束。');
      }
    });
    void runtime.getRepository().readSettings()
      .then(settings => { if (active) setMotionEnabled(settings.motionEnabled); })
      .catch(() => {});
    return () => { active = false; };
  }, [runtime]);

  const finish = useCallback((type: 'end' | 'exit'): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    const elapsed = Math.round(elapsedRef.current);
    const event = makeCatchBallEvent({
      type, config: configRef.current, levelIndex: levelIndexRef.current,
      tally: tallyRef.current, elapsedMs: elapsed,
      speed: speedRef.current, radius: radiusRef.current,
    });
    pushCatchBallTelemetry(event);
    saveCatchBallTelemetry(event);
    setTally(tallyRef.current);
    setElapsedMs(elapsed);
    if (type === 'end') setPhase('result');
  }, []);
  useEffect(() => { finishRef.current = finish; }, [finish]);

  const start = useCallback((): void => {
    finishedRef.current = false;
    tallyRef.current = emptyCatchTally();
    elapsedRef.current = 0;
    uiAccRef.current = 0;
    spawnSeqRef.current = 0;
    const chosen = config.levels[levelIndex] ?? config.levels[0];
    speedRef.current = config.baseSpeed * chosen.speedMul;
    radiusRef.current = chosen.radius;
    ballsRef.current = [];
    setTally(emptyCatchTally());
    setElapsedMs(0);
    setPhase('playing');
    setStartToken(token => token + 1);
    setMessage('接住小球！每接 5 个会更快一点。');
    pushCatchBallTelemetry(makeCatchBallEvent({
      type: 'start', config, levelIndex,
      speed: speedRef.current, radius: radiusRef.current,
    }));
  }, [config, levelIndex]);

  // Measure the real field, seed the balls and run the animation loop.
  useLayoutEffect(() => {
    if (phase !== 'playing' || startToken === 0) return;
    const field = fieldRef.current;
    if (!field) return;
    const rect = field.getBoundingClientRect();
    const measured: CatchBallConfig = {
      ...config,
      field: { width: Math.max(1, rect.width), height: Math.max(1, rect.height) },
    };
    configRef.current = measured;
    const chosen = measured.levels[levelIndexRef.current] ?? measured.levels[0];
    speedRef.current = measured.baseSpeed * chosen.speedMul;
    radiusRef.current = chosen.radius;
    spawnSeqRef.current = 0;
    ballsRef.current = Array.from({ length: chosen.balls }, () =>
      createCatchBall({ speed: speedRef.current, radius: radiusRef.current }, spawnSeqRef.current++, measured.field));
    setRenderIds(ballsRef.current.map(ball => ({ id: ball.id })));
    paddleXRef.current = measured.field.width / 2;
    if (paddleRef.current) {
      paddleRef.current.style.transform = `translate3d(${paddleXRef.current - measured.paddleWidth / 2}px, 0, 0)`;
    }

    const onVisibility = (): void => {
      pausedRef.current = document.hidden;
      if (!document.hidden) lastFrameRef.current = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibility);

    let cancelled = false;
    const tick = (now: number): void => {
      if (cancelled || finishedRef.current) return;
      const dt = Math.min(Math.max(0, now - lastFrameRef.current), 100);
      lastFrameRef.current = now;
      if (pausedRef.current) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      elapsedRef.current += dt;
      const activeConfig = configRef.current;
      const activeLevel = activeConfig.levels[levelIndexRef.current] ?? activeConfig.levels[0];
      const moved = moveCatchBalls(ballsRef.current, dt, activeConfig, activeConfig.field);
      let nextTally = tallyRef.current;
      let respawned = false;
      const survivors: CatchBall[] = [];
      for (const ball of moved) {
        const reached = ball.y + ball.radius >= activeConfig.field.height - activeConfig.paddleHeight - 6;
        if (!reached) {
          survivors.push(ball);
          continue;
        }
        let caught = activeConfig.autocatch;
        if (!activeConfig.autocatch && !activeConfig.automiss) {
          caught = judgeCatchBall(ball, paddleXRef.current, activeConfig, activeConfig.field);
        }
        if (activeConfig.autocatch) paddleXRef.current = ball.x;
        nextTally = registerCatch(nextTally, caught);
        const boost = caught
          ? boostAfterCatch(nextTally.catches, { speed: speedRef.current, radius: radiusRef.current }, activeConfig)
          : { speed: speedRef.current, radius: radiusRef.current };
        if (boost.speed !== speedRef.current || boost.radius !== radiusRef.current) {
          speedRef.current = boost.speed;
          radiusRef.current = boost.radius;
          setMessage('接得漂亮！球快了一点、也小了一点。');
        } else if (!caught) {
          setMessage(`漏掉一个啦，还剩 ${Math.max(0, activeConfig.maxMisses - nextTally.misses)} 次机会。`);
        }
        survivors.push(createCatchBall(
          { speed: speedRef.current, radius: radiusRef.current },
          spawnSeqRef.current++, activeConfig.field,
        ));
        respawned = true;
      }
      ballsRef.current = survivors;
      tallyRef.current = nextTally;
      if (respawned) setRenderIds(survivors.map(ball => ({ id: ball.id })));

      for (const ball of survivors) {
        const node = ballNodesRef.current.get(ball.id);
        if (!node) continue;
        node.style.transform = `translate3d(${ball.x}px, ${ball.y}px, 0)`;
        node.setAttribute('data-x', String(Math.round(ball.x)));
        node.setAttribute('data-y', String(Math.round(ball.y)));
      }
      if (paddleRef.current) {
        paddleRef.current.style.transform = `translate3d(${paddleXRef.current - activeConfig.paddleWidth / 2}px, 0, 0)`;
      }
      field.setAttribute('data-catches', String(nextTally.catches));
      field.setAttribute('data-misses', String(nextTally.misses));
      field.setAttribute('data-streak', String(nextTally.streak));
      field.setAttribute('data-elapsed', String(Math.round(elapsedRef.current)));
      field.setAttribute('data-speed', String(Math.round(speedRef.current)));
      field.setAttribute('data-radius', String(Math.round(radiusRef.current)));
      field.setAttribute('data-ball-count', String(survivors.length));
      field.setAttribute('data-paddle-x', String(Math.round(paddleXRef.current)));

      uiAccRef.current += dt;
      if (uiAccRef.current >= 100) {
        uiAccRef.current = 0;
        setTally(nextTally);
        setElapsedMs(elapsedRef.current);
      }
      if (nextTally.misses >= activeConfig.maxMisses ||
          elapsedRef.current >= activeLevel.durationSec * 1000) {
        finishRef.current('end');
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(now => {
      lastFrameRef.current = now;
      rafRef.current = requestAnimationFrame(tick);
    });
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibility);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [phase, startToken, config]);

  const movePaddle = (clientX: number): void => {
    const field = fieldRef.current;
    if (!field) return;
    const rect = field.getBoundingClientRect();
    const half = configRef.current.paddleWidth / 2;
    paddleXRef.current = clamp(clientX - rect.left, half, rect.width - half);
    if (paddleRef.current) {
      paddleRef.current.style.transform = `translate3d(${paddleXRef.current - half}px, 0, 0)`;
    }
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (phase !== 'playing' || finishedRef.current) return;
    event.preventDefault();
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* unavailable */ }
    movePaddle(event.clientX);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (phase !== 'playing' || finishedRef.current) return;
    movePaddle(event.clientX);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (phase !== 'playing') return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    movePaddle((fieldRef.current?.getBoundingClientRect().left ?? 0) + paddleXRef.current +
      (event.key === 'ArrowLeft' ? -24 : 24));
  };

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.intro}>
      <p className={styles.eyebrow}>专注力选题 B5 · 视觉追踪</p>
      <h1>接住小球</h1>
      <p className={styles.lead}>手指轻轻左右移，球拍就跟着走。接住小球，别让它掉下去！</p>
      <div className={styles.demo} aria-hidden="true">
        <span className={styles.demoBall} />
        <span className={styles.demoPaddle} />
      </div>
      <p className={styles.note}>漏掉 3 个就结束；每接 5 个球会更快、更小。也可以用键盘左右方向键移动球拍。</p>
      {celebrating && <p className={styles.celebration}>升级啦！这次更有挑战性 ✨</p>}
      {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>开始接球</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}

    {phase === 'playing' && <section className={styles.boardCard} aria-label="接住小球游戏">
      <div className={styles.boardHead}>
        <div>
          <p className={styles.eyebrow}>接住小球</p>
          <h2>{tally.misses >= config.maxMisses - 1 ? '最后一次机会！' : '盯住小球，移动球拍'}</h2>
        </div>
        <p className={styles.status}>接住 {tally.catches} · 漏掉 {tally.misses}/{config.maxMisses} · 连击 {tally.streak}</p>
      </div>
      <div
        ref={fieldRef}
        className={styles.field}
        data-motion={motionEnabled ? 'on' : 'off'}
        role="group"
        aria-label="接球场地，左右移动球拍"
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onKeyDown={onKeyDown}
      >
        {renderIds.map(item => <span
          key={item.id}
          ref={node => {
            if (node) ballNodesRef.current.set(item.id, node);
            else ballNodesRef.current.delete(item.id);
          }}
          className={styles.ball}
          data-ball-id={item.id}
          aria-hidden="true"
        />)}
        <div
          ref={paddleRef}
          className={styles.paddle}
          style={{ width: config.paddleWidth, height: config.paddleHeight }}
          data-paddle="true"
          aria-hidden="true"
        />
      </div>
      <p className={styles.feedback} role="status" aria-live="polite">{message}</p>
      <div className={styles.actions}>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => { finish('exit'); }}>中途退出</ActionLink>
      </div>
    </section>}

    {phase === 'result' && <section
      className={styles.result}
      aria-label="接住小球完成结果"
      data-accuracy={accuracyCatch(tally)}
      data-score={scoreCatch(tally)}
      data-catches={tally.catches}
      data-misses={tally.misses}
      data-best-streak={tally.bestStreak}
      data-elapsed={elapsedMs}
      data-level={levelIndex + 1}
    >
      <p className={styles.eyebrow}>芽芽为你鼓掌</p>
      <h1>接得真棒！</h1>
      <p className={styles.lead}>{encouragement(tally)}</p>
      <dl className={styles.stats}>
        <div><dt>接球率</dt><dd>{(accuracyCatch(tally) * 100).toFixed(0)}%</dd></div>
        <div><dt>接住</dt><dd>{tally.catches} 个</dd></div>
        <div><dt>漏掉</dt><dd>{tally.misses} 个</dd></div>
        <div><dt>最长连击</dt><dd>{tally.bestStreak}</dd></div>
        <div><dt>综合成绩</dt><dd>{scoreCatch(tally).toFixed(2)}</dd></div>
        <div><dt>用时</dt><dd>{(elapsedMs / 1000).toFixed(1)} 秒</dd></div>
      </dl>
      <p className={styles.note}>成绩口径：{describeCatch(tally)}。浏览器计时，仅作趋势参考。</p>
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>再玩一次</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
