'use client';
import { useEffect, useState } from 'react';
import Link from '@/components/navigation/link';
import { ResponsiveContainer } from '@/components/ui';
import { trainingModules } from '@/config/training-modules';
import { useAppRuntime } from './runtime';
import { Rabbit } from './rabbit';
import { AppIllustration } from '@/components/illustrations';
import styles from './child.module.css';

type Stats = { todayCount: number; stars: number };
export function ChildHomeView({ stats, error = false }: { stats: Stats | null; error?: boolean }): React.JSX.Element {
 const runtime = useAppRuntime();
 return <main><ResponsiveContainer className={styles.shell}><header className={styles.header}><span>语言小乐园</span><Link href={runtime.href('/parent/gate')}>家长入口</Link></header><section className={`${styles.hero} ${styles.illustratedHero}`}><div><p className={styles.eyebrow}>和芽芽一起玩</p><h1>语言小乐园</h1><p>今天想玩什么呢？</p>{stats ? <p className={styles.stats}>今天完成 {stats.todayCount} 次 <span aria-hidden="true">·</span> {stats.stars} 颗星星</p> : <p className={styles.stats}>{error ? '暂时无法读取训练记录' : '正在读取训练记录…'}</p>}</div><>{runtime.demo ? <AppIllustration illustrationId="ui-welcome" decorative className={styles.characterHero} priority /> : <Rabbit />}</></section><section aria-label="选择训练" className={styles.modules}>{Object.entries(trainingModules).map(([id, module]) => <Link key={id} href={runtime.href(`/child/module/${id}`)} className={styles.module} style={{ background: module.color }}><span className={styles.moduleIcon} aria-hidden="true">{id === 'listen' ? '♪' : id === 'speak' ? '✦' : '▤'}</span><span><strong>{module.title}</strong><small>{module.description}</small></span><span aria-hidden="true">→</span></Link>)}</section></ResponsiveContainer></main>;
}
export function ChildHome(): React.JSX.Element {
 const runtime = useAppRuntime();
 const [stats, setStats] = useState<Stats | null>(null); const [error, setError] = useState(false);
 useEffect(() => { let active = true; const load = async (): Promise<void> => { try { const repo = runtime.getRepository(); const profile = await repo.getOrCreateProfile(); const [history, stars] = await Promise.all([repo.listHistory(profile.id), repo.totalStars(profile.id)]); const today = new Date().toDateString(); if (active) setStats({ todayCount: history.filter(s => s.status === 'completed' && s.endedAt && new Date(s.endedAt).toDateString() === today).length, stars }); } catch { if (active) setError(true); } }; void load(); return () => { active = false; }; }, [runtime]);
 return <ChildHomeView stats={stats} error={error} />;
}
