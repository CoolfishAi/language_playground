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

// M16：重试通过重新挂载带 lp_image_retry 参数的图片节点实现缓存绕过；
// 旧实现中的 decode 兜底随 DOM 直改方案一并移除，恢复由真实 load 事件驱动。
it('重试重新挂载带 retry 参数的节点，重复失败保持拦截，加载成功后恢复', async () => {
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
 fireEvent.error(screen.getByRole('img', {name:'小猫'}));
 expect(await screen.findByText('图片暂时没显示，图片加载后再作答。')).toBeInTheDocument();
 expect(choice).toBeDisabled();
 await waitFor(() => {
  fireEvent.click(screen.getByRole('button', {name:'重新加载图片'}));
  expect(screen.getByRole('img', {name:'小猫'}).getAttribute('src')).toContain('lp_image_retry=1');
 });
 // 重试后先乐观解除拦截，新节点再次报错才恢复拦截（真实浏览器中 error 事件几乎立即触发）
 fireEvent.error(screen.getByRole('img', {name:'小猫'}));
 expect(choice).toBeDisabled();
 expect(screen.getByText('图片暂时没显示，图片加载后再作答。')).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button', {name:'重新加载图片'}));
 const retried = screen.getByRole('img', {name:'小猫'});
 expect(retried.getAttribute('src')).toContain('lp_image_retry=2');
 fireEvent.load(retried);
 await waitFor(() => expect(choice).toBeEnabled());
 expect(screen.queryByText('图片暂时没显示，图片加载后再作答。')).not.toBeInTheDocument();
});
