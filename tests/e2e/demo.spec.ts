import {expect,test} from '../fixtures/official-test';
import {recordCompletion} from '../fixtures/child/completion';
import {bank,question,startAt,finishRemainder,sortCards,configure,complete,ready} from '../fixtures/official-course';
import {gate} from '../fixtures/real-use-course';
import {readFileSync} from 'node:fs';
import {z} from 'zod';
import type {Page} from '@playwright/test';

const picture=z.object({src:z.string(),width:z.number().positive(),height:z.number().positive(),alt:z.string()});
const catalog=z.object({characters:z.record(z.string(),z.object({name:z.string(),facts:z.array(z.string()).optional(),detailsStatus:z.string().optional(),poses:z.record(z.string(),picture)}))}).parse(JSON.parse(readFileSync('content/characters/catalog.json','utf8')));
const library=z.object({images:z.record(z.string(),picture.extend({category:z.string()}))}).parse(JSON.parse(readFileSync('content/illustrations/library.json','utf8')));
async function decodePictures(page:Page):Promise<void>{
 for(const image of await page.locator('main img').all()){await image.scrollIntoViewIfNeeded();await image.evaluate(async el=>{if(el instanceof HTMLImageElement)await el.decode();});}
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
}
async function decodeAssets(page:Page,images:z.infer<typeof picture>[]):Promise<void>{
 const count=await page.evaluate(async items=>{for(const item of items){const image=new Image();image.src=item.src;await image.decode();if(image.naturalWidth!==item.width || image.naturalHeight!==item.height)throw new Error(`Image dimensions mismatch: ${item.src}`);}return items.length;},images);expect(count).toBe(images.length);
}

test('正式三模块课程结算、提示重试、刷新恢复和家长历史共用本地记录',async({page},info)=>{
 test.setTimeout(180000);await page.setViewportSize({width:375,height:812});
 await page.addInitScript(()=>{const original=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){this.addEventListener('playing',()=>{document.documentElement.dataset.playedSrc=this.currentSrc;},{once:true});return original.call(this);};});

 const listen=question('L001');let course=await startAt(page,listen);
 await page.getByRole('button',{name:'小狗',exact:true}).click();await page.getByRole('button',{name:'再试一次',exact:true}).click();
 await page.getByRole('button',{name:'提示',exact:true}).click();await page.getByRole('dialog',{name:'芽芽的小提示'}).getByRole('button',{name:'我再试试'}).click();
 await page.reload();await expect(page.getByRole('region',{name:'小提示'})).toBeVisible();await decodePictures(page);await page.screenshot({path:info.outputPath('listen-mobile.png'),fullPage:true});
 await page.getByRole('button',{name:'小猫',exact:true}).click();await finishRemainder(page,course,listen);
 const speak=question('S001');course=await startAt(page,speak);await page.getByRole('button',{name:'参考表达',exact:true}).click();await expect(page.getByText(speak.parentGuide.exampleAnswers.join('；'),{exact:true})).toBeVisible();await recordCompletion(page,'独立完成');await finishRemainder(page,course,speak);
 const story=question('ST001');if(story.type!=='picture_order')throw new Error('Expected story order');course=await startAt(page,story);await sortCards(page,story);await page.getByRole('button',{name:'听示范故事',exact:true}).click();await expect.poll(async()=>{const src=await page.locator('html').getAttribute('data-played-src');return src?new URL(src).pathname:null;}).toBe(bank.manifest.audio[story.modelAudioKey].src);await expect(page.locator('[data-audio-state]')).toHaveAttribute('data-audio-state','idle');await page.getByRole('button',{name:'暂停示范故事',exact:true}).click();await page.locator('html').evaluate(el=>{delete el.dataset.playedSrc;});await page.getByRole('button',{name:'继续听示范故事',exact:true}).click();await expect.poll(async()=>{const src=await page.locator('html').getAttribute('data-played-src');return src?new URL(src).pathname:null;}).toBe(bank.manifest.audio[story.modelAudioKey].src);await recordCompletion(page,'独立完成');await finishRemainder(page,course,story);
 await page.goto('/child');await expect(page.getByText(/今天完成 3 次/)).toBeVisible();await gate(page,'/parent/history');
 for(const id of ['L001','S001','ST001'])await expect(page.getByText(`题目 ${id}`,{exact:true})).toBeVisible();
 await expect(page.getByText('完成方式：示范后完成',{exact:true})).toHaveCount(2);await page.reload();await expect(page.getByText('题目 ST001',{exact:true})).toBeVisible();
 expect((await page.evaluate(()=>indexedDB.databases())).map(db=>db.name)).toContain('language-playground');expect((await page.evaluate(()=>indexedDB.databases())).map(db=>db.name)).not.toContain('language-playground-demo');
});

