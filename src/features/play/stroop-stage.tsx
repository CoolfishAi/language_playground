'use client';
import type { JSX } from 'react';
import { colorById, colorName, type StroopColorId } from './stroop-logic';
import styles from './stroop.module.css';

/** 大字号颜色词；字义可见、字色靠眼睛认，屏幕阅读器只播报规则。 */
export function StroopWord({ word, ink, shake = false, hint = '看字的颜色，不看它写的是什么' }: {
  word: StroopColorId;
  ink: StroopColorId;
  shake?: boolean;
  hint?: string;
}): JSX.Element {
  return <div className={styles.stimulus} data-shake={shake || undefined} data-word={word} data-ink={ink}>
    <p className={styles.word} aria-hidden="true" style={{ color: colorById(ink).hex }}>{colorName(word)}</p>
    <p className={styles.wordHint}>{hint}</p>
  </div>;
}

export function ColorChoices({ options, onChoose, disabled = false, labels = false, state = {}, groupLabel = '选择字的颜色' }: {
  options: readonly StroopColorId[];
  onChoose: (color: StroopColorId) => void;
  disabled?: boolean;
  labels?: boolean;
  state?: Partial<Record<StroopColorId, 'correct' | 'wrong'>>;
  groupLabel?: string;
}): JSX.Element {
  return <div className={styles.choices} role="group" aria-label={groupLabel}>
    {options.map(color => <button
      key={color}
      type="button"
      className={styles.choice}
      data-color={color}
      data-state={state[color]}
      aria-label={`选择${colorName(color)}`}
      disabled={disabled}
      style={{ backgroundColor: colorById(color).hex }}
      onClick={() => onChoose(color)}
    >
      {labels && <span className={styles.choiceLabel}>{colorName(color).replace('色', '')}</span>}
      {state[color] === 'correct' && <span className={styles.correctMark} aria-hidden="true">✓</span>}
    </button>)}
  </div>;
}

/** 说明页示意：把红色渲染的「蓝」字和三个色点摆在一起。 */
export function StroopDemo({ word = 'blue', ink = 'red', chips = ['red', 'yellow', 'blue'] as StroopColorId[] }: {
  word?: StroopColorId;
  ink?: StroopColorId;
  chips?: StroopColorId[];
}): JSX.Element {
  return <div className={styles.demo} aria-hidden="true">
    <p className={styles.demoWord} style={{ color: colorById(ink).hex }}>{colorName(word)}</p>
    <div className={styles.demoChips}>
      {chips.map(color => <span key={color} className={styles.demoChip} style={{ backgroundColor: colorById(color).hex }} />)}
    </div>
  </div>;
}
