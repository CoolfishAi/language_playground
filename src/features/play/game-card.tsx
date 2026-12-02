'use client';
import Link from '@/components/navigation/link';
import { useAppRuntime } from '@/features/child-app/runtime';
import { playEmojiIcons } from './icons';
import { ShapeGlyph } from './shapes';
import type { PlayableGameCard } from '@/config/play-games';
import styles from './play.module.css';

/** 统一游戏卡片封面：同一布局、同一尺寸，只按玩法换图案。 */
export function GameArt({ art }: { art: PlayableGameCard['art'] }): React.JSX.Element {
  if (art === 'schulte') {
    return <span className={styles.numberArt} aria-hidden="true"><span>3</span><span>1</span><span>2</span><span>4</span></span>;
  }
  if (art === 'find') {
    return <span className={styles.shapeArt} aria-hidden="true"><span className={styles.artChip}><ShapeGlyph shape="circle" size={30} /></span><span className={styles.artChip}><ShapeGlyph shape="star" size={34} /></span><span className={styles.artChip}><ShapeGlyph shape="triangle" size={30} /></span></span>;
  }
  if (art === 'memory') {
    return <span className={styles.cardArt} aria-hidden="true"><span className={styles.miniCard}><span className={styles.emojiPiece}>{playEmojiIcons[0].emoji}</span></span><span className={styles.miniCard}>?</span></span>;
  }
  if (art === 'ice') {
    return <span className={styles.iceArtGrid} aria-hidden="true"><span>4</span><span>1</span><span>6</span><span>3</span><span>9</span><span>2</span></span>;
  }
  if (art === 'reverse') {
    return <span className={styles.numberArt} aria-hidden="true"><span>9</span><span>7</span><span>5</span><span>3</span></span>;
  }
  if (art === 'stroke') {
    return <span className={styles.numberArt} aria-hidden="true"><span>8</span><span>6</span><span>8</span><span>9</span></span>;
  }
  if (art === 'hanzi') {
    return <span className={styles.numberArt} aria-hidden="true"><span>未</span><span>末</span><span>未</span><span>木</span></span>;
  }
  if (art === 'diff') {
    return <span className={styles.numberArt} aria-hidden="true"><span>★</span><span>☆</span><span>★</span><span>☆</span></span>;
  }
  if (art === 'traffic') {
    return <span className={styles.trafficArt} aria-hidden="true"><span data-lamp="red" /><span data-lamp="amber" /><span data-lamp="green" /></span>;
  }
  if (art === 'brake') {
    return <span className={styles.brakeArt} aria-hidden="true"><span className={styles.brakeCar} /><span className={styles.brakeX}>✕</span></span>;
  }
  if (art === 'firefly') {
    return <span className={styles.fireflyArt} aria-hidden="true"><span className={styles.fireflyDot} /><span className={styles.fireflyDot} /><span className={styles.fireflyDotHalo} /><span className={styles.fireflyDot} /></span>;
  }
  if (art === 'classroom') {
    return <span className={styles.classroomArt} aria-hidden="true"><span className={styles.classroomTarget}>8</span><span className={styles.classroomNoise}>6</span><span className={styles.classroomNoise}>9</span><span className={styles.classroomNoise}>3</span></span>;
  }
  if (art === 'ball') {
    return <span className={styles.ballArt} aria-hidden="true"><span className={styles.ballDot} /><span className={styles.ballPaddle} /></span>;
  }
  if (art === 'matrix') {
    return <span className={styles.matrixArt} aria-hidden="true">
      <span /><span data-lit="true" /><span />
      <span data-lit="true" /><span /><span />
      <span /><span /><span data-lit="true" />
    </span>;
  }
  if (art === 'lotus') {
    return <span className={styles.lotusArt} aria-hidden="true">
      <span data-lotus="lit" /><span /><span data-lotus="lit" /><span />
    </span>;
  }
  return <span className={styles.fadeArtRow} aria-hidden="true"><span className={styles.fadeArtTile} data-fade="full">1</span><span className={styles.fadeArtTile} data-fade="half">2</span><span className={styles.fadeArtTile} data-fade="gone">3</span></span>;
}

/** 已完成游戏的统一卡片：封面、标题、一句话玩法、训练重点与时长、开始按钮全部同构。 */
export function PlayGameCardView({ game }: { game: PlayableGameCard }): React.JSX.Element {
  const runtime = useAppRuntime();
  return <Link href={runtime.href(game.route)} className={styles.gameCard} style={{ background: game.color }}>
    <span className={styles.gameArt}><GameArt art={game.art} /></span>
    <span className={styles.gameBody}>
      <strong>{game.title}</strong>
      <span className={styles.gameTagline}>{game.tagline}</span>
      <span className={styles.gameMeta}>{game.focus} · {game.minutes}</span>
    </span>
    <span className={styles.gameEnter}>开始玩 →</span>
  </Link>;
}
