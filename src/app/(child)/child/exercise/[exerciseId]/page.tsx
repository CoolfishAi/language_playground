import { Suspense } from 'react';
import { ExerciseEntry } from '@/features/child-app/exercise-entry';
import { publishedExerciseIds } from '@/lib/content/published-exercise-ids';

// 静态导出：正式包全部题目 + 三个模块入口都要生成独立 HTML。
export function generateStaticParams(): { exerciseId: string }[] {
  return [...new Set(['listen', 'speak', 'story', ...publishedExerciseIds()])].map(exerciseId => ({ exerciseId }));
}

export default async function Page({ params }: { params: Promise<{ exerciseId: string }> }): Promise<React.JSX.Element> {
  const { exerciseId } = await params;
  return <Suspense fallback={<p>正在加载…</p>}><ExerciseEntry exerciseId={exerciseId} /></Suspense>;
}
