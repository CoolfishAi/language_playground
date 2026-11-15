import 'fake-indexeddb/auto';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { DemoRuntimeProvider } from '@/features/child-app/runtime';
import { ExercisePage } from '@/features/child-app/exercise';
import { getBrowserRepository } from '@/lib/db';
import { buildDemoBundle } from '@/lib/content/demo-bundle';
import { collectReferences } from '@/lib/content/assets';
import { validateBank, manifestSchema } from '@/lib/content/schema';
import listen from '../../../content/question-bank/listen.json';
import speak from '../../../content/question-bank/speak.json';
import story from '../../../content/question-bank/story.json';
import rawManifest from '../../../content/manifest.json';
import realArtwork from '../../../content/demo/illustrations.json';
const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));
const bank = validateBank([...listen, ...speak, ...story]);
const manifest = manifestSchema.parse(rawManifest);
for (const image of realArtwork.images) {
 if (!image.sourceSvg) continue;
 const { artwork: _artwork, ...original } = manifest.images[image.key]; void _artwork;
 manifest.images[image.key] = { ...original, src: image.sourceSvg };
}
const artwork = { version: 1, generator: 'built-in-image_gen', model: null, images: bank.filter(q => ['L001','L009','S001','S002','ST001','ST003'].includes(q.id)).flatMap(collectReferences).filter(ref => ref.kind === 'images').map(ref => ({ key: ref.key, src: `/assets/demo/${ref.key}.png`, width: 800, height: 600, sourceSvg: manifest.images[ref.key].src, prompt: 'isolated test fixture', sha256: '0'.repeat(64) })) };
const bundle = buildDemoBundle(bank, manifest, artwork, () => true);

it('single generalization previews use the exercise mode while keeping parent preferences unchanged', async()=>{
 const original=bundle.questions.find(q=>q.id==='S001')!;
 const variant={...original,id:'TEST-GENERALIZATION',mode:'generalization' as const,variantOf:original.id};
 const repo=getBrowserRepository('demo');await repo.clearLocalData();
 expect((await repo.readSettings()).modules.speak.mode).toBe('teaching');
 vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,json:async()=>({...bundle,questions:[variant]})})));
 render(<DemoRuntimeProvider><ExercisePage moduleId="speak" exerciseId={variant.id} singleExercise startNew/></DemoRuntimeProvider>);
 await screen.findByRole('heading',{name:variant.prompt.text});
 const profile=await repo.getOrCreateProfile();
 expect((await repo.findResumableSession(profile.id,'speak'))?.checkpoint).toMatchObject({mode:'generalization',difficulty:variant.difficulty});
 expect((await repo.readSettings()).modules.speak.mode).toBe('teaching');
});

