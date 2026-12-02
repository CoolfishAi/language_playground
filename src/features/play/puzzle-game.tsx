'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DndContext, PointerSensor, pointerWithin, useDraggable, useDroppable,
  useSensor, useSensors, type DragEndEvent,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { ActionLink, ChildButton, ResponsiveContainer } from '@/components/ui';
import { useAppRuntime } from '@/features/child-app/runtime';
import { PuzzleSceneArt } from './puzzle-art';
import {
  PUZZLE_CONFIG, PUZZLE_SCENES, PUZZLE_SCENE_LABELS, adaptPuzzleLevel,
  createPuzzlePieces, distanceWithinSnap, initPuzzleTelemetry, isPuzzlePlacementCorrect,
  makePuzzleEvent, parsePuzzleConfig, puzzleAccuracy, puzzleScore, pushPuzzleTelemetry,
  readPuzzleRecord, rotatePuzzlePiece, savePuzzleTelemetry,
  type PuzzleConfig, type PuzzleLevel, type PuzzlePiece, type PuzzleSceneId,
} from './puzzle-logic';
import styles from './puzzle.module.css';

type Phase = 'intro' | 'playing' | 'result';

interface ResultState {
  placed: number;
  rotations: number;
  misses: number;
  elapsedMs: number;
  completed: boolean;
}

const sceneForRound = (levelIndex: number, round: number): PuzzleSceneId =>
  PUZZLE_SCENES[(levelIndex + round) % PUZZLE_SCENES.length];

const formatClock = (ms: number): string => {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

function tileViewBox(index: number, level: PuzzleLevel): string {
  const width = 600 / level.cols;
  const height = 600 / level.rows;
  return `${(index % level.cols) * width} ${Math.floor(index / level.cols) * height} ${width} ${height}`;
}

function PuzzlePieceButton({
  piece, level, scene, selected, disabled, onSelect, onRotate,
}: {
  piece: PuzzlePiece; level: PuzzleLevel; scene: PuzzleSceneId; selected: boolean;
  disabled: boolean; onSelect: () => void; onRotate: () => void;
}): React.JSX.Element {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: piece.id,
    disabled,
  });
  const style = {
    transform: CSS.Translate.toString(transform),
    aspectRatio: `${level.cols} / ${level.rows}`,
    opacity: isDragging ? 0.55 : 1,
    zIndex: isDragging ? 3 : undefined,
  };
  return <button
    ref={setNodeRef}
    type="button"
    className={styles.piece}
    data-piece-id={piece.id}
    data-rotation={piece.rotation}
    data-selected={selected || undefined}
    style={style}
    aria-label={`碎片 ${piece.slot + 1}，${piece.rotation === 0 ? '方向正' : `已旋转 ${piece.rotation} 度`}。单击选中，双击或按 R 旋转`}
    {...attributes}
    {...listeners}
    aria-pressed={selected}
    onClick={onSelect}
    onDoubleClick={(event) => { event.preventDefault(); onRotate(); }}
    onKeyDown={(event) => {
      if (event.key === 'r' || event.key === 'R') {
        event.preventDefault();
        onRotate();
      }
    }}
  >
    <span
      className={styles.pieceArt}
      style={{ transform: `rotate(${piece.rotation}deg) scale(${piece.rotation % 180 === 0 ? 1 : 0.7})` }}
    >
      <PuzzleSceneArt scene={scene} viewBox={tileViewBox(piece.slot, level)} />
    </span>
    {piece.rotation !== 0 && <span className={styles.rotateBadge} aria-hidden="true">↻</span>}
  </button>;
}

function PuzzleSlot({
  index, level, scene, filled, selectedPiece, onPlace,
}: {
  index: number; level: PuzzleLevel; scene: PuzzleSceneId; filled: boolean;
  selectedPiece: boolean; onPlace: () => void;
}): React.JSX.Element {
  const { setNodeRef, isOver } = useDroppable({ id: `slot-${index}` });
  return <button
    ref={setNodeRef}
    type="button"
    className={styles.slot}
    data-slot-index={index}
    data-filled={filled || undefined}
    data-over={isOver || undefined}
    data-selected-target={selectedPiece || undefined}
    aria-label={filled ? `第 ${index + 1} 个格子，已拼好` : `第 ${index + 1} 个格子，空`}
    onClick={onPlace}
  >
    {filled
      ? <span className={styles.slotArt}><PuzzleSceneArt scene={scene} viewBox={tileViewBox(index, level)} /></span>
      : <span className={styles.slotIndex} aria-hidden="true">{index + 1}</span>}
  </button>;
}

