"use client";
import { createId } from '@/lib/id';
import { version as appVersion } from '../../../package.json';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import Link from '@/components/navigation/link';
import { ChildButton, EmptyState } from '@/components/ui';
import { trainingModules } from '@/config/training-modules';
import type { AppRepository } from '@/lib/db';
import { useAppRuntime } from '@/features/child-app/runtime';
import type { AppSettings, AttemptRecord, ParentObservation, SettingsUpdate, TrainingSession } from '@/types/database';
import type { ModuleId } from '@/types/exercise';
import { summarizeToday } from './model';
import { exitParent } from './shell';
import styles from './parent.module.css';
const ids: ModuleId[]=['listen','speak','story'];
const results: Record<string,string>={independent:'独立完成',prompted:'提示后完成',modeled:'示范后完成',not_completed:'本次未完成'};
const categories: Record<string,string>={initiative:'主动交流',response:'回应话题',understanding:'理解指令',narrative:'按顺序讲述',peers:'与小朋友交流'};
const date=(value:string)=>new Date(value).toLocaleString('zh-CN');
const minutes=(ms:number)=>`${Math.round(ms/60000 * 10)/10} 分钟`;
type LoadState<T> = {status:'loading'} | {status:'error'} | {status:'ready';data:T};
function useLoad<T>(load:()=>Promise<T>): [LoadState<T>,()=>void] {
 const [state,setState]=useState<LoadState<T>>({status:'loading'}); const [revision,setRevision]=useState(0);
 useEffect(()=>{let active=true; load().then(data=>{if(active)setState({status:'ready',data});},()=>{if(active)setState({status:'error'});}); return ()=>{active=false;};},[load,revision]);
 return [state,()=>{setState({status:'loading'});setRevision(v=>v+1);}];
}
function LoadingError({state,retry}:{state:'loading'|'error';retry:()=>void}) { return state==='loading'?<p role="status">正在加载…</p>:<div role="alert"><p>加载失败，请重试。</p><ChildButton onClick={retry}>重试</ChildButton></div>; }
function SessionList({sessions}:{sessions:TrainingSession[]}) { const runtime = useAppRuntime(); return sessions.length===0?<EmptyState title="还没有训练记录" description="完成一次训练后，就能在这里看到记录。" action={<Link className={styles.linkButton} href={runtime.href('/child')} onClick={exitParent}>去儿童首页</Link>} />:<div>{sessions.map(s=><article className={styles.record} key={s.id}><strong>{trainingModules[s.moduleId].title}</strong><p>{date(s.startedAt)} · {s.status==='completed'?'已完成':s.status==='in_progress'?'进行中':'已中断'} · {minutes(s.activeDurationMs)}</p></article>)}</div>; }
export function Overview({repository:provided}:{repository?:AppRepository}) {
 const runtime = useAppRuntime(); const repository = provided ?? runtime.getRepository();
 const load=useCallback(async()=>{const profile=await repository.getOrCreateProfile();return repository.listHistory(profile.id);},[repository]); const [state,retry]=useLoad(load);
 if(state.status!=='ready')return <LoadingError state={state.status} retry={retry}/>;
 const summary=summarizeToday(state.data);
 return <><h2>今日概览</h2><div className={styles.grid}><section className={styles.card}><h3>今日完成</h3><p>{summary.count} 次</p></section><section className={styles.card}><h3>训练时长</h3><p>{minutes(summary.durationMs)}</p></section><section className={styles.card}><h3>各模块完成</h3>{ids.map(id=><p key={id}>{trainingModules[id].title}：{summary.modules[id]} 次</p>)}</section></div><section className={styles.card}><h2>最近训练</h2><SessionList sessions={state.data.slice(0,5)}/><Link className={styles.linkButton} href={runtime.href('/parent/history')}>查看全部记录</Link></section><Link className={styles.linkButton} href={runtime.href('/parent/observation')}>记录家长观察</Link><p>这些记录用于家庭观察，不是医学评估。</p></>;
}
export function Plan({repository:provided}:{repository?:AppRepository}) {
 const runtime = useAppRuntime(); const repository = provided ?? runtime.getRepository();
 const load=useCallback(()=>repository.readSettings(),[repository]); const [state,retry]=useLoad(load); const [edited,setDraft]=useState<AppSettings|null>(null); const [busy,setBusy]=useState(false); const [message,setMessage]=useState('');
 if(state.status!=='ready')return <LoadingError state={state.status} retry={retry}/>;
 const draft=edited ?? state.data;
 function patch(id:ModuleId,update:Partial<AppSettings['modules'][ModuleId]>) {setDraft(d=>({...((d ?? draft)),modules:{...(d ?? draft).modules,[id]:{...(d ?? draft).modules[id],...update}}}));setMessage('');}
 async function save(update:SettingsUpdate) {setBusy(true);setMessage('');try {await repository.updateSettings(update);setMessage('已保存');}catch {setMessage('保存失败，请重试。');}finally{setBusy(false);}}
 return <><h2>训练计划</h2><p>根据孩子的兴趣安排，每个模块可以分别调整。</p><section className={styles.card}><label htmlFor="daily">每日训练时间（分钟）</label><input id="daily" type="number" min="0" step="1" value={draft.dailyMinutes} onChange={e=>setDraft({...draft,dailyMinutes:Number(e.target.value)})}/><div className={styles.actions}><ChildButton loading={busy} onClick={()=>save({dailyMinutes:draft.dailyMinutes})}>保存时间</ChildButton></div></section>{ids.map(id=>{const moduleSettings=draft.modules[id]; return <section className={styles.card} key={id}><h3>{trainingModules[id].title}</h3><label className={styles.check}><input type="checkbox" checked={moduleSettings.enabled} onChange={e=>patch(id,{enabled:e.target.checked})}/>开启此模块</label><div className={styles.formRow}><label htmlFor={`${id}-difficulty`}>建议难度</label><select id={`${id}-difficulty`} value={moduleSettings.difficulty} onChange={e=>patch(id,{difficulty:Number(e.target.value)})}>{[1,2,3,4,5].map(n=><option key={n} value={n}>L{n}</option>)}</select></div><div className={styles.formRow}><label htmlFor={`${id}-mode`}>训练模式</label><select id={`${id}-mode`} value={moduleSettings.mode} onChange={e=>patch(id,{mode:e.target.value==='generalization'?'generalization':'teaching'})}><option value="teaching">教学模式</option><option value="generalization">泛化模式</option></select></div><Themes id={id} selected={moduleSettings.themes} change={themes=>patch(id,{themes})}/><ChildButton loading={busy} onClick={()=>save({modules:{[id]:moduleSettings}})}>保存{trainingModules[id].title}</ChildButton></section>;})}<p role="status">{message}</p></>;
}
function Themes({id,selected,change}:{id:ModuleId;selected:string[];change:(themes:string[])=>void}) {
 const skills = trainingModules[id].skills;
 return <fieldset><legend>训练主题（不选表示全部）</legend>{skills.length===0?<p>当前暂无可选主题</p>:skills.map(skill=><label className={styles.check} key={skill.id}><input type="checkbox" checked={selected.includes(skill.id)} onChange={e=>change(e.target.checked?[...selected,skill.id]:selected.filter(x=>x!==skill.id))}/>{skill.title}</label>)}</fieldset>;
}
export function History({repository:provided}:{repository?:AppRepository}) {
 const runtime = useAppRuntime(); const repository = provided ?? runtime.getRepository();
 const load=useCallback(async()=>{const p=await repository.getOrCreateProfile(); const sessions=await repository.listHistory(p.id); const attempts=await Promise.all(sessions.map(s=>repository.listAttempts(s.id))); return sessions.map((session,i)=>({session,attempts:attempts[i]}));},[repository]); const [state,retry]=useLoad(load);
 if(state.status!=='ready')return <LoadingError state={state.status} retry={retry}/>;
 return <><h2>训练历史</h2>{state.data.length===0?<EmptyState title="还没有训练记录" description="完成训练后，记录会保存在这里。" action={<Link className={styles.linkButton} href={runtime.href('/child')} onClick={exitParent}>去儿童首页</Link>}/>:state.data.map(({session,attempts})=><section className={styles.card} key={session.id}><h3>{trainingModules[session.moduleId].title} · {date(session.startedAt)}</h3><p>训练时长：{minutes(session.activeDurationMs)} · {session.status==='completed'?'已完成':session.status==='in_progress'?'进行中':'已中断'}</p>{attempts.length===0?<p>还没有完成的题目。</p>:attempts.map((a:AttemptRecord)=><article className={styles.record} key={a.id}><strong>题目 {a.exerciseId}</strong><p>完成方式：{a.result ? results[a.result] : '未记录'}</p><p>提示 {a.hintCount} 次 · 重播 {a.replayCount} 次 · {minutes(a.activeDurationMs)}</p></article>)}</section>)}</>;
}
export function Observation({repository:provided}:{repository?:AppRepository}) {
 const runtime = useAppRuntime(); const repository = provided ?? runtime.getRepository();
 const load=useCallback(async()=>{const p=await repository.getOrCreateProfile();return {profile:p,observations:await repository.listObservations(p.id)};},[repository]); const [state,retry]=useLoad(load); const [category,setCategory]=useState('initiative');const [note,setNote]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 if(state.status!=='ready')return <LoadingError state={state.status} retry={retry}/>;
 async function submit(e:FormEvent) {e.preventDefault();if(!note.trim()){setError('请填写具体观察。');return;}setBusy(true);setError('');try{await repository.saveObservation({id:createId(),childId:state.status==='ready'?state.data.profile.id:'',category,note:note.trim(),createdAt:new Date().toISOString()});setNote('');retry();}catch{setError('保存失败，请重试。');}finally{setBusy(false);}}
 return <><h2>家长观察</h2><p>记录生活中的具体情景，仅保存在本设备，不是标准化测评。</p><form className={styles.card} onSubmit={submit}><div className={styles.formRow}><label htmlFor="category">观察场景</label><select id="category" value={category} onChange={e=>setCategory(e.target.value)}>{Object.entries(categories).map(([key,label])=><option value={key} key={key}>{label}</option>)}</select></div><div className={styles.formRow}><label htmlFor="note">具体表现和补充说明</label><textarea id="note" value={note} onChange={e=>setNote(e.target.value)}/></div>{error&&<p role="alert" className={styles.error}>{error}</p>}<ChildButton type="submit" loading={busy}>保存观察</ChildButton></form><h3>观察记录</h3>{state.data.observations.length===0?<EmptyState title="还没有观察记录" description="可以从一次日常交流开始记录。"/>:[...state.data.observations].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).map((o:ParentObservation)=><article className={styles.card} key={o.id}><strong>{categories[o.category]??o.category}</strong><p>{date(o.createdAt)}</p><p>{o.note}</p></article>)}</>;
}
export function Settings({repository:provided}:{repository?:AppRepository}) {
 const clearTrigger = useRef<HTMLButtonElement | null>(null);
 const runtime = useAppRuntime(); const repository = provided ?? runtime.getRepository();
 const load=useCallback(()=>repository.readSettings(),[repository]);const [state,retry]=useLoad(load);const [edited,setDraft]=useState<AppSettings|null>(null);const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');const [confirming,setConfirming]=useState(false);
 if(state.status!=='ready')return <LoadingError state={state.status} retry={retry}/>;
 const draft=edited ?? state.data;
 async function save(){if(!draft)return;setBusy(true);setMessage('');try{const saved=await repository.updateSettings({volume:draft.volume,motionEnabled:draft.motionEnabled,dailyMinutes:draft.dailyMinutes});setDraft(saved);setMessage('设置已保存');}catch{setMessage('保存失败，请重试。');}finally{setBusy(false);}}
 async function download(){setBusy(true);setMessage('');try{const backup=await repository.exportBackup(appVersion);const url=URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}));try{const a=document.createElement('a');a.href=url;a.download=runtime.demo?'language-playground-demo-backup.json':'language-playground-backup.json';document.body.appendChild(a);a.click();a.remove();}finally{setTimeout(()=>URL.revokeObjectURL(url),0);}setMessage('已导出本地数据');}catch{setMessage('导出失败，请重试。');}finally{setBusy(false);}}
 // A full navigation clears all in-memory training state after the database is erased.
 async function clear(){setBusy(true);setMessage('');try{await repository.clearLocalData();exitParent();window.location.assign(runtime.href('/child'));}catch{setMessage('清除失败，请重试。');setBusy(false);}}
 return <><h2>设置</h2><section className={styles.card}><div className={styles.formRow}><label htmlFor="volume">音量：{Math.round(draft.volume*100)}%</label><input id="volume" type="range" min="0" max="1" step="0.05" value={draft.volume} onChange={e=>setDraft({...draft,volume:Number(e.target.value)})}/></div><label className={styles.check}><input type="checkbox" checked={draft.motionEnabled} onChange={e=>setDraft({...draft,motionEnabled:e.target.checked})}/>开启动画</label><div className={styles.formRow}><label htmlFor="settings-daily">每日训练时间（分钟）</label><input id="settings-daily" type="number" min="0" step="1" value={draft.dailyMinutes} onChange={e=>setDraft({...draft,dailyMinutes:Number(e.target.value)})}/></div><ChildButton loading={busy} onClick={save}>保存设置</ChildButton></section><section className={styles.card}><h3>本地数据</h3><p>训练记录和家长观察保存在本设备，不会上传。导出文件包含资料、训练、题目完成记录、观察、奖励和设置，不包含图片或音频。</p><div className={styles.actions}><ChildButton variant="secondary" loading={busy} onClick={download}>导出 JSON</ChildButton><ChildButton variant="secondary" disabled={busy} onClick={event=>{clearTrigger.current=event.currentTarget;setConfirming(true);}}>清除本地数据</ChildButton></div>{confirming&&<div role="group" aria-label="确认清除本地数据"><p>将删除本设备的资料、训练记录、题目完成记录、观察、奖励和设置。此操作无法撤销。</p><div className={styles.actions}><ChildButton loading={busy} onClick={clear}>确认清除</ChildButton><ChildButton variant="secondary" disabled={busy} onClick={()=>{setConfirming(false);clearTrigger.current?.focus();}}>取消</ChildButton></div></div>}</section><p role="status">{message}</p></>;
}
