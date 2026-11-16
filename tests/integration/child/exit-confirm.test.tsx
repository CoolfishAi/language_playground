import 'fake-indexeddb/auto';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { ExercisePage } from '@/features/child-app/exercise';
import { getBrowserRepository } from '@/lib/db';
import { collectReferences } from '@/lib/content/assets';
import { exerciseSchema } from '@/lib/content/schema';
import questions from '../../../content/question-bank/listen.json';

const navigation = vi.hoisted(() => ({push:vi.fn(),replace:vi.fn()}));
vi.mock('next/navigation', () => ({useRouter: () => navigation}));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); navigation.push.mockClear(); });

async function setup() {
 const repo = getBrowserRepository(); await repo.clearLocalData();
 const q = exerciseSchema.parse({...questions[0],status:'published',review:{reviewedAt:'2026-01-01T00:00:00Z',reviewer:'测试夹具'}});
 const images:Record<string,unknown> = {}; const audio:Record<string,unknown> = {};
 for (const ref of collectReferences(q)) {
  if (ref.kind === 'images') images[ref.key] = {src:'/test.svg',version:1,status:'published',alt:'测试图片',width:100,height:100};
  if (ref.kind === 'audio') audio[ref.key] = {src:'/test.mp3',version:1,status:'published',text:'测试',locale:'zh-CN',voiceId:'fixture',provider:'fixture',durationMs:100,contentHash:'fixture'};
 }
 audio['common.encourage.v1'] = {src:'/test.mp3',version:1,status:'published',text:'太棒啦！',locale:'zh-CN',voiceId:'fixture',provider:'fixture',durationMs:300,contentHash:'fixture'};
 vi.stubGlobal('fetch',vi.fn(async () => ({ok:true,json:async () => ({version:1,questions:[q],manifest:{version:1,images,audio,animations:{}}})})));
 render(<ExercisePage moduleId="listen" />);
 await screen.findByText(q.prompt.text);
 return repo;
}

it('退出取消后回到原操作，成功保存才返回首页', async () => {
 const repo=await setup(); const back=screen.getByRole('link',{name:'← 返回'});
 back.focus(); fireEvent.click(back);
 let dialog=await screen.findByRole('dialog',{name:'要休息一下吗？'});
 fireEvent.click(within(dialog).getByRole('button',{name:'继续玩'}));
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument(); expect(back).toHaveFocus();
 fireEvent.click(back); dialog=await screen.findByRole('dialog',{name:'要休息一下吗？'});
 const save=vi.spyOn(repo,'saveCheckpoint').mockRejectedValueOnce(new Error('offline'));
 fireEvent.click(within(dialog).getByRole('button',{name:'保存并退出'}));
 expect(await within(dialog).findByRole('alert')).toHaveTextContent('保存未完成');
 expect(navigation.push).not.toHaveBeenCalled();
 await waitFor(() => expect(within(dialog).getByRole('button',{name:'重试保存'})).toBeEnabled());
 fireEvent.click(within(dialog).getByRole('button',{name:'重试保存'}));
 await waitFor(() => expect(navigation.push).toHaveBeenCalledWith('/child'));
 expect(save).toHaveBeenCalledTimes(2);
});
it('普通保存失败可留在原题并重试，不提前奖励',async()=>{
 const repo=await setup();
 vi.spyOn(repo,'saveCheckpoint').mockRejectedValueOnce(new Error('offline'));
 fireEvent.click(screen.getByRole('button',{name:'小猫'}));
 const dialog=await screen.findByRole('dialog',{name:'保存未完成，答案已保留'});
 const profile=await repo.getOrCreateProfile();expect(await repo.totalStars(profile.id)).toBe(0);
 await waitFor(()=>expect(within(dialog).getByRole('button',{name:'继续留在本题'})).toBeEnabled());
 fireEvent.click(within(dialog).getByRole('button',{name:'继续留在本题'}));
 // M10：留在原题后错误提示被清除，不再以内联 alert 重复打扰（重试入口随下次保存失败再出现）
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument();expect(screen.getByRole('button',{name:'小猫'})).toHaveAttribute('aria-pressed','true');
 expect(screen.queryByRole('button',{name:'重试保存'})).not.toBeInTheDocument();
 expect(screen.queryByRole('alert')).not.toBeInTheDocument();
 expect(navigation.push).not.toHaveBeenCalled();expect(await repo.totalStars(profile.id)).toBe(0);
 fireEvent.click(screen.getByRole('button',{name:'完成'}));await screen.findByText('你完成了这一题！');expect(await repo.totalStars(profile.id)).toBe(1);
});
