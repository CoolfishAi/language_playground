import Link from '@/components/navigation/link';
import type { Exercise } from '@/types/exercise';

export type DemoCourse = Pick<Exercise, 'id' | 'title' | 'moduleId' | 'difficulty' | 'objective' | 'mode'>;
export function DemoCourseLinks({ questions }: { questions: readonly DemoCourse[] }): React.JSX.Element {
 return <section aria-label="主题演示" className="my-8"><h2 className="text-xl font-bold mb-3">选一个主题试试</h2><p className="mb-4">单独体验一题，按标注级别练习。</p><div className="grid gap-4 sm:grid-cols-2">{questions.map(question => <Link key={question.id} data-demo-exercise={question.id} href={`/demo/child/exercise/${question.id}?module=${question.moduleId}&new=1&single=1`} className="block min-h-12 rounded-2xl bg-white p-5 shadow-sm focus-visible:outline-4 focus-visible:outline-offset-4"><span className="font-bold">L{question.difficulty} · {question.mode === 'generalization' ? '换个场景 · ' : ''}{question.title}</span><p className="mt-2">{question.objective}</p></Link>)}</div></section>;
}
