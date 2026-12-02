'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ActionLink, ChildButton, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import { SortDragBoard, type SortBinSpec, type SortItemSpec } from './sort-drag';
import {
  D3_BINS, D3_DIMENSION_LABEL, adaptD3Level, buildD3Items,
  describeD3, d3Accuracy, d3SwitchCost, initD3Telemetry, judgeD3, makeD3Event,
  parseD3Config, pushD3Telemetry, readD3Record, recordD3Sample, saveD3Telemetry,
  type D3Color, type D3Config, type D3Item, type D3Shape, type D3Size, type D3Sample,
} from './d3-logic';
import styles from './d3.module.css';

type Phase = 'intro' | 'playing' | 'result';

const COLOR_HEX: Record<D3Color, string> = { red: '#e0453f', blue: '#2f6fed', yellow: '#e8b416' };

function ShapeFigure({ color, shape, size }: { color: D3Color; shape: D3Shape; size: D3Size }): React.JSX.Element {
  const px = size === 'big' ? 56 : 34;
  const fill = COLOR_HEX[color];
  let figure: ReactNode;
  if (shape === 'circle') figure = <circle cx={px / 2} cy={px / 2} r={px / 2 - 2} fill={fill} />;
  else if (shape === 'square') figure = <rect x="3" y="3" width={px - 6} height={px - 6} rx="6" fill={fill} />;
  else if (shape === 'triangle') figure = <polygon points={`${px / 2},3 ${px - 3},${px - 5} 3,${px - 5}`} fill={fill} />;
  else figure = <path d={`M${px / 2} 2 L${px * 0.62} ${px * 0.38} L${px - 2} ${px * 0.4} L${px * 0.72} ${px * 0.62} L${px * 0.82} ${px - 2} L${px / 2} ${px * 0.78} L${px * 0.18} ${px - 2} L${px * 0.28} ${px * 0.62} L2 ${px * 0.4} L${px * 0.38} ${px * 0.38} Z`} fill={fill} />;
  return <svg width={px} height={px} viewBox={`0 0 ${px} ${px}`} aria-hidden="true" focusable="false">{figure}</svg>;
}

const itemLabel = (item: D3Item, dimension: D3Item['dimension']): string => {
  const color = item.color === 'red' ? '红色' : item.color === 'blue' ? '蓝色' : '黄色';
  const shape = item.shape === 'circle' ? '圆形' : item.shape === 'star' ? '星星' : item.shape === 'square' ? '方形' : '三角形';
  const size = item.size === 'big' ? '大' : '小';
  return dimension === 'color' ? `${color}的图形` : dimension === 'shape' ? `${shape}` : `${size}${shape}`;
};

