'use client';
import { useEffect, useState } from 'react';
import Link from '@/components/navigation/link';
import { EmptyState, ResponsiveContainer, StarReward } from '@/components/ui';
import { useAppRuntime } from './runtime';
import type { ModuleId } from '@/types/exercise';
import { Rabbit } from './rabbit';
import { AppIllustration } from '@/components/illustrations';
import styles from './child.module.css';
export function ResultPage({ sessionId }: {sessionId:string}): React.JSX.Element {
 const runtime = useAppRuntime();
 const [result, setResult] = useState<{stars:number;moduleId:ModuleId;motionEnabled:boolean}|null>(null); const [error, setError] = useState(false);
 useEffect(() => { let live = true; const load = async ():Promise<void> => { try { const repo = runtime.getRepository(); const session = await repo.getSession(sessionId); if (!session || session.status !== 'completed') throw new Error('Session incomplete'); const [rewards, settings] = await Promise.all([repo.listRewards({sessionId}), repo.readSettings()]); if (live) setResult({moduleId:session.moduleId,stars:rewards.reduce((sum,item) => sum + item.stars,0),motionEnabled:settings.motionEnabled}); } catch { if (live) setError(true); } }; void load(); return () => { live = false; }; }, [sessionId, runtime]);
 return <main><ResponsiveContainer className={styles.shell}>{error ? <EmptyState title="暂时无法读取结果" illustration={<Rabbit />} /> : result ? <section className={`${styles.hero} ${styles.illustratedHero}`}><div><h1>玩得真棒！</h1><StarReward count={result.stars} motionEnabled={result.motionEnabled} /><div className="flex flex-wrap gap-4"><Link className={styles.start} href={runtime.href(`/child/module/${result.moduleId}`)}>再玩一次</Link><Link className={styles.start} href={runtime.href('/child')}>返回首页</Link></div></div><>{runtime.demo ? <AppIllustration illustrationId="ui-celebration" decorative className={styles.characterHero} priority /> : <Rabbit />}</></section> : <p role="status">正在读取结果…</p>}</ResponsiveContainer></main>;
}
