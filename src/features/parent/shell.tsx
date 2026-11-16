"use client";
import { FigmaDraftArtwork } from "@/components/illustrations/figma-draft";
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import Link from '@/components/navigation/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ActionLink, ChildButton, ParentLayout } from '@/components/ui';
import { safeParentPath } from './model';
import { useAppRuntime } from '@/features/child-app/runtime';
import styles from './parent.module.css';
const memory = { published: false, demo: false };
function confirmed(demo = false): boolean { const scope = demo ? 'demo' : 'published'; try { return sessionStorage.getItem(demo ? 'demo-parent-confirmed' : 'parent-confirmed') === 'yes' || memory[scope]; } catch { return memory[scope]; } }
function setConfirmed(value:boolean, demo = false): void { const scope = demo ? 'demo' : 'published'; memory[scope]=value; const key = demo ? 'demo-parent-confirmed' : 'parent-confirmed'; try { if(value) sessionStorage.setItem(key,'yes'); else sessionStorage.removeItem(key); } catch { /* memory fallback */ } }
export function exitParent(): void { setConfirmed(false); setConfirmed(false, true); }
function randomQuiz(): { text: string; answer: number } {
 // M21：随机 10 以内加减法，避免固定算式被记住。
 if (Math.random() < 0.5) {
  const a = 1 + Math.floor(Math.random() * 9);
  const b = 1 + Math.floor(Math.random() * (10 - a));
  return { text: `${a} + ${b} = ?`, answer: a + b };
 }
 const a = 2 + Math.floor(Math.random() * 8);
  const b = 1 + Math.floor(Math.random() * (a - 1));
 return { text: `${a} - ${b} = ?`, answer: a - b };
}
function Gate({ onConfirm }: { onConfirm:()=>void }) {
 const runtime = useAppRuntime();
 const [quiz] = useState(randomQuiz);
 const [answer,setAnswer]=useState(''); const [error,setError]=useState(false);
 const [fails,setFails]=useState(0); const [cooldown,setCooldown]=useState(0);
 useEffect(() => {
  if (cooldown <= 0) return;
  const timer = window.setInterval(() => setCooldown(value => Math.max(0, value - 1)), 1000);
  return () => window.clearInterval(timer);
 }, [cooldown]);
 function submit(e:FormEvent) { e.preventDefault();
  if (cooldown > 0) return;
  if(Number(answer.trim())===quiz.answer) {setConfirmed(true, runtime.demo); onConfirm();}
  else {
   setError(true);
   const nextFails = fails + 1;
   if (nextFails >= 3) { setFails(0); setCooldown(30); } else setFails(nextFails);
  }
 }
 return <ParentLayout>
  <header className={styles.header}><p className={styles.eyebrow}>{runtime.designArtwork && <FigmaDraftArtwork name="logo" className={styles.brandIcon}/>}语言小乐园</p></header>
  <section className={styles.gate}>
   <h1>家长确认</h1><p className={styles.gateIntro}>请家长完成简单计算，避免孩子误触设置。</p>
   <div className={styles.gateContent}>
    {runtime.designArtwork && <FigmaDraftArtwork name="gate" className={styles.gateArt}/>}
    <form onSubmit={submit}>
     <label htmlFor="answer">{quiz.text}</label>
     <input id="answer" aria-invalid={error ? true : undefined} aria-describedby={error ? "answer-error" : undefined} inputMode="numeric" value={answer} onChange={e=>{setAnswer(e.target.value);setError(false);}}/>
     {error && <p id="answer-error" role="alert">答案不对，请再试一次。</p>}
     {cooldown > 0 && <p role="alert">尝试次数太多，请等待 {cooldown} 秒后再试。</p>}
     <div className={`${styles.actions} ${styles.gateActions}`}><ChildButton type="submit" disabled={cooldown > 0}>{cooldown > 0 ? `请等待 ${cooldown} 秒` : '进入家长模式'}</ChildButton><ActionLink href={runtime.href('/child')}>返回儿童模式</ActionLink></div>
    </form>
   </div>
  </section><p className={styles.gateNote}>这是界面保护，不是身份认证。</p>
 </ParentLayout>;
}
export function ParentShell({ children }: { children: ReactNode }) {
 const runtime = useAppRuntime();
 const pathname=usePathname(); const router=useRouter(); const params=useSearchParams(); const [allowed,setAllowed]=useState<boolean | null>(null);
 useEffect(()=>{ let active=true; Promise.resolve().then(()=>{if(active)setAllowed(confirmed(runtime.demo));}); return ()=>{active=false;}; },[runtime]);
 if(allowed===null) return <ParentLayout><p role="status">正在加载…</p></ParentLayout>;
 if(!allowed || pathname===runtime.href('/parent/gate')) return <Gate onConfirm={()=>{setAllowed(true); if(pathname===runtime.href('/parent/gate')) router.replace(runtime.href(safeParentPath(params.get('next'))));}} />;
 return <ParentLayout><header className={styles.header}><div><p className={styles.eyebrow}>{runtime.designArtwork && <FigmaDraftArtwork name="logo" className={styles.brandIcon} />}语言小乐园</p><h1 className="sr-only">家长中心</h1></div><ActionLink href={runtime.href('/child')} onClick={exitParent}>返回儿童模式</ActionLink></header><div className={styles.layout}><nav aria-label="家长中心导航" className={styles.nav}>{[['/parent','今日概览','概览'],['/parent/plan','训练计划','计划'],['/parent/themes','主题库','主题'],['/parent/history','训练历史','历史'],['/parent/observation','家长观察','观察'],['/parent/settings','设置','设置']].map(([href,label,compact])=><Link key={href} href={runtime.href(href)} aria-label={label} aria-current={pathname===runtime.href(href)?'page':undefined}><span className={styles.desktopLabel}>{label}</span><span className={styles.mobileLabel}>{compact}</span></Link>)}{runtime.designArtwork && <FigmaDraftArtwork name="mascot" className={styles.navMascot}/>}</nav><div className={styles.content}>{children}<p className={styles.localNote}>记录仅保存在本设备 · 家庭练习参考，不是标准化能力测评</p></div></div></ParentLayout>;
}
