"use client";
import { useEffect, useState } from 'react';
import { ChildButton } from '@/components/ui';
import { TopicLibrary } from '@/features/child-app/demo-courses';
import { useAppRuntime } from '@/features/child-app/runtime';
import type { Exercise } from '@/types/exercise';

type LoadState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; questions: Exercise[] };

/** Parent-side read-only view of the full topic library, sourced from the official bundle. */
export function TopicLibraryPage(): React.JSX.Element {
 const runtime = useAppRuntime();
 const [state, setState] = useState<LoadState>({ status: 'loading' });
 const [revision, setRevision] = useState(0);
 useEffect(() => {
  let active = true;
  const load = async (): Promise<void> => {
   try {
    const response = await fetch(runtime.contentUrl);
    if (!response.ok) throw new Error('content unavailable');
    const bundle = runtime.parseBundle(await response.json());
    if (active) setState({ status: 'ready', questions: bundle.questions });
   } catch { if (active) setState({ status: 'error' }); }
  };
  void load();
  return () => { active = false; };
 }, [runtime, revision]);
 return <>
  <h2>主题库</h2>
  {state.status === 'loading' && <p role="status">正在加载主题库…</p>}
  {state.status === 'error' && <div role="alert"><p>主题库加载失败，原有训练记录不受影响。</p><ChildButton variant="secondary" onClick={() => { setState({ status: 'loading' }); setRevision(value => value + 1); }}>重新加载</ChildButton></div>}
  {state.status === 'ready' && <TopicLibrary questions={state.questions} />}
  <p>主题内容来自本机正式题库，新增主题由内容工作流回填后会自动出现在这里。</p>
 </>;
}
