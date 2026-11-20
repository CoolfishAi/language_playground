import {expect,test} from '../fixtures/official-test';
import {question,startAt,finishRemainder,bank,configure,complete} from '../fixtures/official-course';
import {recordCompletion} from '../fixtures/child/completion';
import {gate,exportData} from '../fixtures/real-use-course';
import {z} from 'zod';
import {sessionSchema,settingRecordSchema} from '../../src/types/database';
for(const width of [375,768])test(`正式泛化课程可播放、刷新恢复和结算，记录模式独立 ${width}px`,async({page},info)=>{
 test.setTimeout(180000);await page.setViewportSize({width,height:1024});
 await page.addInitScript(()=>{const original=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){this.addEventListener('playing',()=>{document.documentElement.dataset.playedSrc=this.currentSrc;},{once:true});return original.call(this);};});

 for(const id of ['LG001','SG001']){const q=question(id);const course=await startAt(page,q);await page.getByRole('button',{name:'播放音频',exact:true}).click();await expect(page.getByRole('button',{name:'暂停音频',exact:true})).toBeVisible();await page.getByRole('button',{name:'暂停音频',exact:true}).click();await page.reload();await expect(page.getByRole('button',{name:'播放音频',exact:true})).toBeVisible();await page.screenshot({path:info.outputPath(`${id}.png`),fullPage:true});
 if(id==='LG001')await page.getByRole('button',{name:'小猫',exact:true}).click();else{if(q.moduleId!=='speak')throw new Error('Expected speaking generalization');await page.getByRole('button',{name:'下一个问题',exact:true}).click();await page.getByRole('button',{name:'播放',exact:true}).click();await expect.poll(async()=>{const src=await page.locator('html').getAttribute('data-played-src');return src?new URL(src).pathname:null;}).toBe(bank.manifest.audio[q.followUpQuestions[0].audioKey].src);await expect(page.locator('[data-audio-state]')).toHaveAttribute('data-audio-state','idle');await page.getByRole('button',{name:'暂停',exact:true}).click();await page.locator('html').evaluate(el=>{delete el.dataset.playedSrc;});await page.getByRole('button',{name:'继续播放',exact:true}).click();await expect.poll(async()=>{const src=await page.locator('html').getAttribute('data-played-src');return src?new URL(src).pathname:null;}).toBe(bank.manifest.audio[q.followUpQuestions[0].audioKey].src);await recordCompletion(page,'独立完成');}await finishRemainder(page,course,q);}
 const backup=z.object({sessions:z.array(sessionSchema),settings:z.array(settingRecordSchema)}).parse(await exportData(page));expect(backup.sessions).toHaveLength(2);expect(backup.sessions.every(s=>s.mode==='generalization')).toBe(true);for(const id of ['LG001','SG001'])expect(backup.sessions.some(s=>s.questionRefs.some(ref=>ref.id===id))).toBe(true);expect(backup.settings.find(s=>s.key==='preferences')?.value).toMatchObject({modules:{listen:{mode:'generalization'},speak:{mode:'generalization'}}});
 const formal=await(await page.request.get('/content/published.json')).json();expect(formal.questions.length).toBe(bank.questions.length);
});
test('家长泛化模式仅启动当前难度真实泛化课程，已交付种菜分镜可解码',async({page})=>{
 const q=question('LG001');const course=await configure(page,q);expect(course.some(item=>item.id==='LG001' && item.mode==='generalization')).toBe(true);await expect(page.getByLabel('训练进度')).toHaveAttribute('aria-valuemax',String(course.length));for(const item of course)await complete(page,item);await expect(page.getByRole('heading',{name:'你完成啦！'})).toBeVisible();
 await gate(page,'/parent/history');await expect(page.getByText('题目 LG001',{exact:true})).toBeVisible();
 for(let i=1;i<=4;i++){const src=`/assets/demo/stg001-garden-${i}-comic-v1.jpg`;const response=await page.request.get(src);expect(response.ok()).toBe(true);expect(response.headers()['content-type']).toContain('image/jpeg');await page.evaluate(async src=>{const image=new Image();image.src=src;await image.decode();},src);}
});
