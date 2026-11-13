import type { ReactNode } from 'react';
import { DemoNotice, DemoRuntimeProvider } from '@/features/child-app/runtime';
export default function DemoLayout({ children }: { children: ReactNode }): React.JSX.Element {
 return <DemoRuntimeProvider><DemoNotice />{children}</DemoRuntimeProvider>;
}
