import 'fake-indexeddb/auto';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { ExercisePage } from '@/features/child-app/exercise';
import { getBrowserRepository } from '@/lib/db';
import { collectReferences } from '@/lib/content/assets';
import { exerciseSchema } from '@/lib/content/schema';
import speak from '../../../content/question-bank/speak.json';
import story from '../../../content/question-bank/story.json';
vi.mock('next/navigation', () => { const router = {push: vi.fn(), replace: vi.fn()}; return {useRouter: () => router}; });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
async function setup(raw: unknown, module: 'speak'|'story'): Promise<void> {
 const repo = getBrowserRepository(); await repo.clearLocalData();
 const original = exerciseSchema.parse(raw);
 const q = exerciseSchema.parse({...original,difficulty:module === 'story' ? 2 : 1,status:'published',review:{reviewedAt:'2026-01-01T00:00:00Z',reviewer:'测试夹具'}});
 const images:Record<string,unknown> = {}; const audio:Record<string,unknown> = {};
 for (const ref of collectReferences(q)) {
  if (ref.kind === 'images') images[ref.key] = {src:'/test.svg',version:1,status:'published',alt:'测试图片',width:100,height:100};
  if (ref.kind === 'audio') audio[ref.key] = {src:'/test.mp3',version:1,status:'published',text:'测试',locale:'zh-CN',voiceId:'fixture',provider:'fixture',durationMs:100,contentHash:'fixture'};
 }
 audio['common.encourage.v1'] = {src:'/test.mp3',version:1,status:'published',text:'太棒啦！',locale:'zh-CN',voiceId:'fixture',provider:'fixture',durationMs:300,contentHash:'fixture'};
 vi.stubGlobal('fetch',vi.fn(async () => ({ok:true,json:async () => ({version:1,questions:[q],manifest:{version:1,images,audio,animations:{}}})})));
 render(<ExercisePage moduleId={module} />); await screen.findByText(q.prompt.text);
}
it('看到示范后即使选择独立完成也记录示范', async () => {
 await setup(speak[0], 'speak');
 fireEvent.click(screen.getByRole('button',{name:'参考表达'}));
 await waitFor(() => expect(screen.getByRole('button',{name:'参考表达'})).toBeEnabled());
 await revealCompletion();
 fireEvent.click(screen.getByRole('button',{name:'独立完成'}));
 await waitFor(() => expect(screen.getByRole('button',{name:'完成'})).toBeEnabled());
 fireEvent.click(screen.getByRole('button',{name:'完成'}));
 await screen.findByText('你完成了这一题！');
 const repo = getBrowserRepository(); const profile = await repo.getOrCreateProfile(); const session = await repo.findResumableSession(profile.id,'speak');
 expect(session?.checkpoint?.attempt?.result).toBe('modeled');
});
it('故事排序和复述分开保存，只结算一次', async () => {
 const question = exerciseSchema.parse(story[0]);
 if (question.type !== 'picture_order') throw new Error('Expected a story-order fixture');
 await setup(question, 'story');
 const cards = question.cards;
 for (let i=0;i<cards.length;i++) {
  for (let n=0;n<cards.length;n++) {
   const items = screen.getAllByRole('listitem'); if (items[i].textContent?.includes(cards[i].description)) break;
   const target = items.find(item => item.textContent?.includes(cards[i].description))!;
   const button = within(target).getByRole('button',{name:`将${cards[i].description}上移`});
   await waitFor(() => expect(button).toBeEnabled()); fireEvent.click(button);
   await waitFor(() => expect(screen.getByRole('button',{name:'排好了'})).toBeEnabled());
  }
 }
 fireEvent.click(screen.getByRole('button',{name:'排好了'}));
 await screen.findByText(question.recallPrompt);
 vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
 await waitFor(() => expect(screen.getByRole('button',{name:'听示范故事'})).toBeEnabled());
 fireEvent.click(screen.getByRole('button',{name:'听示范故事'}));
 await waitFor(() => expect(screen.getByRole('button',{name:'暂停示范故事'})).toBeEnabled());
 await revealCompletion();
 await waitFor(() => expect(screen.getByRole('button',{name:'独立完成'})).toBeEnabled());
 await revealCompletion();
 fireEvent.click(screen.getByRole('button',{name:'独立完成'}));
 await waitFor(() => expect(screen.getByRole('button',{name:'完成'})).toBeEnabled()); fireEvent.click(screen.getByRole('button',{name:'完成'}));
 await screen.findByText('你完成了这一题！');
 const repo = getBrowserRepository(); const profile = await repo.getOrCreateProfile(); const session = await repo.findResumableSession(profile.id,'story');
 expect(session?.checkpoint?.attempt).toMatchObject({orderResult:'independent',recallResult:'modeled', result:'modeled'});
 expect(await repo.totalStars(profile.id)).toBe(1);
});

async function revealCompletion():Promise<void>{const done=screen.queryByRole('button',{name:/^我[说讲做]好了$/});if(done){await waitFor(()=>expect(done).toBeEnabled());fireEvent.click(done);}}
it('孩子完成入口不记结果，家长选择本次未完成后不发星',async()=>{
 await setup(speak[0],'speak');
 const repo=getBrowserRepository();const profile=await repo.getOrCreateProfile();
 await revealCompletion();
 expect(await repo.totalStars(profile.id)).toBe(0);
 expect((await repo.findResumableSession(profile.id,'speak'))?.checkpoint?.attempt?.result).toBeNull();
 fireEvent.click(screen.getByRole('button',{name:'本次未完成'}));
 await waitFor(()=>expect(screen.getByRole('button',{name:'完成'})).toBeEnabled());fireEvent.click(screen.getByRole('button',{name:'完成'}));
 await screen.findByText('我们继续下一题吧！');
 expect((await repo.findResumableSession(profile.id,'speak'))?.checkpoint?.attempt?.result).toBe('not_completed');
 expect(await repo.totalStars(profile.id)).toBe(0);
});
