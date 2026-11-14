import 'fake-indexeddb/auto';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { ExercisePage } from '@/features/child-app/exercise';
import { getBrowserRepository } from '@/lib/db';
import { collectReferences } from '@/lib/content/assets';
import { exerciseSchema } from '@/lib/content/schema';
import questions from '../../../content/question-bank/listen.json';
vi.mock('next/navigation', () => { const router={push:vi.fn(),replace:vi.fn()};return {useRouter:()=>router}; });
afterEach(()=>{cleanup();vi.unstubAllGlobals();vi.restoreAllMocks();});

it('分层提示弹窗保留提示内容和记录，关闭后可继续',async()=>{
 const repo=getBrowserRepository();await repo.clearLocalData();
 const q=exerciseSchema.parse({...questions[0],status:'published',review:{reviewedAt:'2026-01-01T00:00:00Z',reviewer:'测试夹具'}});
 const images:Record<string,unknown>={};const audio:Record<string,unknown>={};
 for(const ref of collectReferences(q)) {
  if(ref.kind==='images')images[ref.key]={src:'/test.svg',version:1,status:'published',alt:'测试图片',width:100,height:100};
  if(ref.kind==='audio')audio[ref.key]={src:'/test.mp3',version:1,status:'published',text:'测试',locale:'zh-CN',voiceId:'fixture',provider:'fixture',durationMs:100,contentHash:'fixture'};
 }
 audio['common.encourage.v1']={src:'/test.mp3',version:1,status:'published',text:'太棒啦！',locale:'zh-CN',voiceId:'fixture',provider:'fixture',durationMs:300,contentHash:'fixture'};
 vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,json:async()=>({version:1,questions:[q],manifest:{version:1,images,audio,animations:{}}})})));
 render(<ExercisePage moduleId="listen"/>);await screen.findByText(q.prompt.text);
 const failedSave=vi.spyOn(repo,'saveCheckpoint').mockRejectedValueOnce(new Error('offline'));
 const hint=screen.getByRole('button',{name:'提示'});hint.focus();fireEvent.click(hint);
 const dialog=await screen.findByRole('dialog',{name:'芽芽的小提示'});
 expect(within(dialog).getByText(q.hints[0].text)).toBeInTheDocument();
 expect(await within(dialog).findByRole('alert')).toHaveTextContent('保存未完成');
 fireEvent.click(within(dialog).getByRole('button',{name:'重试保存'}));
 await waitFor(()=>expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument());
 expect(failedSave).toHaveBeenCalledTimes(2);
 await waitFor(()=>expect(within(dialog).getByRole('button',{name:'我再试试'})).toBeEnabled());
 fireEvent.click(within(dialog).getByRole('button',{name:'我再试试'}));
 expect(hint).toHaveFocus();expect(screen.getByText(q.hints[0].text)).toBeInTheDocument();
 const profile=await repo.getOrCreateProfile();
 expect((await repo.findResumableSession(profile.id,'listen'))?.checkpoint?.attempt).toMatchObject({hintCount:1,modelCount:0});
 fireEvent.click(hint);const second=await screen.findByRole('dialog',{name:'芽芽的小提示'});
 expect(within(second).getByText(q.hints[1].text)).toBeInTheDocument();
 await waitFor(()=>expect(within(second).getByRole('button',{name:'请大人示范'})).toBeEnabled());
 fireEvent.click(within(second).getByRole('button',{name:'请大人示范'}));
 expect(await within(second).findByText(q.hints[2].text)).toBeInTheDocument();
 await waitFor(async()=>expect((await repo.findResumableSession(profile.id,'listen'))?.checkpoint?.attempt).toMatchObject({hintCount:2,modelCount:1}));
});
