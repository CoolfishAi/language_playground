import 'fake-indexeddb/auto';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ModulePage } from '@/features/child-app/module';
import { createChildSession } from '@/features/child-app/session';
import { getBrowserRepository } from '@/lib/db';
import { exerciseSchema } from '@/lib/content/schema';
import { collectReferences } from '@/lib/content/assets';
import { ENCOURAGEMENT_AUDIO_KEY } from '@/lib/content/common-audio';
import questions from '../../../content/question-bank/listen.json';
vi.mock('next/navigation',()=>({useRouter:()=>({push:vi.fn()})}));
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
it('模块依据真实完成场次展示训练进度', async () => {
 const repo = getBrowserRepository(); await repo.clearLocalData(); const profile = await repo.getOrCreateProfile();
 const q = exerciseSchema.parse({...questions[0],status:'published',review:{reviewedAt:'2026-01-01T00:00:00Z',reviewer:'测试'}});
 const session = await createChildSession(repo,[q],{childId:profile.id,moduleId:'listen',difficulty:1,mode:'teaching'},{play:async()=>{},stop:()=>{}});
 await session.change(()=>{session.engine.answer();session.engine.select('option1');}); await session.finish(); await session.next(); session.dispose();
 const images:Record<string,unknown> = {}; const audio:Record<string,unknown> = {};
 for (const ref of collectReferences(q)) { if (ref.kind === 'images') images[ref.key] = {src:'/test.svg',version:1,status:'published',alt:'测试',width:100,height:100}; if (ref.kind === 'audio') audio[ref.key] = {src:'/test.mp3',version:1,status:'published',text:'测试',locale:'zh-CN',voiceId:'fixture',provider:'fixture',durationMs:100,contentHash:'fixture'}; }
 audio[ENCOURAGEMENT_AUDIO_KEY] = {src:'/test.mp3',version:1,status:'published',text:'太棒啦！',locale:'zh-CN',voiceId:'fixture',provider:'fixture',durationMs:100,contentHash:'fixture'};
 vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,json:async()=>({version:1,questions:[q],manifest:{version:1,images,audio,animations:{}}})})));
 render(<ModulePage moduleId="listen" />);
 expect(await screen.findByText('已完成')).toBeInTheDocument(); expect(screen.queryByText(/L\d 关卡/)).not.toBeInTheDocument();
});
