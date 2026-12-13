'use client';
import { notFound, useSearchParams } from 'next/navigation';
import { ExercisePage } from './exercise';

// 静态导出下服务端拿不到查询参数，module/session/theme/new/single/level 一律在客户端读取。
export function ExerciseEntry({ exerciseId }: { exerciseId: string }): React.JSX.Element {
  const query = useSearchParams();
  const moduleId = exerciseId === 'listen' || exerciseId === 'speak' || exerciseId === 'story' ? exerciseId : query.get('module') ?? undefined;
  if (moduleId !== 'listen' && moduleId !== 'speak' && moduleId !== 'story') notFound();
  const levelRaw = query.get('level');
  const level = levelRaw !== null && Number.isInteger(Number(levelRaw)) && Number(levelRaw) >= 1 && Number(levelRaw) <= 5 ? Number(levelRaw) : undefined;
  return <ExercisePage moduleId={moduleId} exerciseId={exerciseId} sessionId={query.get('session') ?? undefined} theme={query.get('theme') ?? undefined} startNew={query.get('new') === '1'} singleExercise={query.get('single') === '1'} level={level} />;
}
