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

// M16：重试改为带 lp_image_retry 参数重新挂载图片节点；节点替换后由新的 load/error 事件驱动恢复或保持拦截。
it('教学图片失败时阻止作答，重试成功后恢复，并保留跳过入口', async () => {
 const repo = getBrowserRepository(); await repo.clearLocalData();
 const q = exerciseSchema.parse({...questions[0], status:'published', review:{reviewedAt:'2026-01-01T00:00:00Z',reviewer:'测试夹具'}});
 const next = exerciseSchema.parse({...q,id:'TEST-NEXT',title:'下一张图片',prompt:{...q.prompt,text:'请继续找图片'}});
 const images: Record<string,unknown> = {}; const audio: Record<string,unknown> = {};
 for (const ref of collectReferences(q)) {
  if (ref.kind === 'images') images[ref.key] = {src:'/test.svg',version:1,status:'published',alt:'测试图片',width:100,height:100};
  if (ref.kind === 'audio') audio[ref.key] = {src:'/test.mp3',version:1,status:'published',text:'测试',locale:'zh-CN',voiceId:'fixture',provider:'fixture',durationMs:100,contentHash:'fixture'};
 }
 audio['common.encourage.v1'] = {src:'/test.mp3',version:1,status:'published',text:'太棒啦！',locale:'zh-CN',voiceId:'fixture',provider:'fixture',durationMs:300,contentHash:'fixture'};
 vi.stubGlobal('fetch', vi.fn(async () => ({ok:true,json:async () => ({version:1,questions:[q,next],manifest:{version:1,images,audio,animations:{}}})})));
 render(<ExercisePage moduleId="listen" />);
 const choice = await screen.findByRole('button', {name:'小猫'});
 fireEvent.error(screen.getByRole('img', {name:'小猫'}));
 fireEvent.error(screen.getByRole('img', {name:'小狗'}));
 expect(await screen.findByText('图片暂时没显示，图片加载后再作答。')).toBeInTheDocument();
 expect(choice).toBeDisabled();
 expect(screen.getByRole('button', {name:'跳过'})).toBeEnabled();
 // 第一次重试：节点重新挂载，src 携带 retry 参数；再次失败仍保持拦截
 fireEvent.click(screen.getByRole('button', {name:'重新加载图片'}));
 const retried = screen.getByRole('img', {name:'小猫'});
 expect(retried.getAttribute('src')).toContain('lp_image_retry=1');
 fireEvent.error(retried);
 fireEvent.error(screen.getByRole('img', {name:'小狗'}));
 await waitFor(() => expect(choice).toBeDisabled());
 expect(screen.getByText('图片暂时没显示，图片加载后再作答。')).toBeInTheDocument();
 // 第二次重试后加载成功：解除拦截
 fireEvent.click(screen.getByRole('button', {name:'重新加载图片'}));
 const recovered = screen.getByRole('img', {name:'小猫'});
 expect(recovered.getAttribute('src')).toContain('lp_image_retry=2');
 fireEvent.load(recovered);
 fireEvent.load(screen.getByRole('img', {name:'小狗'}));
 await waitFor(() => expect(choice).toBeEnabled());
 expect(screen.queryByText('图片暂时没显示，图片加载后再作答。')).not.toBeInTheDocument();
 fireEvent.error(recovered);
 fireEvent.click(screen.getByRole('button', {name:'跳过'}));
 await waitFor(() => expect(screen.getByRole('button', {name:'完成'})).toBeEnabled());
 fireEvent.click(screen.getByRole('button', {name:'完成'}));
 const nextButton = await screen.findByRole('button', {name:'下一题'});
 await waitFor(() => expect(nextButton).toBeEnabled());
 fireEvent.click(nextButton);
 await screen.findByText('请继续找图片');
 expect(screen.queryByText('图片暂时没显示，图片加载后再作答。')).not.toBeInTheDocument();
 await waitFor(() => expect(screen.getByRole('button', {name:'小猫'})).toBeEnabled());
 // 下一题重试后恢复：新节点不报错误即解除拦截
 fireEvent.error(screen.getByRole('img', {name:'小猫'}));
 expect(screen.getByRole('button', {name:'小猫'})).toBeDisabled();
 fireEvent.click(screen.getByRole('button', {name:'重新加载图片'}));
 const nextPicture = screen.getByRole('img', {name:'小猫'});
 expect(nextPicture.getAttribute('src')).toContain('lp_image_retry=3');
 await waitFor(() => expect(screen.getByRole('button', {name:'小猫'})).toBeEnabled());
});