export function TaskSwitchGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<D3Config>(parseD3Config(''));
  const [levelIndex, setLevelIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [index, setIndex] = useState(0);
  const [items, setItems] = useState<D3Item[]>([]);
  const [samples, setSamples] = useState<D3Sample[]>([]);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [message, setMessage] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [celebrating, setCelebrating] = useState(false);

  const configRef = useRef(config);
  const levelIndexRef = useRef(0);
  const queueRef = useRef<D3Item[]>([]);
  const indexRef = useRef(0);
  const samplesRef = useRef<D3Sample[]>([]);
  const startRef = useRef<number | null>(null);
  const itemStartRef = useRef(0);
  const tickRef = useRef<number | null>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const autoTimerRef = useRef<number | null>(null);
  const finishedRef = useRef(false);
  const dropRef = useRef<(itemId: string, binId: string) => boolean>(() => false);
  const finishRef = useRef<(type: 'end' | 'exit') => void>(() => {});

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initD3Telemetry();
      const parsed = parseD3Config(window.location.search);
      configRef.current = parsed;
      const recent = readD3Record().recentAccuracy;
      const adjusted = adaptD3Level(recent, parsed.startLevel);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      levelIndexRef.current = adjusted;
      if (adjusted !== parsed.startLevel) {
        const type = adjusted > parsed.startLevel ? 'level_up' : 'level_down';
        pushD3Telemetry(makeD3Event({
          type, config: parsed, levelIndex: adjusted, samples: [], elapsedMs: 0,
          accuracy: recent[recent.length - 1] ?? 1,
        }));
        if (adjusted > parsed.startLevel) setCelebrating(true);
        setMessage(adjusted > parsed.startLevel ? '上一局分得又准又快，这次规则会换得更勤。' : '这次切换慢一点，先把一条规则站稳。');
      } else {
        setMessage('看清这一轮按什么分，再把它拖进正确的框。');
      }
    });
    void runtime.getRepository().readSettings()
      .then(settings => { if (active) setMotionEnabled(settings.motionEnabled); })
      .catch(() => {});
    return () => { active = false; };
  }, [runtime]);

  const clearTimers = useCallback((): void => {
    if (tickRef.current !== null) { window.clearInterval(tickRef.current); tickRef.current = null; }
    if (advanceTimerRef.current !== null) { window.clearTimeout(advanceTimerRef.current); advanceTimerRef.current = null; }
    if (autoTimerRef.current !== null) { window.clearTimeout(autoTimerRef.current); autoTimerRef.current = null; }
  }, []);

  useEffect(() => () => { clearTimers(); }, [clearTimers]);

  const spec = config.levels[levelIndex] ?? config.levels[0];
  const current = items[index] ?? null;
  const bins: SortBinSpec[] = current
    ? D3_BINS[current.dimension].map(bin => ({ id: bin.id, label: bin.label }))
    : [];
  const itemSpecs: SortItemSpec[] = current
    ? [{
      id: String(current.id),
      label: itemLabel(current, current.dimension),
      content: <ShapeFigure color={current.color} shape={current.shape} size={current.size} />,
    }]
    : [];

  const finish = useCallback((type: 'end' | 'exit'): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearTimers();
    const elapsed = Math.round(startRef.current === null ? 0 : Date.now() - startRef.current);
    const event = makeD3Event({
      type, config: configRef.current, levelIndex: levelIndexRef.current,
      samples: samplesRef.current, elapsedMs: elapsed,
    });
    pushD3Telemetry(event);
    saveD3Telemetry(event);
    setSamples(samplesRef.current);
    setElapsedMs(elapsed);
    if (type === 'end') setPhase('result');
  }, [clearTimers]);
  useEffect(() => { finishRef.current = finish; }, [finish]);

  const scheduleAuto = useCallback((item: D3Item): void => {
    if (!configRef.current.autosolve) return;
    if (autoTimerRef.current !== null) window.clearTimeout(autoTimerRef.current);
    autoTimerRef.current = window.setTimeout(() => dropRef.current(String(item.id), item.binId), 280);
  }, []);

  const drop = useCallback((itemId: string, binId: string): boolean => {
    if (finishedRef.current) return false;
    const item = queueRef.current[indexRef.current];
    if (!item || String(item.id) !== itemId) return false;
    const rtMs = Math.max(0, performance.now() - itemStartRef.current);
    const correct = judgeD3(item, binId);
    const nextSamples = recordD3Sample(samplesRef.current, {
      index: item.id, correct, rtMs, isSwitch: item.isSwitch,
    });
    samplesRef.current = nextSamples;
    setSamples(nextSamples);
    setSelected(null);
    if (!correct) {
      itemStartRef.current = performance.now();
      return false;
    }
    indexRef.current += 1;
    setIndex(indexRef.current);
    const next = queueRef.current[indexRef.current] ?? null;
    if (!next) {
      finishRef.current('end');
      return true;
    }
    window.setTimeout(() => {
      if (finishedRef.current || !next) return;
      itemStartRef.current = performance.now();
      scheduleAuto(next);
    }, 160);
    return true;
  }, [scheduleAuto]);
  useEffect(() => { dropRef.current = drop; }, [drop]);

  const start = (): void => {
    finishedRef.current = false;
    const activeSpec = configRef.current.levels[levelIndexRef.current] ?? configRef.current.levels[0];
    queueRef.current = buildD3Items(activeSpec);
    indexRef.current = 0;
    samplesRef.current = [];
    setItems(queueRef.current);
    setIndex(0);
    setSamples([]);
    setElapsedMs(0);
    setSelected(null);
    startRef.current = Date.now();
    itemStartRef.current = performance.now();
    setPhase('playing');
    pushD3Telemetry(makeD3Event({
      type: 'start', config: configRef.current, levelIndex: levelIndexRef.current,
      samples: [], elapsedMs: 0, accuracy: 1,
    }));
    if (tickRef.current !== null) window.clearInterval(tickRef.current);
    tickRef.current = window.setInterval(() => {
      if (startRef.current === null) return;
      const elapsed = Date.now() - startRef.current;
      setElapsedMs(elapsed);
      if (elapsed >= configRef.current.timeLimitSec * 1000) finishRef.current('end');
    }, 200);
    scheduleAuto(queueRef.current[0]);
  };

  const accuracy = d3Accuracy(samples);
  const cost = d3SwitchCost(samples);
  const timerPercent = Math.min(100, (elapsedMs / (config.timeLimitSec * 1000)) * 100);

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.intro}>
      <p className={styles.eyebrow}>专注力选题 D3 · 认知灵活性</p>
      <h1>颜色 / 形状裁判</h1>
      <p className={styles.lead}>每一轮先看横幅上的规则：这一轮按颜色分，还是按形状分？规则会换，换了就要马上跟上。</p>
      <div className={styles.demo} aria-hidden="true">
        <span className={styles.demoRule}>按形状分</span>
        <span className={styles.demoBins}><i>圆形</i><i>星星</i></span>
      </div>
      <p className={styles.note}>规则每隔几次就换一次，越往后换得越勤。结果会记录「切换代价」：刚换规则时比同一规则内慢多少。</p>
      {celebrating && <p className={styles.celebration}>升级啦！这次规则换得更勤 ✨</p>}
      {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>开始当裁判</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}

    {phase === 'playing' && <section className={styles.boardCard} aria-label="颜色形状裁判游戏">
      <div className={styles.boardHead}>
        <div>
          <p className={styles.eyebrow}>颜色 / 形状裁判 · 第 {levelIndex + 1} 档</p>
          <h2>{current ? D3_DIMENSION_LABEL[current.dimension] : '这一轮结束'}</h2>
        </div>
        <ul className={styles.hud}>
          <li>正确率 {Math.round(accuracy * 100)}%</li>
          <li>已完成 {index}/{spec.items}</li>
          <li>{Math.max(0, config.timeLimitSec - Math.floor(elapsedMs / 1000))} 秒</li>
        </ul>
      </div>
      <div className={styles.timerTrack} role="progressbar" aria-label="本局剩余时间" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(100 - timerPercent)}>
        <div className={styles.timerFill} style={{ width: `${100 - timerPercent}%` }} />
      </div>
      {current && <p className={styles.ruleBanner} data-dimension={current.dimension} data-switch={current.isSwitch ? 'true' : undefined}>
        这一轮：{D3_DIMENSION_LABEL[current.dimension]}{current.isSwitch ? '（规则换了！）' : ''}
      </p>}
      <SortDragBoard
        bins={bins}
        items={itemSpecs}
        selectedId={selected}
        onSelect={setSelected}
        onDrop={drop}
        motionEnabled={motionEnabled}
        boardLabel="分类框"
        instruction={current ? '把它拖进正确的框，也可以先点图形、再点框。' : '这一轮结束啦。'}
      />
      <div className={styles.actions}>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => { finish('exit'); }}>中途退出</ActionLink>
      </div>
    </section>}

    {phase === 'result' && <section
      className={styles.result}
      aria-label="颜色形状裁判完成结果"
      data-accuracy={accuracy}
      data-trials={samples.length}
      data-switches={samples.filter(sample => sample.isSwitch).length}
      data-cost={cost === null ? '' : cost}
      data-elapsed={elapsedMs}
      data-level={levelIndex + 1}
    >
      <p className={styles.eyebrow}>芽芽为你鼓掌</p>
      <h1>{accuracy >= 0.8 ? '规则换得真快！' : '一局练完啦！'}</h1>
      <p className={styles.lead}>{accuracy >= 0.8 ? '规则换了也没把你带偏，眼睛和手配合得很好。' : '规则一换先停半拍，看清横幅再动手就不容易错。'}</p>
      <dl className={styles.stats}>
        <div><dt>正确率</dt><dd>{Math.round(accuracy * 100)}%</dd></div>
        <div><dt>完成</dt><dd>{Math.min(index, spec.items)}/{spec.items}</dd></div>
        <div><dt>切换试次</dt><dd>{samples.filter(sample => sample.isSwitch).length} 次</dd></div>
        <div><dt>切换代价</dt><dd>{cost === null ? '样本不足' : `${cost} ms`}</dd></div>
        <div><dt>用时</dt><dd>{(elapsedMs / 1000).toFixed(1)} 秒</dd></div>
      </dl>
      <p className={styles.note}>成绩口径：{describeD3(cost)}浏览器计时，仅作趋势参考。</p>
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>再玩一次</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
