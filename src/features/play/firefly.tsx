'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ActionLink, ChildButton, ExerciseProgress, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import {
  FIREFLY_CONFIG, adaptFireflyLevel, createFireflies, emptyDetachState,
  emptyFireflyTally, initFireflyTelemetry, judgeFirefly, keepRateFirefly,
  makeFireflyEvent, moveFireflies, parseFireflyConfig, pushFireflyTelemetry,
  readFireflyRecord, saveFireflyTelemetry, scoreFirefly,
  type Firefly, type FireflyConfig, type FireflyDetachState, type FireflyLevel,
  type FireflyTally, type FireflyTelemetryEvent,
} from './firefly-logic';
import styles from './firefly.module.css';

type Phase = 'intro' | 'playing' | 'result';

interface UiSnapshot {
  elapsedMs: number;
  keepRate: number;
  detachCount: number;
  holding: boolean;
  detached: boolean;
  detachMs: number;
}

const initialUi = (): UiSnapshot => ({
  elapsedMs: 0, keepRate: 1, detachCount: 0,
  holding: false, detached: false, detachMs: 0,
});

const encouragement = (rate: number, detachCount: number): string => {
  if (rate >= 0.9 && detachCount <= 1) return '盯得又紧又准，像专业小侦探！';
  if (rate >= 0.8) return '跟得很稳，继续加油！';
  if (rate >= 0.5) return '已经跟住一半啦，再练习几次会更好！';
  return '别着急，先用手指轻轻按住那只发光的萤火虫。';
};

