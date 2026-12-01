// @vitest-environment node
import {cpSync,mkdirSync,mkdtempSync,readFileSync,rmSync,symlinkSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename,dirname,join,resolve} from 'node:path';
import {describe,expect,it} from 'vitest';
import {prepareReviewKit,writeReviewKit} from '../../../scripts/qa/prepare-review-kit';
import {parsePublishedBundle} from '../../../src/lib/content/published-bundle';
import {collectReferences} from '../../../src/lib/content/assets';

const current=():ReturnType<typeof parsePublishedBundle>=>parsePublishedBundle(JSON.parse(readFileSync('public/content/published.json','utf8')));
// 2026-12-01 去重：源题库 208 题、正式包 167 题，差额 41 题在 retired.json 中显式声明为退役重复题，
// 由 pendingExerciseIds 传入，避免把“漏编题”当成“已退役题”放过。
const pendingBatch: string[] = (JSON.parse(readFileSync('content/demo/retired.json','utf8')) as {entries:{id:string}[]}).entries.map(entry=>entry.id);
const pendingOptions = { pendingExerciseIds: pendingBatch };
function withFixture(check:(root:string,bundle:ReturnType<typeof parsePublishedBundle>)=>void):void{
 const root=mkdtempSync(join(tmpdir(),'language-check-materials-'));
 const write=(path:string,value:string):void=>{mkdirSync(dirname(join(root,path)),{recursive:true});writeFileSync(join(root,path),value);};
 const formal=current();
 const original=formal.questions.find(question=>question.moduleId==='listen');
 if(!original)throw new Error('Formal corpus needs a listening question');
 const question={...original,id:'NEW-NO-LEDGER',version:original.version+1};
 const references=collectReferences(question);
 const bundle=parsePublishedBundle({version:1,questions:[question],manifest:{version:formal.manifest.version,images:Object.fromEntries(references.filter(ref=>ref.kind==='images').map(ref=>[ref.key,formal.manifest.images[ref.key]])),audio:Object.fromEntries([...references.filter(ref=>ref.kind==='audio').map(ref=>[ref.key,formal.manifest.audio[ref.key]]),['common.encourage.v1',formal.manifest.audio['common.encourage.v1']]]),animations:{}}});
 write('public/content/published.json',JSON.stringify(bundle));
 write('content/manifest.json',JSON.stringify(bundle.manifest));
 write('content/reviews/ledger.json',JSON.stringify({formatVersion:1,entries:[]}));
 write('content/question-bank/listen.json',JSON.stringify([{...question,status:'draft'}]));
 write('content/question-bank/speak.json','[]');write('content/question-bank/story.json','[]');
 for(const asset of [...Object.values(bundle.manifest.images),...Object.values(bundle.manifest.audio)]){mkdirSync(dirname(join(root,'public'+asset.src)),{recursive:true});cpSync(resolve('public'+asset.src),join(root,'public'+asset.src));}
 write('src/fixture.ts','export const fixture=true;');
 for(const path of ['next.config.ts','package.json','pnpm-lock.yaml','tsconfig.json','scripts/qa/prepare-review-kit.ts'])write(path,'fixture');
 try{check(root,bundle);}finally{rmSync(root,{recursive:true,force:true});}
}

