import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { collectReferences } from '../../../src/lib/content/assets';
import { exerciseSchema, manifestSchema } from '../../../src/lib/content/schema';
const readQuestions = (module: string) => exerciseSchema.array().parse(JSON.parse(readFileSync(`content/question-bank/${module}.json`, 'utf8')));

/** Test-only reviewed fixtures and synthetic tone, never production content. */
export async function installChildFixtures(page: Page, ids: string[] = ['L001', 'S001', 'ST001'], realDraftImages = false): Promise<void> {
 const all = ['listen','speak','story'].flatMap(readQuestions);
 const listen = all.find(q => q.id === 'L001'); const story = all.find(q => q.id === 'ST001');
 if (!listen || listen.type !== 'picture_select' || !story || story.type !== 'picture_order') throw new Error('Missing test templates');
 const {options: _options, acceptedOptionIds: _accepted, ...listenBase} = listen;
 const {orderRule: _orderRule, recallPrompt: _recallPrompt, ...storyBase} = story;
 void _options; void _accepted; void _orderRule; void _recallPrompt;
 const synthetic = [exerciseSchema.parse({...listenBase,id:'TEST-INSTRUCTION',type:'instruction_parent_confirm',sceneImageKey:listen.options[0].imageKey,steps:['请完成动作']}),exerciseSchema.parse({...storyBase,id:'TEST-RECALL',type:'story_recall',assessmentMode:'parent_review'})];
 const questions = [...all,...synthetic].filter(q => ids.includes(q.id)).map(q => exerciseSchema.parse({...q,difficulty:q.moduleId === 'story' ? 2 : 1,status:'published',review:{reviewedAt:'2026-01-01T00:00:00Z',reviewer:'测试夹具'}}));
 const images:Record<string,unknown> = {}; const audio:Record<string,unknown> = {};
 const draftManifest = realDraftImages ? manifestSchema.parse(JSON.parse(readFileSync('content/manifest.json', 'utf8'))) : null;
 for (const q of questions) for (const ref of collectReferences(q)) {
  if (ref.kind === 'images') {
   const draft = draftManifest?.images[ref.key];
   if (realDraftImages && !draft) throw new Error(`Missing draft image ${ref.key}`);
   images[ref.key] = draft ? {...draft, status:'published'} : {src:'/fixture/image.svg',version:1,status:'published',alt:'测试插画',width:100,height:100};
  }
  if (ref.kind === 'audio') audio[ref.key] = {src:'/fixture/tone.mp3',version:1,status:'published',text:'测试音',locale:'zh-CN',voiceId:'fixture',provider:'fixture',durationMs:300,contentHash:'fixture'};
 }
 audio['common.encourage.v1'] = {src:'/fixture/tone.mp3',version:1,status:'published',text:'太棒啦！',locale:'zh-CN',voiceId:'fixture',provider:'fixture',durationMs:300,contentHash:'fixture'};
 await page.route('**/content/published.json', route => route.fulfill({json:{version:1,questions,manifest:{version:1,images,audio,animations:{}}}}));
 await page.route('**/fixture/image.svg', route => route.fulfill({contentType:'image/svg+xml',body:readFileSync('tests/fixtures/child/test-image.svg')}));
 await page.route('**/fixture/tone.mp3', route => route.fulfill({contentType:'audio/mpeg',body:readFileSync('tests/fixtures/child/test-tone.mp3')}));
}
