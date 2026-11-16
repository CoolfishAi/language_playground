'use client';
import { AppIllustration } from '@/components/illustrations';
import { FigmaDraftArtwork } from '@/components/illustrations/figma-draft';
import { createId } from '@/lib/id';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ActionLink, ChildButton, EmptyState, ResponsiveContainer } from '@/components/ui';
import { trainingModules } from '@/config/training-modules';
import { categoriesOfModule, categoryOfSkill, categoryTitle } from '@/config/topic-categories';
import { effectiveLevel, playableCount, playablePool, skillLevels } from '@/lib/content/playable-pool';
import { useAppRuntime } from './runtime';
import type { ModuleId } from '@/types/exercise';
import { hasCoverage, type LevelQuestion } from './completion';
import { Rabbit } from './rabbit';
import { DemoCourseLinks, type DemoCourse } from './demo-courses';
import styles from './child.module.css';
import moduleStyles from './module.module.css';
type Status = 'loading' | 'empty' | 'error' | 'ready' | 'disabled';
export function ModuleView({ moduleId, status, onRetry, onAbandon, questions = [], resume, preferredLevel, completedRefs = [], demoQuestions = [] }: { moduleId: ModuleId; status: Status; onRetry?: () => void; onAbandon?: () => void; questions?: LevelQuestion[]; resume?: {sessionId:string; exerciseId:string}; preferredLevel?: number; completedRefs?: {id:string;version:number}[]; demoQuestions?: DemoCourse[] }): React.JSX.Element {
 const runtime = useAppRuntime();
 const info = trainingModules[moduleId]; const router = useRouter();
 const [theme, setTheme] = useState(''); const selectedTheme = info.skills.some(skill => skill.id === theme) ? theme : '';
 const [categoryFilter, setCategoryFilter] = useState(''); const [levelFilter, setLevelFilter] = useState(0);
 const moduleCategories = categoriesOfModule(moduleId);
 const poolBySkill = useMemo(() => { const map = new Map<string, LevelQuestion[]>(); for (const question of questions) { const list = map.get(question.skillId); if (list) list.push(question); else map.set(question.skillId, [question]); } return map; }, [questions]);
 const poolLevels = useMemo(() => [...new Set(questions.map(question => question.difficulty))].sort((a, b) => a - b), [questions]);
 const skillPool = (skillId: string): LevelQuestion[] => poolBySkill.get(skillId) ?? [];
 const visibleSkills = info.skills.filter(skill => (!categoryFilter || categoryOfSkill(skill.id) === categoryFilter) && (levelFilter === 0 || skillPool(skill.id).some(question => question.difficulty === levelFilter)));
 const selectSkill = (skillId: string): void => { setTheme(skillId); };
 const startingRef = useRef(false);
 const startGame = (): void => { if (startingRef.current || !startQuestion || startLevel === undefined) return; startingRef.current = true; router.push(runtime.href(`/child/exercise/${encodeURIComponent(startQuestion.id)}?module=${moduleId}&session=${encodeURIComponent(createId())}&new=1&level=${startLevel}${selectedTheme ? `&theme=${encodeURIComponent(selectedTheme)}` : ''}`)); window.setTimeout(() => { startingRef.current = false; }, 1500); };
 const activePool = selectedTheme ? skillPool(selectedTheme) : questions;
 const startLevel = effectiveLevel(activePool, preferredLevel);
 const startQuestion = startLevel === undefined ? undefined : activePool.find(question => question.difficulty === startLevel);
 const startKey = startQuestion?.id ?? ''; useEffect(() => { startingRef.current = false; }, [startKey]);
 const levelFallback = preferredLevel !== undefined && startLevel !== undefined && startLevel !== preferredLevel;
 const progressLabel = hasCoverage(questions, completedRefs, selectedTheme) ? '已完成' : '还没全部玩过';
 return <main><ResponsiveContainer className={styles.shell}><header className={`${styles.header} ${moduleStyles.header}`}><ActionLink href={runtime.href('/child')}>← 返回首页</ActionLink><span className={moduleStyles.brand}>{runtime.designArtwork && <FigmaDraftArtwork name="logo"/>}语言小乐园</span></header>{status==='ready'?<section className={`${styles.hero} ${moduleStyles.hero}`} style={{ background: info.color }}><div>{runtime.designArtwork && <FigmaDraftArtwork name={moduleId} className={moduleStyles.icon} />}<h1>{info.title}</h1><p>{info.description}</p></div><>{runtime.designArtwork ? <FigmaDraftArtwork name="welcome" className={moduleStyles.banner} /> : <Rabbit />}</></section>:<h1 className="sr-only">{info.title}</h1>}{status === 'ready' && questions.length > 0 && <section className={`${styles.level} ${moduleStyles.level}`} aria-label="训练进度"><span>{progressLabel}</span>{levelFallback && <span className={moduleStyles.levelHint}>计划难度 L{preferredLevel} 本次没有内容，已从 L{startLevel} 开始</span>}</section>}{status === 'loading' && <EmptyState variant="page" title="正在准备游戏…" description="准备好后就可以开始。" illustration={runtime.designArtwork?<FigmaDraftArtwork name="preparing" className={moduleStyles.emptyArt}/>:<AppIllustration illustrationId="ui-preparing" decorative className={moduleStyles.emptyArt}/>} action={<ActionLink variant="primary" href={runtime.href('/child')}>返回首页</ActionLink>}/> }{status === 'empty' && <EmptyState variant="page" title="这里的游戏还在准备中" description="当前训练计划暂时没有可玩内容，请家长调整计划后再来。" illustration={runtime.designArtwork ? <FigmaDraftArtwork name="empty" className={moduleStyles.emptyArt}/> : <AppIllustration illustrationId="ui-empty" decorative className={moduleStyles.emptyArt}/>} action={<div className={moduleStyles.stateActions}><ActionLink variant="primary" href={runtime.href('/child')}>返回首页</ActionLink><ActionLink variant="secondary" href={runtime.href('/parent/gate?next=/parent/plan')}>请家长调整计划</ActionLink></div>} />}{status === 'disabled' && <EmptyState variant="page" title="这个游戏暂时休息" description={resume ? '还有一场没玩完的游戏，可以先继续或放弃。' : '可以请家长在训练计划中开启。'} illustration={runtime.designArtwork ? <FigmaDraftArtwork name="mascot" className={moduleStyles.emptyArt}/> : <AppIllustration illustrationId="ui-mascot" decorative className={moduleStyles.emptyArt}/>} action={<div className={moduleStyles.stateActions}>{resume && <ActionLink variant="primary" href={runtime.href(`/child/exercise/${encodeURIComponent(resume.exerciseId)}?module=${moduleId}&session=${encodeURIComponent(resume.sessionId)}`)}>继续上次游戏 →</ActionLink>}{resume && onAbandon && <ChildButton variant="secondary" onClick={onAbandon}>放弃这场游戏</ChildButton>}<ActionLink variant="secondary" href={runtime.href('/child')}>玩其他游戏</ActionLink><ActionLink variant="secondary" href={runtime.href('/parent/gate?next=/parent/plan')}>请家长开启</ActionLink></div>} />}{status === 'error' && <EmptyState variant="page" title="暂时无法加载游戏" description="请检查网络连接后再试一次。" illustration={runtime.designArtwork?<FigmaDraftArtwork name="preparing" className={moduleStyles.emptyArt}/>:<AppIllustration illustrationId="ui-error" decorative className={moduleStyles.emptyArt}/>} action={<div className={moduleStyles.stateActions}><ChildButton variant="primary" onClick={onRetry}>再试一次</ChildButton><ActionLink variant="secondary" href={runtime.href('/child')}>返回首页</ActionLink></div>} />}{status === 'ready' && <>
  <fieldset className={moduleStyles.filters}>
   <legend className="sr-only">筛选主题</legend>
   <div className={moduleStyles.filterGroup}>
    <label className={moduleStyles.filterLabel} htmlFor={`${moduleId}-category-filter`}>主题分类</label>
    <select id={`${moduleId}-category-filter`} className={moduleStyles.filterSelect} value={categoryFilter} onChange={event => setCategoryFilter(event.target.value)}>
     <option value="">全部分类</option>
     {moduleCategories.map(category => <option key={category.id} value={category.id}>{category.title}</option>)}
    </select>
   </div>
   <div className={moduleStyles.filterGroup}>
    <label className={moduleStyles.filterLabel} htmlFor={`${moduleId}-level-filter`}>难度</label>
    <select id={`${moduleId}-level-filter`} className={moduleStyles.filterSelect} value={String(levelFilter)} onChange={event => setLevelFilter(Number(event.target.value))}>
     <option value="0">全部级别</option>
     {poolLevels.map(level => <option key={level} value={String(level)}>L{level}</option>)}
    </select>
   </div>
  </fieldset><p className={moduleStyles.caption} role="status">当前显示 {visibleSkills.length} / {info.skills.length} 个主题</p><div className={moduleStyles.themes}><ChildButton variant={selectedTheme === '' ? 'primary' : 'secondary'} aria-pressed={selectedTheme === ''} onClick={() => setTheme('')}>全部主题</ChildButton></div><div className={moduleStyles.topicCards} role="group" aria-label="主题卡片">{visibleSkills.map(skill => {
   const pool = skillPool(skill.id);
   const levelText = skillLevels(pool, skill.id).map(level => `L${level}`).join('、') || '暂无';
   const cardLevel = effectiveLevel(pool, preferredLevel);
   const count = cardLevel === undefined ? 0 : playableCount(pool, skill.id, cardLevel);
   const selected = selectedTheme === skill.id;
   return <ChildButton key={skill.id} className={moduleStyles.topicCard} variant={selected ? 'primary' : 'secondary'} aria-pressed={selected} aria-label={`${skill.title}，难度${levelText}，本次可玩 ${count} 题`} disabled={count === 0} data-playable-count={count} data-topic-id={skill.id} onClick={() => selectSkill(skill.id)}><span className={moduleStyles.topicCardRow}><span className={moduleStyles.topicCardTitle}>{selected ? '✓ ' : ''}{skill.title}</span><span className={moduleStyles.topicCardBadge}>{levelText}</span></span><span className={moduleStyles.topicCardMeta}>{categoryTitle(categoryOfSkill(skill.id))} · 本次可玩 {count} 题</span></ChildButton>;
  })}</div>{resume && <p className={moduleStyles.resumeNotice}>还有一场游戏没玩完</p>}<div className={moduleStyles.actions}>{resume && <ActionLink href={runtime.href(`/child/exercise/${encodeURIComponent(resume.exerciseId)}?module=${moduleId}&session=${encodeURIComponent(resume.sessionId)}`)} variant="primary">继续上次游戏 →</ActionLink>}{questions.length > 0 && <ChildButton variant={resume ? 'secondary' : 'primary'} disabled={!startQuestion} onClick={startGame}>开始新游戏 →</ChildButton>}</div></>}{runtime.demo && (status === 'ready' || status === 'empty') && <DemoCourseLinks questions={demoQuestions} />}</ResponsiveContainer></main>;
}
export function ModulePage({ moduleId }: { moduleId: ModuleId }): React.JSX.Element {
 const runtime = useAppRuntime();
 const [demoQuestions, setDemoQuestions] = useState<DemoCourse[]>([]);
 const [status, setStatus] = useState<Status>('loading'); const [retry, setRetry] = useState(0); const [questions, setQuestions] = useState<LevelQuestion[]>([]); const [preferredLevel, setPreferredLevel] = useState<number>(); const [completedRefs, setCompletedRefs] = useState<{id:string;version:number}[]>([]); const [resume, setResume] = useState<{sessionId:string;exerciseId:string}>();
 const abandon = (): void => { if (!resume) return; void runtime.getRepository().abandonSession(resume.sessionId).then(() => { setResume(undefined); setRetry(n => n + 1); }).catch(() => {}); };
 useEffect(() => { let active = true; const load = async (): Promise<void> => { try { const repo = runtime.getRepository(); const [response, settings, profile] = await Promise.all([fetch(runtime.contentUrl), repo.readSettings(), repo.getOrCreateProfile()]); if (!response.ok) throw new Error('Content unavailable'); const bundle = runtime.parseBundle(await response.json()); const config = settings.modules[moduleId]; const pool = playablePool(bundle.questions, moduleId, config).map(question => ({ id: question.id, version: question.version, skillId: question.skillId, difficulty: question.difficulty })); const [saved, played] = await Promise.all([repo.findResumableSession(profile.id, moduleId), repo.listPlayedRefs(profile.id, moduleId)]); const canResume = Boolean(saved?.checkpoint && saved.checkpoint.refs.every(ref => bundle.questions.some(q => q.id === ref.id && q.version === ref.version))); if (saved && !canResume) void repo.abandonSession(saved.id).catch(() => {}); if (active) { setDemoQuestions(runtime.demo ? bundle.questions.filter(q => q.moduleId === moduleId) : []); setResume(canResume && saved?.checkpoint ? {sessionId:saved.id,exerciseId:saved.checkpoint.refs[saved.checkpoint.index].id} : undefined); setCompletedRefs(played); setQuestions(pool); setPreferredLevel(config.difficulty); setStatus(!config.enabled ? 'disabled' : pool.length || canResume ? 'ready' : 'empty'); } } catch { if (active) setStatus('error'); } }; void load(); return () => { active = false; }; }, [moduleId, retry, runtime]);
 return <ModuleView moduleId={moduleId} status={status} questions={questions} resume={resume} preferredLevel={preferredLevel} completedRefs={completedRefs} demoQuestions={demoQuestions} onRetry={() => { setStatus('loading'); setRetry(n => n + 1); }} onAbandon={abandon} />;
}