it('explicit L2 demo previews preserve the source level and leave parent preferences unchanged on restore', async () => {
 const expanded = buildDemoBundle(bank, manifest, artwork, () => true, ['L001','L009','S001','S002','ST001','ST003']);
 const repo = getBrowserRepository('demo'); await repo.clearLocalData();
 expect((await repo.readSettings()).modules.listen.difficulty).toBe(1);
 vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => expanded })));
 render(<DemoRuntimeProvider><ExercisePage moduleId="listen" exerciseId="L009" singleExercise startNew /></DemoRuntimeProvider>);
 await screen.findByRole('heading', { name: '找出正在跳绳的小女孩' });
 const profile = await repo.getOrCreateProfile();
 const saved = await repo.findResumableSession(profile.id, 'listen');
 expect(saved?.checkpoint).toMatchObject({ difficulty: 2, refs: [{ id: 'L009', version: 3 }] });
 expect((await repo.readSettings()).modules.listen.difficulty).toBe(1);
 cleanup();
 render(<DemoRuntimeProvider><ExercisePage moduleId="listen" exerciseId="L009" sessionId={saved!.id} /></DemoRuntimeProvider>);
 await screen.findByRole('heading', { name: '找出正在跳绳的小女孩' });
 fireEvent.click(screen.getByRole('button', { name: '跳绳' }));
 await waitFor(() => expect(screen.getByRole('button', { name: '完成' })).toBeEnabled());
 fireEvent.click(screen.getByRole('button', { name: '完成' }));
 await screen.findByText('你完成了这一题！');
 expect(await repo.totalStars(profile.id)).toBe(1);
 expect((await repo.readSettings()).modules.listen.difficulty).toBe(1);
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); router.push.mockClear(); });
async function setup(moduleId: 'listen' | 'speak' | 'story') {
 const repo = getBrowserRepository('demo'); await repo.clearLocalData();
 vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => bundle })));
 render(<DemoRuntimeProvider><ExercisePage moduleId={moduleId} /></DemoRuntimeProvider>);
 const question = bundle.questions.find(q => q.moduleId === moduleId)!;
 await screen.findByRole('heading', { name: question.prompt.text });
 return { repo, question };
}
it('moves focus to the hint panel when the browser retains focus on the exhausted disabled hint button', async()=>{
 await setup('listen');
 const hint=screen.getByRole('button',{name:'提示'});
 for(let i=0;i<2;i++){hint.focus();fireEvent.click(hint);await waitFor(()=>expect(hint).toBeEnabled());}
 const panel=screen.getByRole('region',{name:'小提示'});const focus=vi.spyOn(panel,'focus');
 hint.focus();fireEvent.click(hint);
 // WebKit can keep activeElement on a native button after it becomes disabled.
 vi.spyOn(document,'activeElement','get').mockReturnValue(hint);
 await waitFor(()=>expect(hint).toBeDisabled());
 await waitFor(()=>expect(focus).toHaveBeenCalled());
});
it('keeps focus on the navigation link when the user leaves an in-flight hint action',async()=>{
 await setup('listen');
 const hint=screen.getByRole('button',{name:'提示'});
 for(let i=0;i<2;i++){hint.focus();fireEvent.click(hint);await waitFor(()=>expect(hint).toBeEnabled());}
 const panel=screen.getByRole('region',{name:'小提示'});const focus=vi.spyOn(panel,'focus');
 hint.focus();fireEvent.click(hint);const back=screen.getByRole('link',{name:'← 返回'});back.focus();
 await waitFor(()=>expect(screen.getByRole('button',{name:'跳过'})).toBeEnabled());
 expect(back).toHaveFocus();expect(focus).not.toHaveBeenCalled();
});
it('draft listen flow saves hints and restores without touching published records or requesting audio', async () => {
 const formal = getBrowserRepository(); const formalProfile = await formal.getOrCreateProfile(); const before = await formal.totalStars(formalProfile.id);
 const { repo, question } = await setup('listen');
 expect(screen.queryByRole('button', { name: '播放音频' })).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole('button', { name: '提示' }));
 await screen.findByText(question.hints[0].text);
 const profile = await repo.getOrCreateProfile();
 await waitFor(async () => expect((await repo.findResumableSession(profile.id, 'listen'))?.checkpoint?.attempt?.hintCount).toBe(1));
 const saved = await repo.findResumableSession(profile.id, 'listen');
 cleanup();
 render(<DemoRuntimeProvider><ExercisePage moduleId="listen" exerciseId={question.id} sessionId={saved!.id} /></DemoRuntimeProvider>);
 await screen.findByText(question.hints[0].text);
 fireEvent.click(screen.getByRole('button', { name: '小猫' }));
 await waitFor(() => expect(screen.getByRole('button', { name: '完成' })).toBeEnabled());
 fireEvent.click(screen.getByRole('button', { name: '完成' }));
 await screen.findByText('你完成了这一题！');
 expect(await repo.totalStars(profile.id)).toBe(1);
 expect(await formal.totalStars(formalProfile.id)).toBe(before);
 fireEvent.click(screen.getByRole('button', { name: '下一题' }));
 await waitFor(() => expect(router.push).toHaveBeenCalledWith(expect.stringContaining('/demo/child/result?session=')));
});
it('draft speak reference and parent confirmation record actual help without media', async () => {
 const play = vi.spyOn(HTMLMediaElement.prototype, 'play');
 const { repo } = await setup('speak');
 fireEvent.click(screen.getByRole('button', { name: '参考表达' }));
 await revealCompletion();
 await waitFor(() => expect(screen.getByRole('button', { name: '独立完成' })).toBeEnabled());
 await revealCompletion();
 fireEvent.click(screen.getByRole('button', { name: '独立完成' }));
 await waitFor(() => expect(screen.getByRole('button', { name: '完成' })).toBeEnabled());
 fireEvent.click(screen.getByRole('button', { name: '完成' }));
 await screen.findByText('你完成了这一题！');
 const profile = await repo.getOrCreateProfile();
 expect((await repo.findResumableSession(profile.id, 'speak'))?.checkpoint?.attempt?.result).toBe('modeled');
 expect(play).not.toHaveBeenCalled();
});
it('draft story uses text demonstration and settles order plus recall once', async () => {
 const { repo, question } = await setup('story');
 if (question.type !== 'picture_order') throw new Error('Expected story fixture');
 for (let i=0; i<question.cards.length; i++) {
  const card = question.cards[i];
  while (!screen.getAllByRole('listitem')[i].textContent?.includes(card.description)) {
   const target = screen.getAllByRole('listitem').find(item => item.textContent?.includes(card.description))!;
   const up = within(target).getByRole('button', { name: `将${card.description}上移` });
   await waitFor(() => expect(up).toBeEnabled()); fireEvent.click(up);
   await waitFor(() => expect(screen.getByRole('button', { name: '排好了' })).toBeEnabled());
  }
 }
 fireEvent.click(screen.getByRole('button', { name: '排好了' }));
 await waitFor(() => expect(screen.getByRole('button', { name: '看示范故事' })).toBeEnabled());
 fireEvent.click(screen.getByRole('button', { name: '看示范故事' }));
 await screen.findByText(question.modelStory);
 await revealCompletion();
 await waitFor(() => expect(screen.getByRole('button', { name: '独立完成' })).toBeEnabled());
 await revealCompletion();
 fireEvent.click(screen.getByRole('button', { name: '独立完成' }));
 await waitFor(() => expect(screen.getByRole('button', { name: '完成' })).toBeEnabled());
 fireEvent.click(screen.getByRole('button', { name: '完成' }));
 await screen.findByText('你完成了这一题！');
 const profile = await repo.getOrCreateProfile();
 const saved = await repo.findResumableSession(profile.id, 'story');
 expect(saved?.checkpoint?.attempt).toMatchObject({ orderResult: 'independent', recallResult: 'modeled', result: 'modeled', modelCount: 1 });
 expect(await repo.totalStars(profile.id)).toBe(1);
});

async function revealCompletion():Promise<void>{const done=screen.queryByRole('button',{name:/^我[说讲做]好了$/});if(done){await waitFor(()=>expect(done).toBeEnabled());fireEvent.click(done);}}
