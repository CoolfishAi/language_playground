import { notFound } from 'next/navigation';
import { ExercisePage } from '@/features/child-app/exercise';
export default async function Page({params, searchParams}: {params:Promise<{exerciseId:string}>;searchParams:Promise<{module?:string;session?:string;theme?:string;new?:string;single?:string;level?:string}>}):Promise<React.JSX.Element> {
 const {exerciseId} = await params; const query = await searchParams; const moduleId = exerciseId === 'listen' || exerciseId === 'speak' || exerciseId === 'story' ? exerciseId : query.module;
 if (moduleId !== 'listen' && moduleId !== 'speak' && moduleId !== 'story') notFound();
 const level = query.level !== undefined && Number.isInteger(Number(query.level)) && Number(query.level) >= 1 && Number(query.level) <= 5 ? Number(query.level) : undefined;
 return <ExercisePage moduleId={moduleId} exerciseId={exerciseId} sessionId={query.session} theme={query.theme} startNew={query.new === '1'} singleExercise={query.single === '1'} level={level} />;
}
