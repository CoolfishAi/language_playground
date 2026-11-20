import {expect,test} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {z} from 'zod';
import {parsePublishedBundle} from '../../src/lib/content/published-bundle';
import {attemptRecordSchema,rewardSchema,sessionSchema,settingRecordSchema} from '../../src/types/database';
import {bank,complete,configure,exportData,gate,ready} from '../fixtures/real-use-course';
import {contentCourses,contentFingerprint,questionReference} from '../fixtures/content-coverage';

const backupSchema=z.object({formatVersion:z.literal(1),sessions:z.array(sessionSchema),attempts:z.array(attemptRecordSchema),rewards:z.array(rewardSchema),settings:z.array(settingRecordSchema)});
type QuestionEvidence=ReturnType<typeof questionReference>&{attemptId:string;position:number;result:string;stars:number;promptAudioKey:string;promptPlayback:'started-paused-resumed-ended'|'audio-pending'};
interface CourseEvidence{
 key:string;
 sessionId:string;
 questionRefs:ReturnType<typeof questionReference>[];
 questions:QuestionEvidence[];
 checks:{result:boolean;resultReload:boolean;home:boolean;history:boolean;historyReload:boolean;export:boolean;themeIsolation:boolean};
 resultUrl?:string;
 resultScreenshot?:string;
 exportFile?:string;
 currentQuestion?:ReturnType<typeof questionReference>;
}

