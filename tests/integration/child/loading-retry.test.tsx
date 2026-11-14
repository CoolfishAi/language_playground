import 'fake-indexeddb/auto';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ExercisePage } from '@/features/child-app/exercise';
import { getBrowserRepository } from '@/lib/db';
import { collectReferences } from '@/lib/content/assets';
import { exerciseSchema } from '@/lib/content/schema';
import questions from '../../../content/question-bank/listen.json';

vi.mock('next/navigation', () => { const router = { push: vi.fn(), replace: vi.fn() }; return { useRouter: () => router }; });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it('题库加载失败可在原页重试并恢复已有场次', async () => {
 const repo = getBrowserRepository(); await repo.clearLocalData();
 const q = exerciseSchema.parse({ ...questions[0], status:'published', review:{ reviewedAt:'2026-01-01T00:00:00Z', reviewer:'测试夹具' } });
 const images: Record<string, unknown> = {}; const audio: Record<string, unknown> = {};
 for (const ref of collectReferences(q)) {
  if (ref.kind === 'images') images[ref.key] = { src:'/test.svg',version:1,status:'published',alt:'测试图片',width:100,height:100 };
  if (ref.kind === 'audio') audio[ref.key] = { src:'/test.mp3',version:1,status:'published',text:'测试',locale:'zh-CN',voiceId:'fixture',provider:'fixture',durationMs:100,contentHash:'fixture' };
 }
 audio['common.encourage.v1'] = {src:'/test.mp3',version:1,status:'published',text:'太棒啦！',locale:'zh-CN',voiceId:'fixture',provider:'fixture',durationMs:300,contentHash:'fixture'};
 const response = {ok:true,json:async () => ({version:1,questions:[q],manifest:{version:1,images,audio,animations:{}}})};
 const fetcher = vi.fn().mockResolvedValueOnce(response).mockRejectedValueOnce(new Error('offline')).mockResolvedValue(response);
 vi.stubGlobal('fetch', fetcher);
 const first = render(<ExercisePage moduleId="listen" />);
 await screen.findByText(q.prompt.text);
 fireEvent.click(screen.getByRole('button', {name:'提示'}));
 const profile = await repo.getOrCreateProfile();
 await waitFor(async () => expect((await repo.findResumableSession(profile.id, 'listen'))?.checkpoint?.attempt?.hintCount).toBe(1));
 const saved = await repo.findResumableSession(profile.id, 'listen');
 if (!saved) throw new Error('Expected saved session');
 first.unmount();
 render(<ExercisePage moduleId="listen" sessionId={saved.id} />);
 expect(await screen.findByRole('heading',{name:'暂时无法加载游戏'})).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button', { name:'再试一次' }));
 expect(await screen.findByText(q.prompt.text)).toBeInTheDocument();
 expect(await screen.findByLabelText('小提示')).toBeInTheDocument();
 expect((await repo.getSession(saved.id))?.checkpoint?.attempt?.hintCount).toBe(1);
 expect(fetcher).toHaveBeenCalledTimes(3);
 expect(screen.queryByRole('heading',{name:'暂时无法加载游戏'})).not.toBeInTheDocument();
});

it('成功加载但没有匹配题目时不显示无意义的重试', async () => {
 const repo = getBrowserRepository(); await repo.clearLocalData();
 vi.stubGlobal('fetch', vi.fn(async () => ({ok:true,json:async () => ({version:1,questions:[],manifest:{version:1,images:{},audio:{},animations:{}}})})));
 render(<ExercisePage moduleId="listen" />);
 expect(await screen.findByText('暂时没有可以继续的游戏')).toBeInTheDocument();
 expect(screen.queryByRole('button', {name:'再试一次'})).not.toBeInTheDocument();
});

it('页面恢复读取失败后重试读取，不用保存代替状态同步', async () => {
 const repo = getBrowserRepository(); await repo.clearLocalData();
 const q = exerciseSchema.parse({ ...questions[0], status:'published', review:{ reviewedAt:'2026-01-01T00:00:00Z', reviewer:'测试夹具' } });
 const images: Record<string, unknown> = {}; const audio: Record<string, unknown> = {};
 for (const ref of collectReferences(q)) {
  if (ref.kind === 'images') images[ref.key] = { src:'/test.svg',version:1,status:'published',alt:'测试图片',width:100,height:100 };
  if (ref.kind === 'audio') audio[ref.key] = { src:'/test.mp3',version:1,status:'published',text:'测试',locale:'zh-CN',voiceId:'fixture',provider:'fixture',durationMs:100,contentHash:'fixture' };
 }
 audio['common.encourage.v1'] = {src:'/test.mp3',version:1,status:'published',text:'太棒啦！',locale:'zh-CN',voiceId:'fixture',provider:'fixture',durationMs:300,contentHash:'fixture'};
 vi.stubGlobal('fetch', vi.fn(async () => ({ok:true,json:async () => ({version:1,questions:[q],manifest:{version:1,images,audio,animations:{}}})})));
 render(<ExercisePage moduleId="listen" />);
 await screen.findByRole('heading', {name:q.prompt.text});
 const read = vi.spyOn(repo, 'getSession').mockRejectedValueOnce(new Error('temporary read failure')).mockRejectedValueOnce(new Error('still unavailable'));
 window.dispatchEvent(new Event('pageshow'));
 expect(await screen.findByText('暂时无法读取训练进度，请再试一次。')).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button', {name:'重新读取'}));
 await waitFor(() => expect(read).toHaveBeenCalledTimes(2));
 await waitFor(() => expect(screen.getByRole('button', {name:'重新读取'})).toBeEnabled());
 expect(screen.getByText('暂时无法读取训练进度，请再试一次。')).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button', {name:'重新读取'}));
 await waitFor(() => expect(read).toHaveBeenCalledTimes(3));
 await waitFor(() => expect(screen.queryByText('暂时无法读取训练进度，请再试一次。')).not.toBeInTheDocument());
 expect(screen.getByRole('button', {name:'跳过'})).toBeEnabled();
 read.mockRejectedValueOnce(new Error('temporary read failure'));
 window.dispatchEvent(new Event('pageshow'));
 expect(await screen.findByText('暂时无法读取训练进度，请再试一次。')).toBeInTheDocument();
 window.dispatchEvent(new Event('pageshow'));
 await waitFor(() => expect(screen.queryByText('暂时无法读取训练进度，请再试一次。')).not.toBeInTheDocument());
 read.mockRejectedValueOnce(new Error('temporary read failure')).mockResolvedValueOnce(undefined);
 window.dispatchEvent(new Event('pageshow'));
 expect(await screen.findByText('暂时无法读取训练进度，请再试一次。')).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button', {name:'重新读取'}));
 expect(await screen.findByText('当前游戏无法继续，请返回重新开始。')).toBeInTheDocument();
 expect(screen.queryByRole('button', {name:'重新读取'})).not.toBeInTheDocument();
});
