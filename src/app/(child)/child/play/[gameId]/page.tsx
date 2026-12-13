import { notFound } from 'next/navigation';
import { isPlayGameId, playGameIds } from '@/config/play-games';
import { PlayGamePage } from '@/features/play/play-page';

// 静态导出：三个基础小游戏生成独立 HTML；a1–f4 选题有各自的静态路由目录，不在此枚举。
export function generateStaticParams(): { gameId: string }[] {
  return playGameIds.map(gameId => ({ gameId }));
}

export default async function Page({ params }: { params: Promise<{ gameId: string }> }): Promise<React.JSX.Element> {
  const { gameId } = await params;
  if (!isPlayGameId(gameId)) notFound();
  return <PlayGamePage gameId={gameId} />;
}
