'use client';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ResultPage } from '@/features/child-app/result';

function SessionEntry(): React.JSX.Element {
  const query = useSearchParams();
  return <ResultPage sessionId={query.get('session') ?? ''} />;
}

export default function Page(): React.JSX.Element {
  return <Suspense fallback={<p>正在加载…</p>}><SessionEntry /></Suspense>;
}