export function PuzzleGame(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [config, setConfig] = useState<PuzzleConfig>(PUZZLE_CONFIG);
  const [levelIndex, setLevelIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [scene, setScene] = useState<PuzzleSceneId>('garden');
  const [pieces, setPieces] = useState<PuzzlePiece[]>([]);
  const [placed, setPlaced] = useState<Record<number, PuzzlePiece>>({});
  const [selectedId, setSelectedId] = useState('');
  const [previewing, setPreviewing] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [rotations, setRotations] = useState(0);
  const [misses, setMisses] = useState(0);
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState('');
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [celebrating, setCelebrating] = useState(false);
  const [result, setResult] = useState<ResultState | null>(null);

  const configRef = useRef<PuzzleConfig>(PUZZLE_CONFIG);
  const levelIndexRef = useRef(0);
  const sceneRef = useRef<PuzzleSceneId>('garden');
  const piecesRef = useRef<PuzzlePiece[]>([]);
  const placedRef = useRef<Record<number, PuzzlePiece>>({});
  const rotationsRef = useRef(0);
  const missesRef = useRef(0);
  const startedAtRef = useRef<number | null>(null);
  const tickRef = useRef<number | null>(null);
  const previewTimerRef = useRef<number | null>(null);
  const autoTimersRef = useRef<number[]>([]);
  const finishedRef = useRef(false);
  const finishRef = useRef<(type: 'end' | 'exit') => void>(() => {});
  const attemptRef = useRef<(pieceId: string, slot: number) => boolean>(() => false);
  const roundRef = useRef(0);

  const level = config.levels[levelIndex] ?? config.levels[0];
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      initPuzzleTelemetry();
      const parsed = parsePuzzleConfig(window.location.search);
      configRef.current = parsed;
      const recent = readPuzzleRecord().recentAccuracy;
      const adjusted = adaptPuzzleLevel(recent, parsed.startLevel, parsed.levels.length);
      if (!active) return;
      setConfig(parsed);
      setLevelIndex(adjusted);
      levelIndexRef.current = adjusted;
      const nextScene = parsed.scene === 'auto' ? sceneForRound(adjusted, 0) : parsed.scene;
      setScene(nextScene);
      sceneRef.current = nextScene;
      if (adjusted !== parsed.startLevel) {
        const type = adjusted > parsed.startLevel ? 'level_up' : 'level_down';
        pushPuzzleTelemetry(makePuzzleEvent({
          type, config: parsed, levelIndex: adjusted, placed: 0, rotations: 0, misses: 0,
          accuracy: recent[recent.length - 1] ?? 1,
        }));
        if (adjusted > parsed.startLevel) setCelebrating(true);
        setMessage(adjusted > parsed.startLevel
          ? '上一局拼得准！这次碎片更多，还有需要旋转的碎片。'
          : '这次碎片少一点，先熟悉怎么旋转和摆放。');
      } else {
        setMessage('把碎片拖到同一个位置，拼好整幅画。');
      }
    });
    void runtime.getRepository().readSettings()
      .then(settings => { if (active) setMotionEnabled(settings.motionEnabled); })
      .catch(() => {});
    return () => { active = false; };
  }, [runtime]);

  const clearTimers = useCallback((): void => {
    if (tickRef.current !== null) { window.clearInterval(tickRef.current); tickRef.current = null; }
    if (previewTimerRef.current !== null) { window.clearTimeout(previewTimerRef.current); previewTimerRef.current = null; }
    for (const timer of autoTimersRef.current) window.clearTimeout(timer);
    autoTimersRef.current = [];
  }, []);

  useEffect(() => () => { clearTimers(); }, [clearTimers]);

  const finish = useCallback((type: 'end' | 'exit'): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearTimers();
    const elapsed = startedAtRef.current === null ? 0 : Date.now() - startedAtRef.current;
    const activeLevel = configRef.current.levels[levelIndexRef.current] ?? configRef.current.levels[0];
    const placedCount = Object.keys(placedRef.current).length;
    const event = makePuzzleEvent({
      type,
      config: configRef.current,
      levelIndex: levelIndexRef.current,
      placed: placedCount,
      rotations: rotationsRef.current,
      misses: missesRef.current,
      elapsedMs: elapsed,
    });
    pushPuzzleTelemetry(event);
    savePuzzleTelemetry(event);
    setElapsedMs(elapsed);
    if (type === 'end') {
      const completed = placedCount >= activeLevel.pieces;
      setResult({
        placed: placedCount,
        rotations: rotationsRef.current,
        misses: missesRef.current,
        elapsedMs: elapsed,
        completed,
      });
      setPhase('result');
    }
  }, [clearTimers]);
  useEffect(() => { finishRef.current = finish; }, [finish]);

  const placePiece = useCallback((pieceId: string, slot: number): boolean => {
    if (finishedRef.current) return false;
    const activeLevel = configRef.current.levels[levelIndexRef.current] ?? configRef.current.levels[0];
    const piece = piecesRef.current.find(item => item.id === pieceId);
    if (!piece || placedRef.current[slot]) return false;
    if (piece.slot === slot && piece.rotation !== 0) {
      setFeedback('位置对了，方向还没转正：双击碎片（或按 R）旋转一下。');
      setMessage('');
      return false;
    }
    if (!isPuzzlePlacementCorrect(piece, slot)) {
      missesRef.current += 1;
      setMisses(missesRef.current);
      setFeedback('这块不在这里，再找找它的位置。');
      return false;
    }
    const nextPlaced = { ...placedRef.current, [slot]: piece };
    placedRef.current = nextPlaced;
    setPlaced(nextPlaced);
    const remaining = piecesRef.current.filter(item => item.id !== pieceId);
    piecesRef.current = remaining;
    setPieces(remaining);
    setSelectedId('');
    setFeedback('拼上了一块！');
    if (Object.keys(nextPlaced).length >= activeLevel.pieces) {
      window.setTimeout(() => finishRef.current('end'), 180);
    }
    return true;
  }, []);
  useEffect(() => { attemptRef.current = placePiece; }, [placePiece]);

  const beginRound = useCallback((): void => {
    const activeConfig = configRef.current;
    const activeLevel = activeConfig.levels[levelIndexRef.current] ?? activeConfig.levels[0];
    const nextScene = activeConfig.scene === 'auto'
      ? sceneForRound(levelIndexRef.current, roundRef.current)
      : activeConfig.scene;
    let nextPieces = createPuzzlePieces(activeLevel);
    if (activeConfig.autosolve) nextPieces = nextPieces.map(piece => ({ ...piece, rotation: 0 }));
    if (!activeLevel.rotations) nextPieces = nextPieces.map(piece => ({ ...piece, rotation: 0 }));
    piecesRef.current = nextPieces;
    placedRef.current = {};
    rotationsRef.current = 0;
    missesRef.current = 0;
    finishedRef.current = false;
    startedAtRef.current = null;
    sceneRef.current = nextScene;
    setScene(nextScene);
    setPieces(nextPieces);
    setPlaced({});
    setSelectedId('');
    setRotations(0);
    setMisses(0);
    setElapsedMs(0);
    setFeedback('');
    setResult(null);
    setPreviewing(activeConfig.previewMs > 0);
    setPhase('playing');
    const armSolve = (): void => {
      if (finishedRef.current) return;
      setPreviewing(false);
      startedAtRef.current = Date.now();
      tickRef.current = window.setInterval(() => {
        if (startedAtRef.current === null) return;
        const elapsed = Date.now() - startedAtRef.current;
        setElapsedMs(elapsed);
        if (activeConfig.timeLimitSec > 0 && elapsed >= activeConfig.timeLimitSec * 1000) {
          finishRef.current('end');
        }
      }, 200);
      pushPuzzleTelemetry(makePuzzleEvent({
        type: 'start', config: activeConfig, levelIndex: levelIndexRef.current,
        placed: 0, rotations: 0, misses: 0,
      }));
      if (activeConfig.autosolve) {
        const ordered = [...piecesRef.current].sort((a, b) => a.slot - b.slot);
        if (activeConfig.wrongFirst && ordered[0]) {
          const wrongSlot = ordered[0].slot === 0 ? 1 : 0;
          attemptRef.current(ordered[0].id, wrongSlot);
        }
        ordered.forEach((piece, index) => {
          autoTimersRef.current.push(window.setTimeout(() => {
            attemptRef.current(piece.id, piece.slot);
          }, 60 + index * 60));
        });
      }
    };
    if (activeConfig.previewMs > 0) {
      previewTimerRef.current = window.setTimeout(armSolve, activeConfig.previewMs);
    } else {
      armSolve();
    }
  }, []);

  const start = (): void => {
    roundRef.current += 1;
    beginRound();
  };

  const skipPreview = (): void => {
    if (previewTimerRef.current !== null) { window.clearTimeout(previewTimerRef.current); previewTimerRef.current = null; }
    if (!finishedRef.current && phase === 'playing') {
      setPreviewing(false);
      startedAtRef.current = Date.now();
      tickRef.current = window.setInterval(() => {
        if (startedAtRef.current === null) return;
        const elapsed = Date.now() - startedAtRef.current;
        setElapsedMs(elapsed);
        if (configRef.current.timeLimitSec > 0 && elapsed >= configRef.current.timeLimitSec * 1000) {
          finishRef.current('end');
        }
      }, 200);
      pushPuzzleTelemetry(makePuzzleEvent({
        type: 'start', config: configRef.current, levelIndex: levelIndexRef.current,
        placed: 0, rotations: 0, misses: 0,
      }));
    }
  };

  const rotate = (pieceId: string): void => {
    if (previewing || finishedRef.current) return;
    const next = piecesRef.current.map(piece => piece.id === pieceId
      ? { ...piece, rotation: rotatePuzzlePiece(piece.rotation) } : piece);
    piecesRef.current = next;
    setPieces(next);
    rotationsRef.current += 1;
    setRotations(rotationsRef.current);
    setFeedback('转了一下，看看方向正不正。');
  };

  const rotateSelected = (): void => {
    if (selectedId) rotate(selectedId);
  };

  const onDrop = (event: DragEndEvent): void => {
    const id = String(event.active.id);
    let slot: number | null = null;
    if (event.over?.id != null && String(event.over.id).startsWith('slot-')) {
      slot = Number(String(event.over.id).slice(5));
    }
    if (slot === null) {
      const translated = event.active.rect.current.translated;
      if (translated) {
        const centerX = translated.left + translated.width / 2;
        const centerY = translated.top + translated.height / 2;
        const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-slot-index]'));
        const candidate = nodes.find(node => {
          if (node.dataset.filled) return false;
          return distanceWithinSnap(centerX, centerY, node.getBoundingClientRect());
        });
        if (candidate) slot = Number(candidate.dataset.slotIndex);
      }
    }
    if (slot !== null) {
      placePiece(id, slot);
    } else {
      setFeedback('拖到空白的格子里，松手就会拼上去。');
    }
  };

  const levelInfo = useMemo(() => `${level.cols} × ${level.rows} · ${level.pieces} 块`, [level]);

  const introScene = sceneForRound(levelIndex, 0);
  const selectedPiece = pieces.find(piece => piece.id === selectedId);

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play/games')}>← 返回清单</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>

    {phase === 'intro' && <section className={styles.intro}>
      <p className={styles.eyebrow}>专注力选题 F1 · 视空建构</p>
      <h1>限时拼图·碎片复原</h1>
      <p className={styles.lead}>把打乱的碎片拖回原位，拼出一整幅画。位置对了、方向也正了，碎片才会牢牢贴上去。</p>
      <div className={styles.demo}>
        <div className={styles.demoFrame}>
          <PuzzleSceneArt scene={introScene} />
          <span className={styles.demoGrid} aria-hidden="true"><span /><span /><span /><span /><span /><span /><span /><span /><span /></span>
        </div>
        <p>{PUZZLE_SCENE_LABELS[introScene]} · {levelInfo}</p>
      </div>
      <ol className={styles.rules}>
        <li><strong>拖动</strong>碎片到画面里相同的位置，靠近 12 像素内松手也能吸附。</li>
        <li><strong>双击碎片</strong>（或按 R 键）旋转 90 度，方向正了才能拼上。</li>
        <li>可以点一下碎片再点格子；点错不扣时间，拼好的碎片会锁住。</li>
        <li>成绩 = 用时 + 旋转次数，限时 {config.timeLimitSec} 秒。</li>
      </ol>
      {celebrating && <p className={styles.celebration}>升级啦！碎片更多，还有需要旋转的碎片 ✨</p>}
      {message && <p className={styles.status} role="status" aria-live="polite">{message}</p>}
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>开始拼图</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}

    {phase === 'playing' && <section className={styles.stage} aria-label="限时拼图游戏">
      <div className={styles.boardHead}>
        <div>
          <p className={styles.eyebrow}>{PUZZLE_SCENE_LABELS[scene]} · 第 {levelIndex + 1} 档</p>
          <h2>{previewing ? '先看一眼完整的画' : '把碎片拼回去'}</h2>
        </div>
        <p className={styles.hud} role="timer" aria-label="剩余时间">
          剩余 <strong>{formatClock(config.timeLimitSec * 1000 - elapsedMs)}</strong>
          <span>拼好 {Object.keys(placed).length}/{level.pieces}</span>
          <span>旋转 {rotations}</span>
        </p>
      </div>

      {previewing
        ? <div className={styles.preview}>
          <div className={styles.previewArt}><PuzzleSceneArt scene={scene} /></div>
          <p>记住样子：{config.previewMs / 1000} 秒后碎片就会出现。</p>
          <ChildButton variant="secondary" onClick={skipPreview}>跳过预览</ChildButton>
        </div>
        : <DndContext sensors={sensors} collisionDetection={pointerWithin} onDragEnd={onDrop}>
          <div
            className={styles.boardWrap}
            style={{ ['--cols' as string]: level.cols }}
          >
            <div className={styles.guide} aria-hidden="true"><PuzzleSceneArt scene={scene} /></div>
            <div
              className={styles.board}
              role="group"
              aria-label={`拼图底板，${level.cols} 列 ${level.rows} 行`}
              style={{ aspectRatio: `${level.cols} / ${level.rows}` }}
              data-cols={level.cols}
              data-rows={level.rows}
              data-placed={Object.keys(placed).length}
              data-pieces={level.pieces}
              data-rotations={rotations}
              data-misses={misses}
              data-motion={motionEnabled ? 'on' : 'off'}
            >
              {Array.from({ length: level.pieces }, (_, index) => <PuzzleSlot
                key={index}
                index={index}
                level={level}
                scene={scene}
                filled={Boolean(placed[index])}
                selectedPiece={Boolean(selectedPiece)}
                onPlace={() => {
                  if (!selectedPiece) { setFeedback('先点一块碎片，再点这里。'); return; }
                  placePiece(selectedPiece.id, index);
                }}
              />)}
            </div>
          </div>

          <div className={styles.trayHead}>
            <p>碎片盘 · 单击选中，双击旋转</p>
            <ChildButton variant="tertiary" size="compact" onClick={rotateSelected} disabled={!selectedPiece}>旋转选中碎片</ChildButton>
          </div>
          <ul className={styles.tray} aria-label="待拼碎片">
            {pieces.map(piece => <li key={piece.id}>
              <PuzzlePieceButton
                piece={piece}
                level={level}
                scene={scene}
                selected={selectedId === piece.id}
                disabled={previewing}
                onSelect={() => setSelectedId(current => current === piece.id ? '' : piece.id)}
                onRotate={() => rotate(piece.id)}
              />
            </li>)}
          </ul>
        </DndContext>}

      <p className={styles.feedback} role="status" aria-live="polite">{feedback || (selectedPiece ? `已选中碎片 ${selectedPiece.slot + 1}，点格子放下。` : '拖动碎片，或点选后再点格子。')}</p>
      <div className={styles.actions}>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary" onClick={() => finish('exit')}>中途退出</ActionLink>
      </div>
    </section>}

    {phase === 'result' && result && <section
      className={styles.result}
      aria-label="拼图完成结果"
      data-completed={result.completed}
      data-placed={result.placed}
      data-total={level.pieces}
      data-rotations={result.rotations}
      data-misses={result.misses}
      data-elapsed={Math.round(result.elapsedMs / 1000)}
      data-score={puzzleScore(result.elapsedMs, result.rotations)}
      data-accuracy={puzzleAccuracy(result.placed, level.pieces)}
    >
      <p className={styles.eyebrow}>{result.completed ? '拼图完成' : '时间到'}</p>
      <h1>{result.completed ? '整幅画复原啦！' : '差一点点就拼完啦'}</h1>
      <p className={styles.lead}>
        {result.completed
          ? '一块一块找到位置，还转正了方向，你的眼睛和手配合得真好。'
          : `已经拼好 ${result.placed} 块，下次先看看碎片的边角，再决定放到哪里。`}
      </p>
      <dl className={styles.stats}>
        <div><dt>用时</dt><dd>{(result.elapsedMs / 1000).toFixed(1)} 秒</dd></div>
        <div><dt>拼好</dt><dd>{result.placed}/{level.pieces} 块</dd></div>
        <div><dt>旋转</dt><dd>{result.rotations} 次</dd></div>
        <div><dt>放错</dt><dd>{result.misses} 次</dd></div>
        <div><dt>成绩</dt><dd>{puzzleScore(result.elapsedMs, result.rotations)}</dd></div>
      </dl>
      <p className={styles.note}>成绩口径：用时加旋转次数，数字越小越顺。浏览器计时，仅作趋势参考。</p>
      <div className={styles.actions}>
        <ChildButton variant="primary" size="large" onClick={start}>再拼一幅</ChildButton>
        <ActionLink href={runtime.href('/child/play/games')} variant="secondary">返回清单</ActionLink>
      </div>
    </section>}
  </ResponsiveContainer></main>;
}
