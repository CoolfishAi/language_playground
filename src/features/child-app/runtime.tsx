'use client';
import { createContext, useContext, type ReactNode } from 'react';
import Link from '@/components/navigation/link';
import { getBrowserRepository, type AppRepository } from '@/lib/db';
import { parsePublishedBundle, type PublishedBundle } from '@/lib/content/published-bundle';
import { parseDemoBundle } from '@/lib/content/demo-bundle';
import { mapBundleAssetPaths } from '@/lib/content/runtime-assets';

interface AppRuntime {
  demo: boolean;
  designArtwork: boolean;
  contentUrl: string;
  href(path: string): string;
  getRepository(): AppRepository;
  parseBundle(input: unknown): PublishedBundle;
}
// 静态托管（GitHub Pages）部署在子路径时，内容包路径需要带 basePath 前缀。
const publicBasePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const published: AppRuntime = { demo: false, designArtwork: true, contentUrl: `${publicBasePath}/content/published.json`, href: path => path, getRepository: () => getBrowserRepository(), parseBundle: input => mapBundleAssetPaths(parsePublishedBundle(input)) };
const draftDemo: AppRuntime = { demo: true, designArtwork: true, contentUrl: `${publicBasePath}/content/demo.json`, href: path => `/demo${path}`, getRepository: () => getBrowserRepository('demo'), parseBundle: input => mapBundleAssetPaths(parseDemoBundle(input)) };
const RuntimeContext = createContext<AppRuntime>(published);
export function useAppRuntime(): AppRuntime { return useContext(RuntimeContext); }
export function DemoRuntimeProvider({ children }: { children: ReactNode }): React.JSX.Element { return <RuntimeContext.Provider value={draftDemo}>{children}</RuntimeContext.Provider>; }
export function DemoNotice(): React.JSX.Element {
 return <aside className="bg-amber-50 border-b border-amber-200 px-4 py-3 text-sm text-slate-700"><div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2"><span><strong>草稿演示</strong> · 候选语音可点击试听，待人工听检 · 演示记录单独保存</span><nav className="flex gap-4"><Link className="inline-flex min-h-12 items-center underline" href="/demo/library">人物 UI 库</Link><Link className="inline-flex min-h-12 items-center underline" href="/child">返回正式入口</Link></nav></div></aside>;
}
