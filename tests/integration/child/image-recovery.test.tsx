import 'fake-indexeddb/auto';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ExercisePage } from '@/features/child-app/exercise';
import { getBrowserRepository } from '@/lib/db';
import { collectReferences } from '@/lib/content/assets';
import { exerciseSchema } from '@/lib/content/schema';
import questions from '../../../content/question-bank/listen.json';

vi.mock('next/navigation', () => { const router = {push: vi.fn(), replace: vi.fn()}; return {useRouter: () => router}; });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('教学图片失败时阻止作答，重试加载成功后恢复，并保留跳过入口', async () => {
 const repo = getBrowserRepository(); await repo.clearLocalData();
 const q = exerciseSchema.parse({...questions[0], status:'published', review:{reviewedAt:'2026-01-01T00:00:00Z',reviewer:'测试夹具'}});
 const images: Record<string,unknown> = {}; const audio: Record<string,unknown> = {};
 for (const ref of collectReferences(q)) {
  if (ref.kind === 'images') images[ref.key] = {src:'/test.svg',version:1,status:'published',alt:'测试图片',width:100,height:100};
  if (ref.kind === 'audio') audio[ref.key] = {src:'/test.mp3',version:1,status:'published',text:'测试',locale:'zh-CN',voiceId:'fixture',provider:'fixture',durationMs:100,contentHash:'fixture'};
 }
 audio['common.encourage.v1'] = {src:'/test.mp3',version:1,status:'published',text:'太棒啦！',locale:'zh-CN',voiceId:'fixture',provider:'fixture',durationMs:300,contentHash:'fixture'};
 vi.stubGlobal('fetch', vi.fn(async () => ({ok:true,json:async () => ({version:1,questions:[q],manifest:{version:1,images,audio,animations:{}}})})));
 render(<ExercisePage moduleId="listen" />);
 const choice = await screen.findByRole('button', {name:'小猫'});
 const picture = screen.getByRole('img', {name:'小猫'});
 const otherPicture = screen.getByRole('img', {name:'小狗'});
 fireEvent.error(picture);
 fireEvent.error(otherPicture);
 expect(await screen.findByText('图片暂时没显示，图片加载后再作答。')).toBeInTheDocument();
 expect(choice).toBeDisabled();
 expect(screen.getByRole('button', {name:'跳过'})).toBeEnabled();
 fireEvent.click(screen.getByRole('button', {name:'重新加载图片'}));
 expect(choice).toBeDisabled();
 fireEvent.load(picture);
 expect(choice).toBeDisabled();
 fireEvent.load(otherPicture);
 await waitFor(() => expect(choice).toBeEnabled());
 expect(screen.queryByText('图片暂时没显示，图片加载后再作答。')).not.toBeInTheDocument();
 fireEvent.error(picture);
 fireEvent.click(screen.getByRole('button', {name:'跳过'}));
 await waitFor(() => expect(screen.getByRole('button', {name:'完成'})).toBeEnabled());
});
