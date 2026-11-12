import { Suspense, type ReactNode } from 'react';
import { ParentShell } from '@/features/parent/shell';
export default function Layout({children}:{children:ReactNode}) {return <Suspense fallback={<p>正在加载…</p>}><ParentShell>{children}</ParentShell></Suspense>;}