// Run this file only in the desktop Chromium project. The real-use suite owns
// representative cross-engine and responsive coverage; project config selects files.
for(const moduleId of ['listen','speak','story'] as const)test(`正式全库：${moduleId}全部题目从家长计划到整场、刷新、历史和导出`,async({page,browserName},info)=>{
 const courses=contentCourses(bank.questions,moduleId);
 const target=bank.questions.filter(question=>question.moduleId===moduleId);
 const audioMs=target.reduce((sum,question)=>sum+(bank.manifest.audio[question.prompt.audioKey]?.durationMs ?? 0),0);
 test.setTimeout(120_000+audioMs+target.length*15_000);
 expect(target.length,'Each formal module must have playable content').toBeGreaterThan(0);
 const sortedTarget=target.map(questionReference).sort((a,b)=>a.id.localeCompare(b.id));
 expect(courses.flatMap(course=>course.questions).map(questionReference).sort((a,b)=>a.id.localeCompare(b.id))).toEqual(sortedTarget);
 const consoleErrors:string[]=[];
 page.on('pageerror',error=>consoleErrors.push(error.message));
 page.on('console',message=>{if(message.type()==='error')consoleErrors.push(message.text());});
 const folder=resolve('output/playwright/all-content',info.project.name,moduleId);
 mkdirSync(folder,{recursive:true});
 const evidence={schemaVersion:1,project:info.project.name,browserName,viewport:page.viewportSize(),startedAt:new Date().toISOString(),finishedAt:'',status:'running',bundleSha256:contentFingerprint(bank),targetQuestions:target.map(questionReference),courses:[] as CourseEvidence[],consoleErrors};
 const persist=():void=>writeFileSync(resolve(folder,'coverage.json'),JSON.stringify(evidence,null,2));
 let passed=false;
 persist();
 try{
  const response=await page.request.get('/content/published.json');
  expect(response.ok()).toBe(true);
  expect(parsePublishedBundle(await response.json()),'The served formal bundle must match the test corpus').toEqual(bank);
  const completedIds:string[]=[];
  for(const course of courses){
   await test.step(course.key,async()=>{
    const questions=await configure(page,course.questions[0]);
    // 2026-11-20：一局同时包含计划模式与另一模式的题，会话按「计划模式在前」排序；此处只比较题目集合。
    expect([...questions.map(questionReference)].sort((a,b)=>a.id.localeCompare(b.id))).toEqual([...course.questions.map(questionReference)].sort((a,b)=>a.id.localeCompare(b.id)));
    const sessionId=new URL(page.url()).searchParams.get('session');
    if(!sessionId)throw new Error('The real start button did not create a session URL');
    const row:CourseEvidence={key:course.key,sessionId,questionRefs:questions.map(questionReference),questions:[],checks:{result:false,resultReload:false,home:false,history:false,historyReload:false,export:false,themeIsolation:false}};
    evidence.courses.push(row);persist();
    for(const question of questions){
     row.currentQuestion=questionReference(question);persist();
     await test.step(`${question.id}@v${question.version} ${question.type}`,async()=>{
      await ready(page,question);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      await complete(page,question,{playPrompt:true});
     });
    }
    const expectedStars=questions.reduce((sum,question)=>sum+question.rewardStars,0);
    await expect(page.getByRole('heading',{name:'你完成啦！',exact:true})).toBeVisible();
    await expect(page.getByLabel(`获得 ${expectedStars} 颗星星`,{exact:true})).toBeVisible();
    row.resultUrl=page.url();expect(new URL(row.resultUrl).searchParams.get('session')).toBe(sessionId);row.checks.result=true;
    await page.reload();await expect(page).toHaveURL(row.resultUrl);
    await expect(page.getByRole('heading',{name:'你完成啦！',exact:true})).toBeVisible();
    await expect(page.getByLabel(`获得 ${expectedStars} 颗星星`,{exact:true})).toBeVisible();row.checks.resultReload=true;
    row.resultScreenshot=resolve(folder,`${course.key.replaceAll(':','-')}-result.png`);
    await page.screenshot({path:row.resultScreenshot,fullPage:true});
    await page.getByRole('link',{name:'返回首页',exact:true}).click();
    await expect(page.getByRole('status')).toContainText(`今天完成 ${evidence.courses.length} 次`);row.checks.home=true;
    await gate(page,'/parent/history');
    for(const question of questions)await expect(page.getByText(`题目 ${question.id}`,{exact:true})).toBeVisible();row.checks.history=true;
    await page.reload();
    for(const question of questions)await expect(page.getByText(`题目 ${question.id}`,{exact:true})).toBeVisible();row.checks.historyReload=true;
    const backup=backupSchema.parse(await exportData(page));
    const session=backup.sessions.find(item=>item.id===sessionId);
    expect(session).toMatchObject({status:'completed',moduleId,difficulty:questions[0].difficulty,mode:questions[0].mode,questionRefs:questions.map(question=>({id:question.id,version:question.version}))});
    const attempts=backup.attempts.filter(attempt=>attempt.sessionId===sessionId).sort((a,b)=>a.position-b.position);
    expect(attempts.map(attempt=>({id:attempt.exerciseId,version:attempt.exerciseVersion}))).toEqual(questions.map(question=>({id:question.id,version:question.version})));
    expect(attempts).toHaveLength(questions.length);
    for(const [position,question] of questions.entries()){
     const attempt=attempts[position];
     expect(attempt).toMatchObject({position,result:'independent',stars:question.rewardStars,exerciseId:question.id,exerciseVersion:question.version});
     expect(backup.rewards.filter(reward=>reward.attemptId===attempt.id)).toEqual([expect.objectContaining({sessionId,stars:question.rewardStars})]);
     row.questions.push({...questionReference(question),attemptId:attempt.id,position,result:attempt.result,stars:attempt.stars,promptAudioKey:question.prompt.audioKey,promptPlayback:bank.manifest.audio[question.prompt.audioKey]?'started-paused-resumed-ended':'audio-pending'});
    }
    const settings=backup.settings.find(item=>item.key==='preferences');
    expect(settings?.value.modules[moduleId]).toMatchObject({enabled:true,difficulty:questions[0].difficulty,mode:questions[0].mode,themes:[questions[0].skillId]});row.checks.themeIsolation=true;
    completedIds.push(...questions.map(question=>question.id));
    expect(backup.sessions).toHaveLength(evidence.courses.length);
    expect(backup.attempts.map(attempt=>attempt.exerciseId).sort()).toEqual([...completedIds].sort());
    row.exportFile=resolve(folder,`${course.key.replaceAll(':','-')}-backup.json`);
    mkdirSync(dirname(row.exportFile),{recursive:true});writeFileSync(row.exportFile,JSON.stringify(backup,null,2));row.checks.export=true;
    delete row.currentQuestion;expect(consoleErrors).toEqual([]);persist();
   });
  }
  expect(evidence.courses.flatMap(course=>course.questions).map(({id,version,type})=>({id,version,type})).sort((a,b)=>a.id.localeCompare(b.id))).toEqual(sortedTarget);
  expect(consoleErrors).toEqual([]);
  passed=true;
 }finally{
  evidence.status=passed?'passed':'failed';evidence.finishedAt=new Date().toISOString();persist();
  await info.attach(`${moduleId}-all-content-coverage`,{path:resolve(folder,'coverage.json'),contentType:'application/json'});
 }
});
