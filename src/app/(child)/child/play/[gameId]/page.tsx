import { notFound } from 'next/navigation';
import { isPlayGameId } from '@/config/play-games';
import { PlayGamePage } from '@/features/play/play-page';
export default async function Page({ params }: { params: Promise<{ gameId: string }> }): Promise<React.JSX.Element> {
  const { gameId } = await params;
  if (!isPlayGameId(gameId)) notFound();
  return <PlayGamePage gameId={gameId} />;
}
