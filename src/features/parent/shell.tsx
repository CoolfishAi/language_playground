"use client";
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import Link from '@/components/navigation/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChildButton, ParentLayout } from '@/components/ui';
import { safeParentPath } from './model';
import { useAppRuntime } from '@/features/child-app/runtime';
import styles from './parent.module.css';
const memory = { published: false, demo: false };
function confirmed(demo = false): boolean { const scope = demo ? 'demo' : 'published'; try { return sessionStorage.getItem(demo ? 'demo-parent-confirmed' : 'parent-confirmed') === 'yes' || memory[scope]; } catch { return memory[scope]; } }
function setConfirmed(value:boolean, demo = false): void { const scope = demo ? 'demo' : 'published'; memory[scope]=value; const key = demo ? 'demo-parent-confirmed' : 'parent-confirmed'; try { if(value) sessionStorage.setItem(key,'yes'); else sessionStorage.removeItem(key); } catch { /* memory fallback */ } }
export function exitParent(): void { setConfirmed(false); setConfirmed(false, true); }
function Gate({ onConfirm }: { onConfirm:()=>void }) {
 const runtime = useAppRuntime();
 const [answer,setAnswer]=useState(''); const [error,setError]=useState(false);
 function submit(e:FormEvent) { e.preventDefault(); if(answer.trim()==='7') {setConfirmed(true, runtime.demo); onConfirm();} else setError(true); }
 return <ParentLayout><div className={styles.gate}><h1>家长确认</h1><p>请家长完成简单计算，避免孩子误触设置。</p><p>这是界面保护，不是身份认证。</p><form onSubmit={submit}><label htmlFor="answer">3 + 4 = ?</label><input id="answer" inputMode="numeric" value={answer} onChange={e=>{setAnswer(e.target.value);setError(false);}} />{error && <p role="alert">答案不对，请再试一次。</p>}<div className={styles.actions}><ChildButton type="submit">进入家长模式</ChildButton><Link className={styles.linkButton} href={runtime.href('/child')}>返回儿童模式</Link></div></form></div></ParentLayout>;
}
export function ParentShell({ children }: { children: ReactNode }) {
 const runtime = useAppRuntime();
 const pathname=usePathname(); const router=useRouter(); const params=useSearchParams(); const [allowed,setAllowed]=useState<boolean | null>(null);
 useEffect(()=>{ let active=true; Promise.resolve().then(()=>{if(active)setAllowed(confirmed(runtime.demo));}); return ()=>{active=false;}; },[runtime]);
 if(allowed===null) return <ParentLayout><p role="status">正在加载…</p></ParentLayout>;
 if(!allowed || pathname===runtime.href('/parent/gate')) return <Gate onConfirm={()=>{setAllowed(true); if(pathname===runtime.href('/parent/gate')) router.replace(runtime.href(safeParentPath(params.get('next'))));}} />;
 return <ParentLayout><header className={styles.header}><div><p className={styles.eyebrow}>语言小乐园</p><h1>家长中心</h1></div><Link className={styles.linkButton} href={runtime.href('/child')} onClick={exitParent}>返回儿童模式</Link></header><nav aria-label="家长中心导航" className={styles.nav}>{[['/parent','今日概览'],['/parent/plan','训练计划'],['/parent/history','训练历史'],['/parent/observation','家长观察'],['/parent/settings','设置']].map(([href,label])=><Link key={href} href={runtime.href(href)} aria-current={pathname===runtime.href(href)?'page':undefined}>{label}</Link>)}</nav>{children}</ParentLayout>;
}
