'use client';
import { useCallback, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import styles from './sort-drag.module.css';

export interface SortItemSpec {
  id: string;
  label: string;
  content: ReactNode;
}

export interface SortBinSpec {
  id: string;
  label: string;
  sublabel?: string;
}

interface DragState {
  itemId: string;
  x: number;
  y: number;
}

/**
 * D3/D4 共用分类台：指针拖拽 + 点选两次 + 键盘路径。
 * onDrop 返回 false 表示放错，物品会弹回原位。
 */
export function SortDragBoard({ items, bins, selectedId, onSelect, onDrop, disabled = false, motionEnabled = true, instruction, boardLabel }: {
  items: SortItemSpec[];
  bins: SortBinSpec[];
  selectedId: string | null;
  onSelect: (itemId: string | null) => void;
  onDrop: (itemId: string, binId: string) => boolean;
  disabled?: boolean;
  motionEnabled?: boolean;
  instruction?: string;
  boardLabel: string;
}): React.JSX.Element {
  const binRefs = useRef(new Map<string, HTMLButtonElement>());
  const [drag, setDrag] = useState<DragState | null>(null);
  const [overBin, setOverBin] = useState<string | null>(null);
  const [bounceId, setBounceId] = useState<string | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const bounceTimer = useRef<number | null>(null);

  const registerBin = useCallback((id: string, node: HTMLButtonElement | null): void => {
    if (node) binRefs.current.set(id, node);
    else binRefs.current.delete(id);
  }, []);

  const binAt = useCallback((x: number, y: number): string | null => {
    for (const [id, node] of binRefs.current) {
      const rect = node.getBoundingClientRect();
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) return id;
    }
    return null;
  }, []);

  const bounce = useCallback((itemId: string): void => {
    setBounceId(itemId);
    if (bounceTimer.current !== null) window.clearTimeout(bounceTimer.current);
    bounceTimer.current = window.setTimeout(() => setBounceId(null), 520);
  }, []);

  const place = useCallback((itemId: string, binId: string): void => {
    const accepted = onDrop(itemId, binId);
    if (!accepted) bounce(itemId);
  }, [bounce, onDrop]);

  const finishAt = useCallback((x: number, y: number, itemId: string): void => {
    const binId = binAt(x, y);
    dragRef.current = null;
    setDrag(null);
    setOverBin(null);
    if (!binId) { onSelect(itemId); return; }
    place(itemId, binId);
  }, [binAt, onSelect, place]);

  const startDrag = (event: ReactPointerEvent<HTMLButtonElement>, itemId: string): void => {
    if (disabled) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    onSelect(itemId);
    const state = { itemId, x: event.clientX, y: event.clientY };
    dragRef.current = state;
    setDrag(state);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveDrag = (event: ReactPointerEvent<HTMLButtonElement>): void => {
    const state = dragRef.current;
    if (!state) return;
    const next = { ...state, x: event.clientX, y: event.clientY };
    dragRef.current = next;
    setDrag(next);
    setOverBin(binAt(event.clientX, event.clientY));
  };

  const endDrag = (event: ReactPointerEvent<HTMLButtonElement>): void => {
    const state = dragRef.current;
    if (!state) return;
    finishAt(event.clientX, event.clientY, state.itemId);
  };

  const cancelDrag = (): void => {
    if (!dragRef.current) return;
    dragRef.current = null;
    setDrag(null);
    setOverBin(null);
  };

  const activeItem = drag ? items.find(item => item.id === drag.itemId) : null;

  return <div className={styles.board} data-motion={motionEnabled ? 'on' : 'off'} data-dragging={drag ? 'true' : undefined} aria-label={boardLabel} role="group">
    {instruction && <p className={styles.instruction} role="status" aria-live="polite">{instruction}</p>}
    <div className={styles.bins}>
      {bins.map(bin => <button
        key={bin.id}
        type="button"
        ref={node => { registerBin(bin.id, node); }}
        className={styles.bin}
        data-bin-id={bin.id}
        data-over={overBin === bin.id || undefined}
        aria-label={`放进${bin.label}`}
        disabled={disabled}
        onClick={() => { if (selectedId) place(selectedId, bin.id); }}
      >
        <span className={styles.binLabel}>{bin.label}</span>
        {bin.sublabel && <span className={styles.binSub}>{bin.sublabel}</span>}
      </button>)}
    </div>
    <div className={styles.tray} role="group" aria-label="待分类物品">
      {items.map(item => <button
        key={item.id}
        type="button"
        className={styles.item}
        data-item-id={item.id}
        data-selected={selectedId === item.id || undefined}
        data-bounce={bounceId === item.id || undefined}
        style={{ touchAction: 'none' }}
        aria-label={item.label}
        aria-pressed={selectedId === item.id}
        disabled={disabled}
        onPointerDown={event => startDrag(event, item.id)}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={cancelDrag}
        onClick={() => onSelect(item.id)}
      >
        {item.content}
      </button>)}
    </div>
    {items.length === 0 && <p className={styles.empty}>都整理好啦！</p>}
    {activeItem && drag && <span className={styles.ghost} style={{ left: drag.x, top: drag.y }} aria-hidden="true">{activeItem.content}</span>}
  </div>;
}