describe('正式内容只读检查材料',()=>{
 it('按当前正式资源动态生成独立空检查项、正式模块链接和版本快照',()=>{
  const formal=current();const kit=prepareReviewKit(resolve('.'),'http://127.0.0.1:3100',pendingOptions);
  expect(kit.snapshot.audio).toHaveLength(Object.keys(formal.manifest.audio).length);
  expect(kit.snapshot.questions.map(question=>({id:question.id,version:question.version}))).toEqual(formal.questions.map(question=>({id:question.id,version:question.version})));
  expect(kit.files['content-checks.csv'].split('\n')).toHaveLength(formal.questions.length*6+2);
  expect(kit.snapshot.questions.every(question=>question.checks.every(check=>check.status==='pending' && check.evidence===''))).toBe(true);
  expect(kit.snapshot.questions.every(question=>/^[a-f0-9]{64}$/.test(question.questionHash))).toBe(true);
  expect(kit.snapshot.audio.every(audio=>/^[a-f0-9]{64}$/.test(audio.sha256))).toBe(true);
  expect(kit.files['index.html']).toContain('<audio controls preload="none"');
  expect(kit.files['index.html']).not.toContain('autoplay');
  for(const text of [kit.files['index.html'],kit.files['README.md'],kit.files['content-checks.csv']]){
   expect(text).not.toMatch(/href="[^"]*\/demo\/|single=1|正式包仍未发布|正式批准仍由|审批门槛/);
  }
  expect(kit.files['README.md']).toContain('不作为内容使用或发布门槛');
  expect(prepareReviewKit(resolve('.'),'http://127.0.0.1:3100',pendingOptions).snapshot.fingerprint).toBe(kit.snapshot.fingerprint);
  const lan=prepareReviewKit(resolve('.'),'http://192.168.110.199:3300',pendingOptions);
  expect(lan.snapshot.fingerprint).not.toBe(kit.snapshot.fingerprint);
  expect(lan.files['index.html']).toContain('http://192.168.110.199:3300/child/module/listen');
 },60_000);
 it('新正式题不需要历史台账项或demo文件，源题状态可提升，历史记录保持只读',()=>withFixture((root,bundle)=>{
  const ledger=readFileSync(join(root,'content/reviews/ledger.json'),'utf8');
  const kit=prepareReviewKit(root,'http://127.0.0.1:3100');
  expect(kit.snapshot.questions).toHaveLength(bundle.questions.length);
  expect(kit.snapshot.questions[0]).toMatchObject({id:'NEW-NO-LEDGER',version:bundle.questions[0].version});
  expect(kit.snapshot.questions[0].checks.every(check=>check.status==='pending' && check.evidence==='')).toBe(true);
  expect(readFileSync(join(root,'content/reviews/ledger.json'),'utf8')).toBe(ledger);
  expect(kit.files['index.html']).toContain('/child/module/listen');
  expect(kit.files['index.html']).toContain(`${Object.keys(bundle.manifest.audio).length} 条音频检查空表`);
  expect(kit.files['index.html']).toContain(`${bundle.questions.length} 题六项检查表`);
  expect(kit.files['README.md']).not.toMatch(/141 条|70 题|420 项/);
  rmSync(join(root,'content/reviews/ledger.json'));
  expect(prepareReviewKit(root,'http://127.0.0.1:3100').snapshot.questions).toEqual(kit.snapshot.questions);
 }));
 it('拒绝正式题内容或版本与源题不一致，也拒绝正式包漏掉源题',()=>withFixture((root,bundle)=>{
  const source=join(root,'content/question-bank/listen.json');
  writeFileSync(source,JSON.stringify([{...bundle.questions[0],version:bundle.questions[0].version+1}]));
  expect(()=>prepareReviewKit(root,'http://127.0.0.1:3100')).toThrow(/正式题目与原题不一致/);
  writeFileSync(source,JSON.stringify([{...bundle.questions[0],prompt:{...bundle.questions[0].prompt,text:'changed'}}]));
  expect(()=>prepareReviewKit(root,'http://127.0.0.1:3100')).toThrow(/正式题目与原题不一致/);
  writeFileSync(source,JSON.stringify([...bundle.questions,{...bundle.questions[0],id:'MISSING-FROM-FORMAL'}]));
  expect(()=>prepareReviewKit(root,'http://127.0.0.1:3100')).toThrow(/正式题目与原题不一致/);
 }));
 it('拒绝资源哈希失配和非法资源路径',()=>withFixture((root,bundle)=>{
  const audio=Object.values(bundle.manifest.audio)[0];const file=join(root,'public'+audio.src);const bytes=readFileSync(file);
  writeFileSync(file,Buffer.concat([bytes,Buffer.from('changed')]));
  expect(()=>prepareReviewKit(root,'http://127.0.0.1:3100')).toThrow(/音频文件指纹不一致/);
  writeFileSync(file,bytes);
  audio.src='/assets/../outside.mp3';writeFileSync(join(root,'public/content/published.json'),JSON.stringify(bundle));
  expect(()=>prepareReviewKit(root,'http://127.0.0.1:3100')).toThrow(/非法资源路径/);
 }));
 it('拒绝源文件目录符号链接及越界资源链接',()=>withFixture((root,bundle)=>{
  const external=mkdtempSync(join(tmpdir(),'language-check-outside-'));
  try{
   writeFileSync(join(external,'external.ts'),'outside');
   symlinkSync(external,join(root,'src/linked'),'junction');
   expect(()=>prepareReviewKit(root,'http://127.0.0.1:3100')).toThrow(/链接|越界/);
   rmSync(join(root,'src/linked'));
   const asset=Object.values(bundle.manifest.audio)[0];const path=join(root,'public'+asset.src);const target=join(external,'outside.mp3');
   cpSync(path,target);rmSync(path);
   try{
    // Unix / 特权进程：直接把音频文件替换为指向外部的符号链接。
    symlinkSync(target,path,'file');
   }catch{
    // Windows 普通进程没有创建文件符号链接的权限（EEXIST/EPERM）：退化为把资产
    // 父目录整体替换为指向外部的目录联接（junction，无需特权），资产 realpath
    // 同样越界，覆盖同一个「文件越界」拒绝逻辑。
    const dir=dirname(path);
    cpSync(target,join(external,'fallback',basename(path)));
    rmSync(dir,{recursive:true,force:true});
    symlinkSync(join(external,'fallback'),dir,'junction');
   }
   expect(()=>prepareReviewKit(root,'http://127.0.0.1:3100')).toThrow(/链接|越界/);
  }finally{rmSync(external,{recursive:true,force:true});}
 }));
 it('拒绝非本机明文远程地址、带路径的地址和覆盖已填写结果',()=>{
  expect(()=>prepareReviewKit(resolve('.'),'http://example.com')).toThrow();
  expect(()=>prepareReviewKit(resolve('.'),'http://127.0.0.1:3100/path')).toThrow();
  withFixture(root=>{
   const kit=prepareReviewKit(root,'http://127.0.0.1:3100');const folder=mkdtempSync(join(tmpdir(),'language-review-output-'));
   try{
    const directory=writeReviewKit(kit,folder);const file=join(directory,'audio-checks.csv');writeFileSync(file,'已有检查记录，保留');
    expect(()=>writeReviewKit(kit,folder)).toThrow(/已存在/);expect(readFileSync(file,'utf8')).toBe('已有检查记录，保留');
   }finally{rmSync(folder,{recursive:true,force:true});}
  });
 });
});
