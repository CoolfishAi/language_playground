import 'fake-indexeddb/auto';
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ExercisePage } from '@/features/child-app/exercise';
import { getBrowserRepository } from '@/lib/db';
import { collectReferences } from '@/lib/content/assets';
import { exerciseSchema } from '@/lib/content/schema';
import questions from '../../../content/question-bank/listen.json';

vi.mock('next/navigation', () => { const router = {push: vi.fn(), replace: vi.fn()}; return {useRouter: () => router}; });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('重试成功但浏览器不再次发送 load 时按真实解码恢复，解码失败继续保留拦截', async () => {
 await getBrowserRepository().clearLocalData();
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
 let resolveDecode: (() => void) | undefined;
 const decode = vi.fn().mockRejectedValueOnce(new Error('still unavailable')).mockImplementation(() => new Promise<void>(resolve => { resolveDecode = resolve; }));
 Object.defineProperty(picture, 'decode', {configurable:true,value:decode});
 let width = 0;
 Object.defineProperty(picture, 'complete', {configurable:true,get:()=>true});
 Object.defineProperty(picture, 'naturalWidth', {configurable:true,get:()=>width});
 picture.setAttribute('srcset', '/test.svg?w=400 1x, /test.svg?w=800 2x');
 fireEvent.error(picture);
 const retry = screen.getByRole('button', {name:'重新加载图片'});
 await act(async () => { fireEvent.click(retry); });
 expect(choice).toBeDisabled();
 await waitFor(() => expect(decode).toHaveBeenCalledTimes(1));
 expect(picture.getAttribute('srcset')).toMatch(/w=400&lp_image_retry=.+ 1x, .+w=800&lp_image_retry=.+ 2x/);
 fireEvent.click(retry);
 expect(choice).toBeDisabled();
 await waitFor(() => expect(decode).toHaveBeenCalledTimes(2));
 await act(async () => { resolveDecode?.(); });
 expect(choice).toBeDisabled(); // A fulfilled decode promise alone cannot approve a zero-width image.
 fireEvent.click(retry);
 await waitFor(() => expect(decode).toHaveBeenCalledTimes(3));
 width = 1448;
 await act(async () => { resolveDecode?.(); });
 await waitFor(() => expect(choice).toBeEnabled());
 expect(screen.queryByText('图片暂时没显示，图片加载后再作答。')).not.toBeInTheDocument();
});
