'use client';
import { useState } from 'react';
import Link from '@/components/navigation/link';
import { ActionLink, ResponsiveContainer } from '@/components/ui';
import { focusGameCount, focusGameGroups, focusGameList, focusGameRoutes, type FocusGameGroup } from '@/config/focus-game-catalog';
import { playGameList } from '@/config/play-games';
import { useAppRuntime } from '@/features/child-app/runtime';
import styles from './play.module.css';

type CatalogFilter = FocusGameGroup | 'all';

export function PlayCatalogPage(): React.JSX.Element {
  const runtime = useAppRuntime();
  const [filter, setFilter] = useState<CatalogFilter>('all');
  const games = filter === 'all' ? focusGameList : focusGameList.filter(game => game.group === filter);

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play')}>← 返回玩一玩</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>
    <section className={styles.hero}>
      <div className={styles.heroText}>
        <p className={styles.eyebrow}>不动嘴，也能练专注</p>
        <h1>专注力游戏清单</h1>
        <p>按训练方向看看有哪些小游戏：每项都写了玩法、训练重点、预计时长和适合场景。</p>
      </div>
    </section>
    <section aria-labelledby="playable-games-heading">
      <h2 id="playable-games-heading" className={styles.sectionTitle}>现在就能玩</h2>
      <div className={styles.playableList}>
        {playGameList.map(game => <Link key={game.id} href={runtime.href(`/child/play/${game.id}`)} className={styles.playableLink}>
          <strong>{game.title}</strong>
          <span>{game.focus} · {game.minutes}</span>
          <span aria-hidden="true">开始玩 →</span>
        </Link>)}
      </div>
    </section>
    <section aria-labelledby="focus-catalog-heading">
      <div className={styles.catalogHead}>
        <h2 id="focus-catalog-heading" className={styles.sectionTitle}>全部选题</h2>
        <p className={styles.catalogCount} role="status" aria-live="polite">共 {games.length} 项</p>
      </div>
      <div role="group" aria-label="按训练方向筛选" className={styles.filters}>
        <button type="button" className={styles.filterChip} aria-pressed={filter === 'all'} onClick={() => { setFilter('all'); }}>全部 {focusGameCount()}</button>
        {focusGameGroups.map(group => <button key={group} type="button" className={styles.filterChip} aria-pressed={filter === group} onClick={() => { setFilter(group); }}>{group} {focusGameCount(group)}</button>)}
      </div>
      <ul className={styles.catalogList} aria-label="专注力游戏选题">
        {games.map(game => <li key={game.id} className={styles.catalogCard}>
          <div className={styles.catalogCardHead}>
            <h3>{game.name}</h3>
            <span className={styles.catalogPriority}>{game.priority}</span>
          </div>
          <p className={styles.catalogIntro}>{game.intro}</p>
          <dl className={styles.catalogFacts}>
            <div><dt>训练重点</dt><dd>{game.focus} · {game.secondaryFocus}</dd></div>
            <div><dt>预计时长</dt><dd>{game.duration}</dd></div>
            <div><dt>适合场景</dt><dd>{game.scenario}</dd></div>
          </dl>
          <p className={styles.catalogGroup}>{game.group}</p>
          {focusGameRoutes[game.id] && <Link href={runtime.href(focusGameRoutes[game.id])} className={styles.catalogPlay}>开始玩 →</Link>}
        </li>)}
      </ul>
    </section>
    <p className={styles.note}>清单来自专注力小游戏选题资料：上方三个小游戏和已接入的选题卡片现在就能玩，其余为选题，暂未接入。小游戏不写训练记录，也不增加星星。</p>
  </ResponsiveContainer></main>;
}
