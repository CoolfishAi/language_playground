"use client";
import { useEffect, useState } from 'react';
import { ChildButton } from '@/components/ui';
import { TopicLibrary } from '@/features/child-app/demo-courses';
import { useAppRuntime } from '@/features/child-app/runtime';
import type { Exercise } from '@/types/exercise';
import type { TopicPlan, TopicModuleId, TopicDifficulty } from '@/lib/content/topics';

type LoadState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; questions: Exercise[]; plans: Partial<Record<TopicModuleId, TopicPlan>> };

/** Parent-side read-only view of the full topic library, sourced from the official bundle and keyed to the current training plan. */
export function TopicLibraryPage(): React.JSX.Element {
 const runtime = useAppRuntime();
 const [state, setState] = useState<LoadState>({ status: 'loading' });
 const [revision, setRevision] = useState(0);
 useEffect(() => {
  let active = true;
  const load = async (): Promise<void> => {
   try {
    const repo = runtime.getRepository();
    const [response, settings] = await Promise.all([fetch(runtime.contentUrl), repo.readSettings()]);
    if (!response.ok) throw new Error('content unavailable');
    const bundle = runtime.parseBundle(await response.json());
    const toPlan = (moduleId: TopicModuleId): TopicPlan => {
      const config = settings.modules[moduleId];
      return { moduleId, enabled: config.enabled, difficulty: config.difficulty as TopicDifficulty, mode: config.mode, themes: config.themes };
    };
    const plans: Partial<Record<TopicModuleId, TopicPlan>> = { listen: toPlan('listen'), speak: toPlan('speak'), story: toPlan('story') };
    if (active) setState({ status: 'ready', questions: bundle.questions, plans });
   } catch { if (active) setState({ status: 'error' }); }
  };
  void load();
  return () => { active = false; };
 }, [runtime, revision]);
 return <>
  <h2>主题库</h2>
  {state.status === 'loading' && <p role="status">正在加载主题库…</p>}
  {state.status === 'error' && <div role="alert"><p>主题库加载失败，原有训练记录不受影响。</p><ChildButton variant="secondary" onClick={() => { setState({ status: 'loading' }); setRevision(value => value + 1); }}>重新加载</ChildButton></div>}
  {state.status === 'ready' && <TopicLibrary questions={state.questions} plans={state.plans} />}
  <p>主题内容来自本机正式题库，可玩状态跟随训练计划变化；新增主题由内容工作流回填后会自动出现在这里。</p>
 </>;
}
