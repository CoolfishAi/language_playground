'use client';
import Link from '@/components/navigation/link';
import { ChildButton } from '@/components/ui';
import type { Exercise } from '@/types/exercise';
import { topicCatalog } from '@/config/topic-categories';
import { buildTopicLibrary, availabilityForPlans, filterTopicLibrary, modeTitles, moduleTitles, statusTitles, type TopicDifficulty, type TopicFilter, type TopicModuleId, type TopicMode, type TopicPlan } from '@/lib/content/topics';
import { useMemo, useState } from 'react';
import styles from './topic-library.module.css';

export type DemoCourse = Pick<Exercise, 'id' | 'title' | 'moduleId' | 'difficulty' | 'objective' | 'mode'>;

/** Historical single-exercise preview links; kept for the illustration library view. */
export function DemoCourseLinks({ questions }: { questions: readonly DemoCourse[] }): React.JSX.Element {
 return <section aria-label="主题演示" className="my-8"><h2 className="text-xl font-bold mb-3">选一个主题试试</h2><p className="mb-4">单独体验一题，按标注级别练习。</p><div className="grid gap-4 sm:grid-cols-2">{questions.map(question => <Link key={question.id} data-demo-exercise={question.id} href={`/demo/child/exercise/${question.id}?module=${question.moduleId}&new=1&single=1`} className="block min-h-12 rounded-2xl bg-white p-5 shadow-sm focus-visible:outline-4 focus-visible:outline-offset-4"><span className="font-bold">L{question.difficulty} · {question.mode === 'generalization' ? '换个场景 · ' : ''}{question.title}</span><p className="mt-2">{question.objective}</p></Link>)}</div></section>;
}

const modules: TopicModuleId[] = ['listen', 'speak', 'story'];
const levels: TopicDifficulty[] = [1, 2, 3, 4, 5];
const modes: TopicMode[] = ['teaching', 'generalization'];
const availabilityTitles: Record<string, string> = { available: '当前计划可玩', other_level: '当前难度不可玩', filtered_out: '当前计划未启用', paused: '模块暂时休息' };

function FilterRow({ label, allLabel, value, options, onSelect }: { label: string; allLabel: string; value: string; options: { value: string; label: string; count: number }[]; onSelect: (value: string) => void }): React.JSX.Element {
 return <fieldset className={styles.filterGroup}><legend>{label}</legend><div className={styles.filterButtons}>
  {[{ value: '', label: allLabel, count: options.reduce((total, option) => total + option.count, 0) }, ...options].map(option => <ChildButton key={option.value || 'all'} size="compact" variant={value === option.value ? 'primary' : 'secondary'} aria-pressed={value === option.value} onClick={() => onSelect(option.value)}>{option.label}<span className={styles.count} aria-hidden="true">{option.count}</span></ChildButton>)}
 </div></fieldset>;
}

/** Full topic library: all entries by default, with category and difficulty filters. `plans` keys availability to each module's parent plan. */
export function TopicLibrary({ questions, plans, title = '主题库', description = '全量展示正式内容中的主题，可按模块、主题分类、难度和模式筛选。' }: { questions: readonly Exercise[]; plans?: Partial<Record<TopicModuleId, TopicPlan>>; title?: string; description?: string }): React.JSX.Element {
 const [filters, setFilters] = useState<TopicFilter>({});
 const entries = useMemo(() => {
  const built = buildTopicLibrary(topicCatalog, questions);
  return plans ? built.map((entry, index) => ({ ...entry, availability: availabilityForPlans(questions[index], plans) })) : built;
 }, [questions, plans]);
 const view = useMemo(() => filterTopicLibrary(entries, filters), [entries, filters]);
 const categories = useMemo(() => topicCatalog.categories.filter(category => topicCatalog.skills.some(skill => skill.categoryId === category.id && (!filters.moduleId || skill.moduleId === filters.moduleId))), [filters.moduleId]);
 const patch = (next: Partial<TopicFilter>): void => setFilters(current => ({ ...current, ...next }));
 const clear = (): void => setFilters({});
 const hasFilters = Object.values(filters).some(value => value !== undefined && value !== '');
 return <section className={styles.library} aria-label={title}>
  <h2>{title}</h2><p className={styles.intro}>{description}</p>
  <div className={styles.filters}>
   <FilterRow label="训练模块" allLabel="全部模块" value={filters.moduleId ?? ''} options={modules.map(id => ({ value: id, label: moduleTitles[id], count: view.summary.byModule[id] ?? 0 }))} onSelect={value => patch({ moduleId: value ? value as TopicModuleId : undefined, categoryId: undefined })} />
   <FilterRow label="主题分类" allLabel="全部分类" value={filters.categoryId ?? ''} options={categories.map(category => ({ value: category.id, label: category.title, count: view.summary.byCategory[category.id] ?? 0 }))} onSelect={value => patch({ categoryId: value || undefined })} />
   <FilterRow label="难度" allLabel="全部级别" value={filters.difficulty === undefined ? '' : `L${filters.difficulty}`} options={levels.map(level => ({ value: `L${level}`, label: `L${level}`, count: view.summary.byDifficulty[`L${level}`] ?? 0 }))} onSelect={value => patch({ difficulty: value ? Number(value.slice(1)) as TopicDifficulty : undefined })} />
   <FilterRow label="训练模式" allLabel="全部模式" value={filters.mode ?? ''} options={modes.map(mode => ({ value: mode, label: modeTitles[mode], count: view.summary.byMode[mode] ?? 0 }))} onSelect={value => patch({ mode: value ? value as TopicMode : undefined })} />
  </div>
  <p className={styles.summary} role="status">共 {view.total} 个主题 · 当前显示 {view.matched} 个</p>
  {view.matched === 0 ? <div className={styles.empty}><h3>没有符合条件的主题</h3><p>可以放宽筛选条件，查看全部主题。</p><div className={styles.emptyActions}><ChildButton variant="secondary" onClick={clear} disabled={!hasFilters}>清除筛选</ChildButton></div></div> : <div className={styles.list} data-topic-count={view.matched}>
   {view.entries.map(entry => <article key={entry.id} className={styles.card} data-topic-id={entry.id} data-topic-category={entry.categoryId} data-topic-difficulty={`L${entry.difficulty}`}>
    <header className={styles.cardHeader}><h3>{entry.title}</h3><span className={styles.cardId}>{entry.id} · v{entry.version}</span></header>
    <dl className={styles.fields}>
     <div><dt>训练模块</dt><dd>{entry.moduleTitle}</dd></div>
     <div><dt>主题分类</dt><dd>{entry.categoryTitle}</dd></div>
     <div><dt>技能主题</dt><dd>{entry.skillTitle}</dd></div>
     <div><dt>难度</dt><dd>L{entry.difficulty}</dd></div>
     <div><dt>训练模式</dt><dd>{modeTitles[entry.mode]}</dd></div>
     <div><dt>题型</dt><dd>{entry.type}</dd></div>
     <div><dt>内容状态</dt><dd>{statusTitles[entry.status]}</dd></div>
     <div><dt>素材引用</dt><dd>{entry.imageCount} 张图 · {entry.audioCount} 段语音</dd></div>
    </dl>
    <p className={styles.objective}>{entry.objective}</p>
    <p className={styles.availability}>可玩状态：{availabilityTitles[entry.availability]}</p>
   </article>)}
  </div>}
  {hasFilters && view.matched > 0 && <div className={styles.emptyActions}><ChildButton variant="secondary" onClick={clear}>清除筛选</ChildButton></div>}
 </section>;
}
