import {expect,type Page} from '@playwright/test';
import { solveParentGate } from './parent-gate';
import {readFileSync} from 'node:fs';
import {parsePublishedBundle} from '../../src/lib/content/published-bundle';
import type {Exercise} from '../../src/types/exercise';
import {trainingModules} from '../../src/config/training-modules';
import {recordCompletion} from './child/completion';
import {chooseParentOption} from './parent-select';

/** Read the same formal bundle delivered to the product; never inject it into the browser. */
export const bank=parsePublishedBundle(JSON.parse(readFileSync('public/content/published.json','utf8')));

export async function gate(page:Page,next='/parent/plan'):Promise<void>{
 await page.goto(`/parent/gate?next=${next}`);await solveParentGate(page);await page.getByRole('button',{name:'进入家长模式'}).click();await expect(page.getByRole('navigation',{name:'家长中心导航'})).toBeVisible();
}
/** Keep empty-plan coverage when new real courses fill previously unavailable levels. */
export async function chooseEmptyListenPlan(page:Page):Promise<void>{
 const difficulty=5;
 const theme=trainingModules.listen.skills.find(skill=>!bank.questions.some(q=>q.moduleId==='listen' && q.mode==='teaching' && q.difficulty===difficulty && q.skillId===skill.id));
 if(!theme)throw new Error('Empty-plan fixture requires an actual unavailable listen theme/level combination');
 await chooseParentOption(page,page.locator('#listen-difficulty'),`L${difficulty}`);
 await chooseParentOption(page,page.locator('#listen-mode'),'教学模式');
 const section=page.locator('section').filter({has:page.getByRole('heading',{name:'听一听',exact:true})});
 for(const skill of trainingModules.listen.skills)await section.getByRole('checkbox',{name:skill.title,exact:true}).setChecked(skill.id===theme.id);
}
export async function configure(page:Page,q:Exercise,options:{start?:boolean}={}):Promise<Exercise[]>{
 await gate(page);await chooseParentOption(page,page.locator(`#${q.moduleId}-difficulty`),`L${q.difficulty}`);
 await chooseParentOption(page,page.locator(`#${q.moduleId}-mode`),q.mode==='teaching'?'教学模式':'泛化模式');
 const section=page.locator('section').filter({has:page.getByRole('heading',{name:trainingModules[q.moduleId].title,exact:true})});
 const skill=trainingModules[q.moduleId].skills.find(skill=>skill.id===q.skillId);if(!skill)throw new Error('Missing actual theme');
 await section.getByRole('checkbox',{name:'开启此模块',exact:true}).check();
 for(const theme of trainingModules[q.moduleId].skills)await section.getByRole('checkbox',{name:theme.title,exact:true}).setChecked(theme.id===q.skillId);
 for(const theme of trainingModules[q.moduleId].skills)await expect(section.getByRole('checkbox',{name:theme.title,exact:true})).toBeChecked({checked:theme.id===q.skillId});await page.getByRole('button',{name:`保存${trainingModules[q.moduleId].title}`,exact:true}).click();await expect(page.getByText('已保存',{exact:true})).toBeVisible();
 await page.getByRole('link',{name:'返回儿童模式',exact:true}).click();
 await expect(page.getByRole('status')).toContainText('今天完成');
 await expect(page).toHaveURL(url=>url.pathname.replace(/\/$/,'')==='/child',{timeout:15_000});
 await page.getByRole('link',{name:new RegExp(trainingModules[q.moduleId].title)}).click();
 await expect(page).toHaveURL(url=>url.pathname.replace(/\/$/,'')===`/child/module/${q.moduleId}`);
 if(options.start!==false){
  await page.getByRole('button',{name:'开始新游戏 →',exact:true}).click();
  await expect(page).toHaveURL(url=>url.pathname.startsWith('/child/exercise/'));
 }
 // 2026-11-20：一局同时包含计划模式与另一模式的题，计划模式的题排在前面，故期望列表也按同序返回。
 return bank.questions.filter(item=>item.moduleId===q.moduleId && item.difficulty===q.difficulty && item.skillId===q.skillId).sort((a,b)=>Number(b.mode===q.mode)-Number(a.mode===q.mode));
}
/** True when the prompt audio clip has been delivered and registered in the formal bundle. */
export function hasAudio(q: Exercise): boolean {
 return Boolean(bank.manifest.audio[q.prompt.audioKey]);
}
export async function ready(page:Page,q:Exercise):Promise<void>{
 await expect(page.getByRole('heading',{level:1,name:q.prompt.text,exact:true})).toBeVisible();
 let expectedImages=q.prompt.imageKey?1:0;
 if('sceneImageKey' in q)expectedImages++;
 if('options' in q)expectedImages+=q.options.reduce((sum,option)=>sum+('frames' in option?option.frames.length:1),0);
 if('cards' in q)expectedImages+=q.cards.length;
 expect(expectedImages,`${q.id} must expose its content images`).toBeGreaterThan(0);
 const images=page.locator('[data-required-images] img');
 await expect(images).toHaveCount(expectedImages);
 for(const image of await images.all()){
  await image.scrollIntoViewIfNeeded();await expect.poll(()=>image.evaluate(el=>el instanceof HTMLImageElement && el.complete && el.naturalWidth>0)).toBe(true);
 }
 if(hasAudio(q)) await expect(page.getByRole('button',{name:'播放音频',exact:true})).toBeVisible();
 else {
  // Pending TTS delivery: the child-facing fallback must be visible and the
  // audio control reported as missing, but the exercise stays fully answerable.
  await expect(page.getByRole('button',{name:'音频资源缺失',exact:true})).toBeVisible();
  await expect(page.getByText('音频暂缺',{exact:true})).toBeVisible();
 }
}
export async function complete(page:Page,q:Exercise,options:{playPrompt?:boolean}={}):Promise<void>{
 await ready(page,q);
 if(options.playPrompt && hasAudio(q)){
  await page.getByRole('button',{name:'播放音频',exact:true}).click();
  await expect(page.getByRole('button',{name:'暂停音频',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'暂停音频',exact:true}).click();
  await expect(page.getByRole('button',{name:'继续播放音频',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'继续播放音频',exact:true}).click();
  await expect(page.getByRole('button',{name:'重播音频',exact:true})).toBeVisible({timeout:(bank.manifest.audio[q.prompt.audioKey]?.durationMs ?? 0)+15_000});
 }
 if(q.type==='picture_select' || q.type==='sequence_select'){
  const option=q.options.find(item=>item.id===q.acceptedOptionIds[0]);if(!option)throw new Error('Missing answer');
  const name='frames' in option?`看一看这张图片，共 ${option.frames.length} 张连续图片：${option.frames.map((frame,i)=>`第${i+1}张 ${frame.description}`).join('，')}`:option.label;await page.getByRole('button',{name,exact:true}).click();
 }else if(q.type==='picture_order'){
  if(q.orderRule.kind==='accepted_sequences')for(const [index,id] of q.orderRule.sequences[0].entries()){
   const card=q.cards.find(card=>card.id===id);if(!card)throw new Error('Missing actual card');
   for(let n=0;n<q.cards.length;n++){
    const order=await page.locator('[data-card-id]').evaluateAll(items=>items.map(item=>item.getAttribute('data-card-id')));const position=order.indexOf(id);if(position===index)break;expect(position).toBeGreaterThan(index);
    await page.getByRole('button',{name:`将${card.description}上移`,exact:true}).click();await expect(page.locator('[data-card-id]').nth(position-1)).toHaveAttribute('data-card-id',id);
   }
  }
  await page.getByRole('button',{name:'排好了',exact:true}).click();if(q.orderRule.kind==='parent_review')await recordCompletion(page,'独立完成');await recordCompletion(page,'独立完成');
 }else{
  if(q.type==='dialogue')for(let turn=1;turn<q.dialogueTurns.length;turn++)await page.getByRole('button',{name:'下一回合',exact:true}).click();
  await recordCompletion(page,'独立完成');
 }
 await page.getByRole('button',{name:'完成',exact:true}).click();await expect(page.getByRole('status').filter({hasText:'你完成了这一题！'})).toBeVisible();
 await page.getByRole('button',{name:'下一题',exact:true}).click();
}
export async function exportData(page:Page):Promise<unknown>{
 await gate(page,'/parent/settings');const event=page.waitForEvent('download');await page.getByRole('button',{name:'导出 JSON',exact:true}).click();
 const stream=await (await event).createReadStream();if(!stream)throw new Error('Missing exported backup stream');
 stream.setEncoding('utf8');let json='';
 for await(const chunk of stream){if(typeof chunk!=='string')throw new Error('Expected UTF-8 backup stream');json+=chunk;}
 return JSON.parse(json);
}
