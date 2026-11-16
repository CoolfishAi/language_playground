'use client';
import { FigmaDraftArtwork } from '@/components/illustrations/figma-draft';
import { useEffect, useState } from 'react';
import { ActionLink, ChildButton, EmptyState, ResponsiveContainer, StarReward } from '@/components/ui';
import { AppIllustration } from '@/components/illustrations';
import { useAppRuntime } from './runtime';
import type { ModuleId } from '@/types/exercise';
import { Rabbit } from './rabbit';
import styles from './child.module.css';
import resultStyles from './result.module.css';
export function ResultPage({ sessionId }: {sessionId:string}): React.JSX.Element {
 const runtime = useAppRuntime();
 const [result, setResult] = useState<{stars:number;moduleId:ModuleId;motionEnabled:boolean}|null>(null); const [error, setError] = useState(false); const [readAttempt, setReadAttempt] = useState(0);
 useEffect(() => { let live = true; const load = async ():Promise<void> => { try { const repo = runtime.getRepository(); const session = await repo.getSession(sessionId); if (!session || session.status !== 'completed') throw new Error('Session incomplete'); const [rewards, settings] = await Promise.all([repo.listRewards({sessionId}), repo.readSettings()]); if (live) setResult({moduleId:session.moduleId,stars:rewards.reduce((sum,item) => sum + item.stars,0),motionEnabled:settings.motionEnabled}); } catch { if (live) setError(true); } }; void load(); return () => { live = false; }; }, [sessionId, runtime, readAttempt]);
 return <main><ResponsiveContainer className={styles.shell}>{error ? <EmptyState title="暂时无法读取结果" illustration={<AppIllustration illustrationId="ui-error" decorative className="w-[200px] max-w-full h-auto rounded-2xl" />} action={<><ChildButton onClick={() => { setError(false); setReadAttempt(value => value + 1); }}>重新读取</ChildButton><ActionLink variant="secondary" href={runtime.href('/child')}>返回首页</ActionLink></>} /> : result ? <section className={resultStyles.result}><header className={resultStyles.brand}>{runtime.designArtwork && <FigmaDraftArtwork name="logo" />}语言小乐园</header><h1>你完成啦！</h1><p className={resultStyles.encouragement}>谢谢你认真听、勇敢试</p><div className={resultStyles.illustration}>{runtime.designArtwork ? <FigmaDraftArtwork name="celebration" className={resultStyles.image} /> : <Rabbit />}</div><div className={resultStyles.reward}><StarReward count={result.stars} motionEnabled={result.motionEnabled} /></div><div className={resultStyles.actions}><ActionLink variant="primary" href={runtime.href(`/child/module/${result.moduleId}`)}>再玩一次</ActionLink><ActionLink variant="secondary" href={runtime.href('/child')}>返回首页</ActionLink></div></section> : <p role="status">正在读取结果…</p>}</ResponsiveContainer></main>;
}
