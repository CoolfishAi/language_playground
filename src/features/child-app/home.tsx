'use client';
import { FigmaDraftArtwork } from '@/components/illustrations/figma-draft';
import { useEffect, useState } from 'react';
import Link from '@/components/navigation/link';
import { ActionLink, ResponsiveContainer } from '@/components/ui';
import { trainingModules } from '@/config/training-modules';
import { playableGameCards } from '@/config/play-games';
import { useAppRuntime } from './runtime';
import { Rabbit } from './rabbit';
import styles from './child.module.css';
import homeStyles from './home.module.css';

type Stats = { todayCount: number; stars: number };
export function ChildHomeView({ stats, error = false }: { stats: Stats | null; error?: boolean }): React.JSX.Element {
 const runtime = useAppRuntime();
 return <main><ResponsiveContainer className={styles.shell}>
  <header className={styles.header}><span className={homeStyles.brand}>{runtime.designArtwork && <FigmaDraftArtwork name="logo" />}语言小乐园</span><ActionLink href={runtime.href('/parent/gate')}>家长入口</ActionLink></header>
  <div className={homeStyles.intro}><div className={homeStyles.introText}><p className={homeStyles.eyebrow}>和芽芽一起，快乐练习</p><h1>今天想玩什么？</h1><p className={homeStyles.stats} role="status" aria-atomic="true">{stats ? <>今天完成 {stats.todayCount} 次 <span aria-hidden="true">·</span> {stats.stars} 颗星星</> : error ? '暂时无法读取训练记录' : '正在读取训练记录…'}</p></div><div className={homeStyles.welcome} aria-hidden="true">{runtime.designArtwork ? <FigmaDraftArtwork name="welcome" className={homeStyles.welcomeImage} /> : <Rabbit />}</div></div>
  <section aria-label="选择训练" className={homeStyles.modules}>{Object.entries(trainingModules).map(([id, module]) => <Link key={id} href={runtime.href(`/child/module/${id}`)} className={`${homeStyles.module} ${id === 'listen' ? homeStyles.featured : ''}`} style={{ background: module.color }}><span className={homeStyles.moduleIcon} aria-hidden="true">{runtime.designArtwork ? <FigmaDraftArtwork name={module.id} /> : id === 'listen' ? '♪' : id === 'speak' ? '✦' : '▤'}</span><span className={homeStyles.moduleText}><strong>{module.title}</strong><small>{module.description}</small></span><span className={homeStyles.enter}>{id === 'listen' ? '进入游戏 →' : '进入游戏'}</span></Link>)}</section>
  <section aria-labelledby="play-hub-heading" className={homeStyles.play}>
   <div className={homeStyles.playText}>
    <p className={homeStyles.playEyebrow}>不动嘴，也能练专注</p>
    <h2 id="play-hub-heading">玩一玩</h2>
    <p className={homeStyles.playList}>{playableGameCards.map(game => <span key={game.id} className={homeStyles.playName}>{game.title}</span>)}</p>
    <p className={homeStyles.playDesc}>{playableGameCards.length} 个专注力小游戏，单局一两分钟到五分钟，不影响训练进度。</p>
   </div>
   <ActionLink href={runtime.href('/child/play')} variant="primary" className={homeStyles.playAction}>去玩一玩 →</ActionLink>
  </section>
 </ResponsiveContainer></main>;
}
export function ChildHome(): React.JSX.Element {
 const runtime = useAppRuntime();
 const [stats, setStats] = useState<Stats | null>(null); const [error, setError] = useState(false);
 useEffect(() => { let active = true; const load = async (): Promise<void> => { try { const repo = runtime.getRepository(); const profile = await repo.getOrCreateProfile(); const [history, stars] = await Promise.all([repo.listHistory(profile.id), repo.totalStars(profile.id)]); const today = new Date().toDateString(); if (active) setStats({ todayCount: history.filter(s => s.status === 'completed' && s.endedAt && new Date(s.endedAt).toDateString() === today).length, stars }); } catch { if (active) setError(true); } }; void load(); return () => { active = false; }; }, [runtime]);
 return <ChildHomeView stats={stats} error={error} />;
}
