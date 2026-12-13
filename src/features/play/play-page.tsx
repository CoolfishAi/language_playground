'use client';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { ActionGroup, ActionLink, ChildButton, ResponsiveContainer } from '@/components/ui';
import { playGameCategories, playGames, playableGameCards, type PlayGameId } from '@/config/play-games';
import { useAppRuntime } from '@/features/child-app/runtime';
import { Rabbit } from '@/features/child-app/rabbit';
import { formatDuration, type PlaySummary } from './logic';
import { PlayGameCardView } from './game-card';
import styles from './play.module.css';

function GameLoading(): React.JSX.Element {
  return <section className={styles.boardCard} aria-busy="true"><p className={styles.status} role="status">正在准备游戏…</p></section>;
}

// 游戏棋盘是随机生成的，只在浏览器挂载，避免服务端与客户端首屏不一致。
const SchulteGame = dynamic(() => import('./schulte').then(module => module.SchulteGame), { ssr: false, loading: GameLoading });
const FindGame = dynamic(() => import('./find').then(module => module.FindGame), { ssr: false, loading: GameLoading });
const MemoryGame = dynamic(() => import('./memory').then(module => module.MemoryGame), { ssr: false, loading: GameLoading });

export function PlayHub(): React.JSX.Element {
  const runtime = useAppRuntime();
  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child')}>← 返回首页</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>
    <section className={styles.hero}>
      <div className={styles.heroText}>
        <p className={styles.eyebrow}>不动嘴，也能练专注</p>
        <h1>玩一玩</h1>
        <p>{playableGameCards.length} 个专注力小游戏，按训练本领分成 {playGameCategories.length} 栏，单局一两分钟到五分钟。不用答题，也不影响训练进度。</p>
      </div>
      {runtime.designArtwork && <div className={styles.heroArt} aria-hidden="true"><Rabbit /></div>}
    </section>
    <nav aria-label="游戏分类速览" className={styles.categoryNav}>
      {playGameCategories.map(category => <a key={category.id} href={`#${category.id}`} className={styles.categoryNavLink}>{category.title}</a>)}
    </nav>
    {playGameCategories.map(category => <section key={category.id} id={category.id} data-play-category={category.id} aria-labelledby={`${category.id}-heading`} className={styles.categorySection}>
      <div className={styles.categoryHead}>
        <h2 id={`${category.id}-heading`} className={styles.categoryTitle}>{category.title}</h2>
        <span className={styles.categoryCount}>{category.cards.length} 个小游戏</span>
      </div>
      <p className={styles.categoryDesc}>{category.description}</p>
      <div className={styles.cards}>
        {category.cards.map(game => <PlayGameCardView key={game.id} game={game} />)}
      </div>
    </section>)}
    <section aria-labelledby="play-catalog-entry-heading" className={styles.catalogEntry}>
      <div>
        <h2 id="play-catalog-entry-heading">专注力游戏清单</h2>
        <p>30 项选题按训练方向整理，含训练重点、预计时长和适合场景，挑一个再玩。</p>
      </div>
      <ActionLink href={runtime.href('/child/play/games')} variant="primary">查看清单 →</ActionLink>
    </section>
    <p className={styles.note}>家长可以陪着一起玩：小游戏不记星星，也不写训练记录，孩子想停下来随时可以停。</p>
  </ResponsiveContainer></main>;
}

function PlayResult({ gameId, summary, onRestart }: { gameId: PlayGameId; summary: PlaySummary; onRestart: () => void }): React.JSX.Element {
  const runtime = useAppRuntime();
  const game = playGames[gameId];
  return <section className={styles.resultCard} aria-label={`${game.title}完成结果`}>
    <p className={styles.resultEyebrow}>芽芽为你鼓掌</p>
    <h1>全部完成！</h1>
    <p className={styles.resultLead}>{game.title}的 {summary.rounds} 关都完成了。</p>
    <dl className={styles.resultStats}>
      <div><dt>用时</dt><dd>{formatDuration(summary.elapsedMs)}</dd></div>
      <div><dt>点错</dt><dd>{summary.misses} 次</dd></div>
      <div><dt>关卡</dt><dd>{summary.rounds} 关</dd></div>
    </dl>
    <p className={styles.resultTip}>点错不要紧，能专心看完整个格子，就是今天的专注力练习。</p>
    <ActionGroup className={styles.resultActions}>
      <ChildButton variant="primary" onClick={onRestart}>再玩一次</ChildButton>
      <ActionLink href={runtime.href('/child/play')} variant="secondary">换一个游戏</ActionLink>
      <ActionLink href={runtime.href('/child')} variant="tertiary">回儿童首页</ActionLink>
    </ActionGroup>
  </section>;
}

export function PlayGamePage({ gameId }: { gameId: PlayGameId }): React.JSX.Element {
  const runtime = useAppRuntime();
  const game = playGames[gameId];
  const [summary, setSummary] = useState<PlaySummary | null>(null);
  const [restartKey, setRestartKey] = useState(0);
  const [motionEnabled, setMotionEnabled] = useState(true);
  useEffect(() => {
    let active = true;
    void runtime.getRepository().readSettings().then(settings => { if (active) setMotionEnabled(settings.motionEnabled); }).catch(() => {});
    return () => { active = false; };
  }, [runtime]);
  const restart = (): void => { setSummary(null); setRestartKey(key => key + 1); };

  return <main><ResponsiveContainer className={styles.shell}>
    <header className={styles.header}>
      <ActionLink href={runtime.href('/child/play')}>← 返回玩一玩</ActionLink>
      <span className={styles.brand}>语言小乐园</span>
    </header>
    {summary
      ? <PlayResult gameId={gameId} summary={summary} onRestart={restart} />
      : <>
        <section className={styles.gameHero} style={{ background: game.color }}>
          <div><p className={styles.eyebrow}>{game.focus}</p><h1>{game.title}</h1><p>{game.tagline}</p></div>
          <p className={styles.duration}>{game.minutes}</p>
        </section>
        <section className={styles.rulesCard} aria-labelledby="play-rules">
          <h2 id="play-rules">怎么玩</h2>
          <ol>{game.rules.map(rule => <li key={rule}>{rule}</li>)}</ol>
        </section>
        {gameId === 'schulte' && <SchulteGame key={restartKey} onDone={setSummary} />}
        {gameId === 'find' && <FindGame key={restartKey} onDone={setSummary} />}
        {gameId === 'memory' && <MemoryGame key={restartKey} onDone={setSummary} motionEnabled={motionEnabled} />}
        <ActionGroup className={styles.footerActions}>
          <ChildButton variant="secondary" onClick={restart}>重新开始</ChildButton>
          <ActionLink href={runtime.href('/child/play')}>换一个游戏</ActionLink>
        </ActionGroup>
      </>}
  </ResponsiveContainer></main>;
}