export function FireflyGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<FireflyConfig>(FIREFLY_CONFIG);
  const [levelIndex, setLevelIndex] = useState(config.startLevel);
  const [phase, setPhase] = useState<Phase>('intro');
  const [renderIds, setRenderIds] = useState<Array<{ id: string; isTarget: boolean }>>([]);
  const [ui, setUi] = useState<UiSnapshot>(initialUi);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [resultTally, setResultTally] = useState<FireflyTally>(emptyFireflyTally());
  const [message, setMessage] = useState('');
  const [celebrating, setCelebrating] = useState(false);
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [startToken, setStartToken] = useState(0);

  const fieldRef = useRef<HTMLDivElement | null>(null);
  const nodesRef = useRef<Map<string, HTMLSpanElement>>(new Map());
  const firefliesRef = useRef<Firefly[]>([]);
  const tallyRef = useRef<FireflyTally>(emptyFireflyTally());
  const detachRef = useRef<FireflyDetachState>(emptyDetachState());
  const pointerRef = useRef<{ pointerId: number | null; targetId: string | null; x: number; y: number }>({
    pointerId: null, targetId: null, x: 0, y: 0,
  });
  const levelRef = useRef<FireflyLevel>(FIREFLY_CONFIG.levels[0]);
  const levelIndexRef = useRef(0);
  const configRef = useRef<FireflyConfig>(FIREFLY_CONFIG);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef(0);
  const elapsedRef = useRef(0);
  const uiAccRef = useRef(0);
  const pausedRef = useRef(false);
  const finishedRef = useRef(false);
  const wasDetachedRef = useRef(false);
  const finishRef = useRef<(type: 'end' | 'exit') => void>(() => {});

  const level = config.levels[levelIndex] ?? config.levels[0];

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initFireflyTelemetry();
      const parsed = parseFireflyConfig(window.location.search);
      const recent = readFireflyRecord().recentAccuracy;
      const adjusted = adaptFireflyLevel(recent, parsed.startLevel, parsed.levels.length);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      levelIndexRef.current = adjusted;
      if (adjusted !== parsed.startLevel) {
        const type: FireflyTelemetryEvent['type'] = adjusted > parsed.startLevel ? 'level_up' : 'level_down';
        pushFireflyTelemetry(makeFireflyEvent(type, emptyFireflyTally(), 0, adjusted + 1, recent[recent.length - 1] ?? 1));
        if (adjusted > parsed.startLevel) setCelebrating(true);
        setMessage(adjusted > parsed.startLevel
          ? '上一局盯得准！这次萤火虫飞得更快、干扰更多。'
          : '这次慢一点，先认准那只带光环的萤火虫。');
      } else {
        setMessage('光环消失后，用手指按住目标萤火虫并跟着它移动；松开或跟丢超过 2 秒就算脱离。');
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
    const event = makeFireflyEvent(
      type, tallyRef.current, elapsed, levelIndexRef.current + 1,
      keepRateFirefly(tallyRef.current), levelRef.current.durationSec,
    );
    pushFireflyTelemetry(event);
    saveFireflyTelemetry(event);
    setResultTally(tallyRef.current);
    setUi(prev => ({ ...prev, elapsedMs: elapsed }));
    setElapsedMs(elapsed);
    if (type === 'end') setPhase('result');
  }, []);
  useEffect(() => { finishRef.current = finish; }, [finish]);

  const start = useCallback((): void => {
    finishedRef.current = false;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    tallyRef.current = emptyFireflyTally();
    detachRef.current = emptyDetachState();
    pointerRef.current = { pointerId: null, targetId: null, x: 0, y: 0 };
    elapsedRef.current = 0;
    uiAccRef.current = 0;
    setUi(initialUi());
    setElapsedMs(0);
    setRenderIds([]);
    setPhase('playing');
    setStartToken(token => token + 1);
    pushFireflyTelemetry(makeFireflyEvent(
      'start', emptyFireflyTally(), 0, levelIndexRef.current + 1, 1,
      configRef.current.levels[levelIndexRef.current]?.durationSec ?? 0,
    ));
  }, []);

  // Initialise the field from its measured rect and start the animation loop.
  useLayoutEffect(() => {
    if (phase !== 'playing' || startToken === 0) return;
    const field = fieldRef.current;
    if (!field) return;
    const rect = field.getBoundingClientRect();
    const measured: FireflyConfig = {
      ...config,
      field: { width: Math.max(1, rect.width), height: Math.max(1, rect.height) },
    };
    configRef.current = measured;
    const chosen = measured.levels[levelIndexRef.current] ?? measured.levels[0];
    levelRef.current = chosen;
    firefliesRef.current = createFireflies(chosen, Math.random, measured.field, measured.radius);
    setRenderIds(firefliesRef.current.map(fly => ({ id: fly.id, isTarget: fly.isTarget })));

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
      const activeLevel = levelRef.current;
      const speed = activeLevel.speed + activeLevel.ramp * Math.max(0, elapsedRef.current - activeLevel.markMs) / 1000;
      const movingLevel: FireflyLevel = { ...activeLevel, speed };
      firefliesRef.current = moveFireflies(
        firefliesRef.current, dt, movingLevel,
        configRef.current.field, configRef.current.radius,
      );
      for (const fly of firefliesRef.current) {
        const node = nodesRef.current.get(fly.id);
        if (!node) continue;
        node.style.transform = `translate3d(${fly.x}px, ${fly.y}px, 0)`;
        node.setAttribute('data-x', String(Math.round(fly.x)));
        node.setAttribute('data-y', String(Math.round(fly.y)));
      }
      const target = firefliesRef.current[0];
      if (target) {
        const inMark = elapsedRef.current < activeLevel.markMs;
        const pointer = pointerRef.current;
        const reachable = pointer.targetId === target.id &&
          Math.hypot(pointer.x - target.x, pointer.y - target.y) <= configRef.current.radius + configRef.current.grabMargin;
        const holding = !inMark && (configRef.current.autohold || reachable);
        if (!inMark) {
          const judged = judgeFirefly(
            tallyRef.current, detachRef.current, holding, dt, activeLevel.detachGraceMs,
          );
          tallyRef.current = judged.tally;
          detachRef.current = judged.detach;
          if (judged.detachedNow) {
            wasDetachedRef.current = true;
            setMessage('跟丢啦！重新按住那只发光的萤火虫');
          } else if (holding && wasDetachedRef.current) {
            wasDetachedRef.current = false;
            setMessage('跟住啦！保持住 ✓');
          }
        }
        field.setAttribute('data-target-x', String(Math.round(target.x)));
        field.setAttribute('data-target-y', String(Math.round(target.y)));
        field.setAttribute('data-phase', inMark ? 'mark' : 'tracking');
        field.setAttribute('data-holding', holding ? 'true' : 'false');
        field.setAttribute('data-detached', detachRef.current.active ? 'true' : 'false');
        field.setAttribute('data-detach-ms', String(Math.round(detachRef.current.elapsedMs)));
        field.setAttribute('data-detach-count', String(tallyRef.current.detachCount));
        field.setAttribute('data-accuracy', String(keepRateFirefly(tallyRef.current)));
        field.setAttribute('data-elapsed', String(Math.round(elapsedRef.current)));
      }
      uiAccRef.current += dt;
      if (uiAccRef.current >= 100) {
        uiAccRef.current = 0;
        setUi({
          elapsedMs: elapsedRef.current,
          keepRate: keepRateFirefly(tallyRef.current),
          detachCount: tallyRef.current.detachCount,
          holding: field.getAttribute('data-holding') === 'true',
          detached: detachRef.current.active,
          detachMs: detachRef.current.elapsedMs,
        });
      }
      if (elapsedRef.current >= activeLevel.durationSec * 1000) {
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

  const toField = (clientX: number, clientY: number): { x: number; y: number } => {
    const rect = fieldRef.current?.getBoundingClientRect();
    return rect
      ? { x: clientX - rect.left, y: clientY - rect.top }
      : { x: 0, y: 0 };
  };

  const onFieldDown = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (phase !== 'playing' || finishedRef.current) return;
    event.preventDefault();
    const field = fieldRef.current;
    if (!field) return;
    try { field.setPointerCapture(event.pointerId); } catch { /* capture unavailable */ }
    const point = toField(event.clientX, event.clientY);
    // Grab the nearest firefly within the touch tolerance. This keeps a moving
    // target easy to hold for children and gives E2E a stable press target.
    const grab = configRef.current.radius + configRef.current.grabMargin;
    let nearestId: string | null = null;
    let nearestDistance = Infinity;
    for (const fly of firefliesRef.current) {
      const distance = Math.hypot(point.x - fly.x, point.y - fly.y);
      if (distance <= grab && distance < nearestDistance) {
        nearestDistance = distance;
        nearestId = fly.id;
      }
    }
    pointerRef.current = { pointerId: event.pointerId, targetId: nearestId, x: point.x, y: point.y };
  };

  const onFieldMove = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (event.pointerId !== pointerRef.current.pointerId) return;
    const point = toField(event.clientX, event.clientY);
    pointerRef.current = { ...pointerRef.current, x: point.x, y: point.y };
  };

  const onFieldUp = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (event.pointerId !== pointerRef.current.pointerId) return;
    pointerRef.current = { pointerId: null, targetId: null, x: 0, y: 0 };
    const field = fieldRef.current;
    if (field) {
      try { field.releasePointerCapture(event.pointerId); } catch { /* capture unavailable */ }
    }
  };

  const progress = Math.min(level.durationSec, Math.round(ui.elapsedMs / 1000));

  return <main><ResponsiveContainer className={styles.shell} data-phase={phase}>
      {phase === 'intro' && <section className={styles.intro}>
        <p className={styles.eyebrow}>专注力小游戏 · B3</p>
        <h1>萤火虫追踪</h1>
        <p className={styles.lead}>{message}</p>
        <div className={styles.introScene} aria-hidden="true">
          <span className={styles.introDot} data-halo="true" />
          <span className={styles.introDot} />
          <span className={styles.introDot} />
        </div>
        <p className={styles.note}>目标萤火虫会带一圈光环 2 秒，之后所有萤火虫长得一样。按住它、跟着它，别跟丢！</p>
        {celebrating && <p className={styles.celebration}>升级啦！这次更有挑战性 ✨</p>}
        <div className={styles.actions}>
          <ChildButton variant="primary" size="large" onClick={start}>开始追踪</ChildButton>
          <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
        </div>
      </section>}

      {phase === 'playing' && <section className={styles.board} data-motion={motionEnabled ? 'on' : 'off'}>
        <div className={styles.boardHead}>
          <div>
            <p className={styles.eyebrow}>萤火虫追踪</p>
            <h2>{ui.elapsedMs < level.markMs ? '记住带光环的那只' : '按住目标，别跟丢'}</h2>
          </div>
          <p className={styles.status}>保持率 {(ui.keepRate * 100).toFixed(0)}% · 脱离 {ui.detachCount} 次</p>
        </div>
        <ExerciseProgress current={progress} total={level.durationSec} label="追踪进度" />
        <div
          ref={fieldRef}
          className={styles.field}
          data-motion={motionEnabled ? 'on' : 'off'}
          data-detached={ui.detached ? 'true' : 'false'}
          onPointerDown={onFieldDown}
          onPointerMove={onFieldMove}
          onPointerUp={onFieldUp}
          onPointerCancel={onFieldUp}
          role="group"
          aria-label="萤火虫追踪场"
        >
          {renderIds.map(item => <span
            key={item.id}
            ref={node => {
              if (node) nodesRef.current.set(item.id, node);
              else nodesRef.current.delete(item.id);
            }}
            className={styles.firefly}
            data-firefly-id={item.id}
            data-is-target={item.isTarget ? 'true' : 'false'}
            aria-hidden="true"
          />)}
        </div>
        <p className={styles.feedback} data-state={ui.detached ? 'lost' : ui.holding ? 'held' : 'idle'}>{message}</p>
        <div className={styles.exitRow}>
          <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => { finish('exit'); }}>中途退出</ActionLink>
        </div>
      </section>}

      {phase === 'result' && <section
        className={styles.result}
        aria-label="萤火虫追踪完成结果"
        data-accuracy={keepRateFirefly(resultTally)}
        data-keep-rate={keepRateFirefly(resultTally)}
        data-misses={resultTally.detachCount}
        data-detach-count={resultTally.detachCount}
        data-keep-ms={Math.round(resultTally.keepMs)}
        data-fail-ms={Math.round(resultTally.failMs)}
        data-elapsed={elapsedMs}
        data-level={levelIndex + 1}
      >
        <p className={styles.eyebrow}>芽芽为你鼓掌</p>
        <h1>追得真稳！</h1>
        <p className={styles.lead}>{encouragement(keepRateFirefly(resultTally), resultTally.detachCount)}</p>
        <dl className={styles.stats}>
          <div><dt>追踪保持率（主指标）</dt><dd>{(keepRateFirefly(resultTally) * 100).toFixed(0)}%</dd></div>
          <div><dt>脱离次数</dt><dd>{resultTally.detachCount} 次</dd></div>
          <div><dt>有效追踪</dt><dd>{(resultTally.keepMs / 1000).toFixed(1)} 秒</dd></div>
          <div><dt>用时</dt><dd>{(elapsedMs / 1000).toFixed(1)} 秒</dd></div>
          <div><dt>档位</dt><dd>{levelIndex + 1}</dd></div>
        </dl>
        <p className={styles.note}>成绩口径：{scoreFirefly(resultTally)}。浏览器计时，仅作趋势参考。</p>
        <div className={styles.actions}>
          <ChildButton variant="primary" size="large" onClick={start}>再玩一次</ChildButton>
          <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
        </div>
      </section>}
    </ResponsiveContainer>
  </main>;
}
