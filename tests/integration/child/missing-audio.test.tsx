import 'fake-indexeddb/auto';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ExercisePage } from '@/features/child-app/exercise';
import { getBrowserRepository } from '@/lib/db';
import { collectReferences } from '@/lib/content/assets';
import { exerciseSchema } from '@/lib/content/schema';
import questions from '../../../content/question-bank/listen.json';

vi.mock('next/navigation', () => { const router = {push:vi.fn(), replace:vi.fn()}; return {useRouter: () => router}; });
vi.mock('@/lib/audio', async importOriginal => ({ ...(await importOriginal<typeof import('@/lib/audio')>()), audioSources: () => ({}) }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('题干音频缺失时禁止反复重听，仍可作答或跳过', async () => {
 const repo = getBrowserRepository(); await repo.clearLocalData();
 const q = exerciseSchema.parse({...questions[0], status:'published', review:{reviewedAt:'2026-01-01T00:00:00Z', reviewer:'测试'}});
 const images:Record<string,unknown> = {}; const audio:Record<string,unknown> = {};
 for (const ref of collectReferences(q)) {
  if (ref.kind === 'images') images[ref.key] = {src:'/test.svg',version:1,status:'published',alt:'测试',width:100,height:100};
  if (ref.kind === 'audio') audio[ref.key] = {src:'/test.mp3',version:1,status:'published',text:'测试',locale:'zh-CN',voiceId:'fixture',provider:'fixture',durationMs:100,contentHash:'fixture'};
 }
 audio['common.encourage.v1'] = {src:'/test.mp3',version:1,status:'published',text:'测试',locale:'zh-CN',voiceId:'fixture',provider:'fixture',durationMs:100,contentHash:'fixture'};
 vi.stubGlobal('fetch',vi.fn(async () => ({ok:true,json:async () => ({version:1,questions:[q],manifest:{version:1,images,audio,animations:{}}})})));
 render(<ExercisePage moduleId="listen" />);
 fireEvent.click(await screen.findByRole('button',{name:'播放音频'}));
 expect(await screen.findByText('请大人读题，或跳过本题。')).toBeInTheDocument();
 expect(screen.getByRole('button',{name:'音频资源缺失'})).toBeDisabled();
 expect(screen.getByRole('button',{name:'重听'})).toBeDisabled();
 expect(screen.getByRole('button',{name:'小猫'})).toBeEnabled();
 expect(screen.getByRole('button',{name:'跳过'})).toBeEnabled();
});