test('平板正式首页和故事漫画可加载且无页面横向溢出',async({page},info)=>{
 await page.setViewportSize({width:768,height:1024});await page.goto('/child');await decodePictures(page);await page.screenshot({path:info.outputPath('home-tablet.png'),fullPage:true});
 await startAt(page,question('ST001'));await expect(page.locator('[data-card-id]')).toHaveCount(4);await decodePictures(page);await page.screenshot({path:info.outputPath('story-tablet.png'),fullPage:true});
});
for(const width of [375,768]){
 test(`家庭互动和全局插画资源在正式站点可解码，当前页面无溢出 ${width}px`,async({page},info)=>{
  await page.setViewportSize({width,height:1024});await page.goto('/child');for(const category of ['family','ui']){const images=Object.values(library.images).filter(i=>i.category===category);expect(images).toHaveLength(5);await decodeAssets(page,images);expect(images.every(i=>i.width/i.height===4/3)).toBe(true);}await decodePictures(page);await page.screenshot({path:info.outputPath('welcome.png'),fullPage:true});
 });
 test(`家庭与幼儿园角色保留真实资料且资源可解码 ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:1024});await page.goto('/child');
  for(const [id,fact] of [['family-sister','小学五年级'],['family-father','职业：程序员'],['family-grandmother','情商高'],['family-brother','小学一年级'],['family-grandfather','对孩子们很好']])expect(catalog.characters[id].facts).toContain(fact);
  for(const id of ['kindergarten-friend-a','kindergarten-friend-b','kindergarten-teacher']){expect(catalog.characters[id].detailsStatus).toBe('pending');expect(catalog.characters[id].facts).toEqual([]);}
  const characters=Object.entries(catalog.characters).filter(([id])=>id.startsWith('family-') || id.startsWith('kindergarten-'));await decodeAssets(page,characters.flatMap(([,item])=>Object.values(item.poses)));await decodePictures(page);
 });
 test(`动物漫画资源完整且正式选项支持键盘选择 ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:1024});await startAt(page,question('L001'));const animals=['animal-cat','animal-dog','animal-rabbit'].flatMap(id=>Object.values(catalog.characters[id].poses));expect(animals).toHaveLength(4);await decodeAssets(page,animals);await decodePictures(page);
  const cat=page.getByRole('button',{name:'小猫',exact:true});await cat.focus();await page.keyboard.press('Enter');await expect(cat).toHaveAttribute('aria-pressed','true');await expect(page.getByRole('button',{name:'完成',exact:true})).toBeEnabled();
 });
}
test('正式包包含全部现有题目和真实资源且不依赖人工审核字段',async({page})=>{
 const response=await page.request.get('/content/published.json');expect(response.ok()).toBe(true);const bundle=await response.json();expect(bundle.questions.map((q:{id:string})=>q.id)).toEqual(bank.questions.map(q=>q.id));expect(bundle.questions.length).toBeGreaterThanOrEqual(70);expect(bundle.questions.every((q:{status:string})=>q.status==='published')).toBe(true);
 expect(Object.values(bundle.manifest.audio).length).toBeGreaterThan(0);for(const moduleId of ['listen','speak','story']){await page.goto(`/child/module/${moduleId}`);await expect(page.getByRole('button',{name:'开始新游戏 →',exact:true})).toBeVisible();}await expect(page.getByText('草稿演示',{exact:true})).toHaveCount(0);
});
test('跳绳、动作表达和穿鞋课程保留题目级别并可完整结算',async({page})=>{
 test.setTimeout(180000);for(const id of ['L009','S002','ST003']){const q=question(id);const course=await configure(page,q,{start:false});await expect(page).toHaveURL(url=>url.pathname===`/child/module/${q.moduleId}`);await expect(page.getByLabel('当前关卡')).toContainText(`L${q.difficulty}`);await page.getByRole('button',{name:'开始新游戏 →',exact:true}).click();for(const item of course)await complete(page,item);await expect(page.getByRole('heading',{name:'你完成啦！'})).toBeVisible();}
 await gate(page,'/parent/history');for(const id of ['L009','S002','ST003'])await expect(page.getByText(`题目 ${id}`,{exact:true})).toBeVisible();
});
test('连续正式课程下一题刷新恢复后仍可完成',async({page})=>{
 test.setTimeout(120000);const course=await configure(page,question('S001'));expect(course.length).toBeGreaterThan(1);await complete(page,course[0]);await ready(page,course[1]);await page.reload();await ready(page,course[1]);for(const q of course.slice(1))await complete(page,q);await expect(page.getByRole('heading',{name:'你完成啦！'})).toBeVisible();await page.goto('/child');await expect(page.getByText(/今天完成 1 次/)).toBeVisible();
});
test('正式整包的教学漫画全部真实解码且不回退 SVG',async({page})=>{
 test.setTimeout(180000);await page.goto('/child');const images=Object.values(bank.manifest.images);expect(images.length).toBeGreaterThan(0);expect(images.every(item=>!item.src.endsWith('.svg'))).toBe(true);await decodeAssets(page,images);
});
test('历史演示链接统一进入正式首页且不创建演示数据库',async({page})=>{
 for(const legacy of ['/demo','/demo/library','/demo/child/module/listen']){await page.goto(legacy);await expect(page).toHaveURL(/\/child$/);await expect(page.getByRole('heading',{name:'今天想玩什么？',exact:true})).toBeVisible();await expect(page.getByText('草稿演示',{exact:true})).toHaveCount(0);}
 expect((await page.evaluate(()=>indexedDB.databases())).map(db=>db.name)).not.toContain('language-playground-demo');
});
