import type { ButtonHTMLAttributes, HTMLAttributes, JSX, ReactNode } from "react";
import Image from "next/image";
import styles from "./ui.module.css";

type ChildButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean; variant?: "primary" | "secondary" };
export function ChildButton({ children, loading = false, disabled, variant = "primary", className = "", ...props }: ChildButtonProps): JSX.Element {
  return <button {...props} type={props.type ?? "button"} disabled={disabled || loading} aria-busy={loading || undefined} className={`${styles.button} ${styles[variant]} ${className}`}>{children}</button>;
}

type PictureOptionCardProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & { label: string; imageSrc: string; selected?: boolean; feedback?: string; hideLabel?: boolean };
export function PictureOptionCard({ label, imageSrc, selected = false, feedback, hideLabel = false, className = "", ...props }: PictureOptionCardProps): JSX.Element {
  return <button {...props} type={props.type ?? "button"} aria-label={label} aria-pressed={selected} className={`${styles.picture} ${className}`}><Image src={imageSrc} alt={label} width={400} height={400} />{!hideLabel && <span>{label}</span>}{feedback && <span className={styles.feedbackText}>{feedback}</span>}</button>;
}

export type AudioButtonState = "idle" | "loading" | "playing" | "paused" | "ended" | "error" | "missing";
const audioLabels: Record<AudioButtonState, string> = { idle: "播放音频", loading: "音频加载中", playing: "暂停音频", paused: "继续播放音频", ended: "重播音频", error: "重试播放音频", missing: "音频资源缺失" };
type AudioPlayButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & { state: AudioButtonState };
export function AudioPlayButton({ state, disabled, className = "", ...props }: AudioPlayButtonProps): JSX.Element {
  return <button {...props} type={props.type ?? "button"} aria-label={audioLabels[state]} aria-busy={state === "loading" || undefined} disabled={disabled || state === "loading" || state === "missing"} className={`${styles.audio} ${className}`}><span aria-hidden="true">{state === "playing" ? "Ⅱ" : state === "loading" ? "…" : state === "missing" || state === "error" ? "!" : "▶"}</span></button>;
}

type ExerciseProgressProps = { current: number; total: number; label?: string };
export function ExerciseProgress({ current, total, label = "训练进度" }: ExerciseProgressProps): JSX.Element {
  const max = Number.isFinite(total) ? Math.max(0, total) : 0;
  const value = Number.isFinite(current) ? Math.min(max, Math.max(0, current)) : 0;
  return <div className={styles.progressWrap}><div className={styles.progressLabel}><span>{label}</span><span>{value} / {max}</span></div><div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max || 1} aria-valuenow={value} className={styles.progress}><span style={{ width: `${max ? (value / max) * 100 : 0}%` }} /></div></div>;
}

export function HintPanel({ title, children }: { title: string; children: ReactNode }): JSX.Element {
  return <section className={styles.panel} aria-label={title}><strong>{title}</strong><div>{children}</div></section>;
}
export function SuccessFeedback({ children }: { children: ReactNode }): JSX.Element {
  return <div role="status" className={styles.success}><span aria-hidden="true">✓</span> {children}</div>;
}
export function StarReward({ count, motionEnabled = true }: { count: number; motionEnabled?: boolean }): JSX.Element {
  const safeCount = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  return <div className={styles.reward} data-motion={motionEnabled ? "on" : "off"} aria-label={`获得 ${safeCount} 颗星星`}><span aria-hidden="true">★</span><span aria-hidden="true"> × {safeCount}</span></div>;
}
type EmptyStateProps = { title: string; description?: ReactNode; illustration?: ReactNode; action?: ReactNode };
export function EmptyState({ title, description, illustration, action }: EmptyStateProps): JSX.Element {
  return <section className={styles.empty}><div className={styles.illustration}>{illustration ?? <svg aria-hidden="true" viewBox="0 0 120 90" width="120" height="90"><ellipse cx="60" cy="77" rx="46" ry="8" fill="var(--color-primary-light)" /><rect x="27" y="24" width="66" height="48" rx="15" fill="var(--color-primary)" /><path d="M43 24V19a17 17 0 0 1 34 0v5" fill="none" stroke="var(--color-focus)" strokeWidth="4" /><circle cx="49" cy="46" r="3" fill="var(--color-text)" /><circle cx="71" cy="46" r="3" fill="var(--color-text)" /><path d="M52 57q8 7 16 0" fill="none" stroke="var(--color-text)" strokeWidth="3" strokeLinecap="round" /></svg>}</div><h2>{title}</h2>{description && <div>{description}</div>}{action}</section>;
}
export function ResponsiveContainer({ className = "", children, ...props }: HTMLAttributes<HTMLDivElement>): JSX.Element {
  return <div {...props} className={`${styles.container} ${className}`}>{children}</div>;
}
export function ParentLayout({ children, className = "", ...props }: HTMLAttributes<HTMLElement>): JSX.Element {
  return <main {...props} className={`${styles.parent} ${className}`}><ResponsiveContainer>{children}</ResponsiveContainer></main>;
}
