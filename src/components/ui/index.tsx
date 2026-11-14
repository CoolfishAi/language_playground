import type { ButtonHTMLAttributes, HTMLAttributes, JSX, ReactNode } from "react";
import { PictureOptionImage } from './picture-option-image';
import { AppIllustration } from "@/components/illustrations";
import styles from "./ui.module.css";
import Link from '@/components/navigation/link';
import type {ComponentProps} from 'react';

type ActionVariant = 'primary'|'secondary'|'tertiary'|'danger';
type ActionSize = 'compact'|'regular'|'large';
type ActionAppearance = {variant?:ActionVariant;size?:ActionSize};
type ChildButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & ActionAppearance & { loading?: boolean };
export function ChildButton({ children, loading = false, disabled, variant = "primary", size='regular', className = "", ...props }: ChildButtonProps): JSX.Element {
  return <button {...props} type={props.type ?? "button"} disabled={disabled || loading} aria-busy={loading || undefined} data-variant={variant} data-size={size} className={`${styles.button} ${styles[variant]} ${className}`}>{children}</button>;
}
/** Navigation keeps link semantics while sharing the same action sizing and states. */
export function ActionLink({variant='secondary',size='regular',className='',...props}:ComponentProps<typeof Link> & ActionAppearance):JSX.Element {
 return <Link {...props} data-variant={variant} data-size={size} className={`${styles.button} ${styles[variant]} ${className}`}/>;
}
export function ActionGroup({className='',...props}:HTMLAttributes<HTMLDivElement>):JSX.Element {
 return <div {...props} className={`${styles.actionGroup} ${className}`}/>;
}

type PictureOptionCardProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & { label: string; imageSrc: string; selected?: boolean; feedback?: string; hideLabel?: boolean };
export function PictureOptionCard({ label, imageSrc, selected = false, feedback, hideLabel = false, className = "", ...props }: PictureOptionCardProps): JSX.Element {
  const caption = feedback || (selected ? '✓ 已选择' : hideLabel ? '看一看这张图片' : '');
  return <button {...props} type={props.type ?? "button"} aria-label={label} aria-pressed={selected} className={`${styles.picture} ${className}`}><PictureOptionImage key={imageSrc} src={imageSrc} label={label}/>{!hideLabel && <span>{label}</span>}{caption && <span className={styles.feedbackText}>{caption}</span>}</button>;
}

export { AudioPlayButton, type AudioButtonState } from './audio-play-button';

type ExerciseProgressProps = { current: number; total: number; label?: string; showLabel?: boolean };
export function ExerciseProgress({ current, total, label = "训练进度", showLabel = true }: ExerciseProgressProps): JSX.Element {
  const max = Number.isFinite(total) ? Math.max(0, Math.floor(total)) : 0;
  const value = Number.isFinite(current) ? Math.min(max, Math.max(0, current)) : 0;
  return <div className={styles.progressWrap}>{showLabel && <div className={styles.progressLabel}><span>{label}</span><span>{value} / {max}</span></div>}<div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max || 1} aria-valuenow={value} className={styles.progress} data-segmented={max > 0 && max <= 100 ? true : undefined}>{max > 0 && max <= 100 ? Array.from({length:max}, (_, index) => <span key={index} aria-hidden="true" data-complete={index < value} />) : <span style={{ width: `${max ? (value / max) * 100 : 0}%` }} />}</div></div>;
}

export function HintPanel({ title, children }: { title: string; children: ReactNode }): JSX.Element {
  return <section className={styles.panel} aria-label={title} tabIndex={-1}><strong>{title}</strong><div>{children}</div></section>;
}
export function SuccessFeedback({ children }: { children: ReactNode }): JSX.Element {
  return <div role="status" className={styles.success}><span aria-hidden="true">✓</span> {children}</div>;
}
export function StarReward({ count, motionEnabled = true }: { count: number; motionEnabled?: boolean }): JSX.Element {
  const safeCount = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  return <div className={styles.reward} data-motion={motionEnabled ? "on" : "off"} aria-label={`获得 ${safeCount} 颗星星`}><span aria-hidden="true">★</span><span aria-hidden="true"> × {safeCount}</span></div>;
}
type EmptyStateProps = { title: string; description?: ReactNode; illustration?: ReactNode; action?: ReactNode; variant?: 'card'|'page' };
export function EmptyState({ title, description, illustration, action, variant = 'card' }: EmptyStateProps): JSX.Element {
  return <section className={`${styles.empty} ${variant==='page'?styles.emptyPage:''}`}><div className={styles.illustration}>{illustration ?? <AppIllustration illustrationId="ui-empty" decorative className="w-[200px] max-w-full h-auto rounded-2xl" />}</div><h2>{title}</h2>{description && <div>{description}</div>}{action}</section>;
}
export function ResponsiveContainer({ className = "", children, ...props }: HTMLAttributes<HTMLDivElement>): JSX.Element {
  return <div {...props} className={`${styles.container} ${className}`}>{children}</div>;
}
export function ParentLayout({ children, className = "", ...props }: HTMLAttributes<HTMLElement>): JSX.Element {
  return <main {...props} className={`${styles.parent} ${className}`}><ResponsiveContainer>{children}</ResponsiveContainer></main>;
}
