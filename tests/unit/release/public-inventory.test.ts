// @vitest-environment node
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { auditPublicAssets, renderInventoryMarkdown } from '../../../scripts/release/public-inventory';
import listen from '../../../content/question-bank/listen.json';
import { exerciseSchema } from '../../../src/lib/content/schema';

const sha = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');
const png = Buffer.from([137,80,78,71,13,10,26,10]);
const audio = Buffer.from('ID3isolated test fixture, not actual speech');
const script = resolve('scripts/release/public-inventory.ts');

function fixture(run: (root: string, writeJson: (path: string, value: unknown) => void) => void): void {
 const question = exerciseSchema.parse(listen[0]);
 if (question.type !== 'picture_select') throw new Error('Expected picture selection fixture');
 const parent = realpathSync(tmpdir());
 const root = realpathSync(mkdtempSync(join(parent, 'public-inventory-')));
 const writeJson = (path: string, value: unknown): void => {
  mkdirSync(dirname(join(root,path)),{recursive:true}); writeFileSync(join(root,path),JSON.stringify(value));
 };
 const image = {src:'/assets/demo/one.png',alt:'fixture',width:1,height:1,version:1,status:'draft'};
 const speech = {src:'/assets/demo-audio/one.mp3',text:question.prompt.text,locale:'zh-CN',voiceId:'fixture',provider:'fixture',durationMs:1,contentHash:sha(audio),version:1,status:'draft'};
 const publishedImage = {...image, status:'published'};
 const publishedSpeech = {...speech, status:'published'};
 const publishedQuestion = {...question, status:'published', review:{reviewedAt:'2026-01-01T00:00:00Z',reviewer:'fixture'}};
 const manifest = {version:1,images:Object.fromEntries(question.options.map(o=>[o.imageKey,image])),audio:{[question.prompt.audioKey]:speech,'common.encourage.v1':{...speech,text:'太棒啦！'}}};
 try {
  mkdirSync(join(root,'public/assets/demo'),{recursive:true}); mkdirSync(join(root,'public/assets/demo-audio'),{recursive:true});
  mkdirSync(join(root,'public/assets/audio'),{recursive:true}); mkdirSync(join(root,'public/assets/images'),{recursive:true});
  writeFileSync(join(root,'public/assets/demo/one.png'),png); writeFileSync(join(root,'public/assets/demo-audio/one.mp3'),audio);
  writeFileSync(join(root,'public/assets/audio/original.wav'),'RIFForiginal'); writeFileSync(join(root,'public/assets/audio/delivery.csv'),'fixture');
  writeFileSync(join(root,'public/assets/images/source.svg'),'<svg/>'); writeFileSync(join(root,'public/assets/demo/prepared.png'),png);
  writeJson('public/content/published.json',{version:1,questions:[publishedQuestion],manifest:{version:1,images:Object.fromEntries(question.options.map(o=>[o.imageKey,publishedImage])),audio:{[question.prompt.audioKey]:publishedSpeech,'common.encourage.v1':{...publishedSpeech,text:'太棒啦！'}}}});
  writeJson('content/manifest.json',{...manifest,images:{...manifest.images,'prepared':{...image,src:'/assets/demo/prepared.png'}}});
  writeJson('content/characters/catalog.json',{version:1,characters:{'child-girl':{poses:{portrait:{src:image.src}}}}});
  writeJson('content/illustrations/library.json',{version:1,images:{'ui-mascot':{src:image.src,sha256:sha(png),status:'draft'}}});
  run(root,writeJson);
 } finally {
  if(realpathSync(root)!==root || dirname(root)!==parent || !basename(root).startsWith('public-inventory-'))throw new Error('Unsafe fixture cleanup');
  rmSync(root,{recursive:true,force:true});
 }
}

describe('deployment public asset inventory',()=>{
 it('deduplicates actual URLs, preserves draft status and never infers release approval',()=>fixture(root=>{
  const report=auditPublicAssets(root);
  expect(report.summary).toMatchObject({publishedQuestions:1,runtimeFiles:3,excludedFiles:4});
  expect(report.releaseDecision).toBe('not-evaluated');
  const image=report.runtime.find(file=>file.src==='/assets/demo/one.png')!;
  expect(image.sha256).toBe(sha(png)); expect(image.roles).toEqual(['character-library','illustration-library','published']); expect(image.statuses).toEqual(['draft','published']); // M24：同一 URL 现在同时登记草稿（源清单）与正式状态
  expect(report.excluded.map(file=>file.reason).sort()).toEqual(['delivery-metadata','original-audio','registered-unused','svg-source']);
  expect(renderInventoryMarkdown(report)).toContain('不代表内容审批或部署完成');
 }));
 it('fails on missing, changed or invalid runtime media',()=>{
  fixture(root=>{rmSync(join(root,'public/assets/demo/one.png'));expect(()=>auditPublicAssets(root)).toThrow(/missing|缺失/i);});
  fixture(root=>{writeFileSync(join(root,'public/assets/demo-audio/one.mp3'),'ID3changed');expect(()=>auditPublicAssets(root)).toThrow(/hash|哈希/i);});
  fixture(root=>{writeFileSync(join(root,'public/assets/demo/one.png'),'not an image');expect(()=>auditPublicAssets(root)).toThrow(/format|格式/i);});
 });
 it('rejects traversal and archive files referenced by UI metadata',()=>{
  for(const src of ['/assets/../outside.png','//host/image.png','/assets/audio/original.wav','/assets/audio/delivery.csv'])fixture((root,writeJson)=>{
   writeJson('content/characters/catalog.json',{version:1,characters:{girl:{poses:{portrait:{src}}}}});
   expect(()=>auditPublicAssets(root)).toThrow();
  });
 });
 it('rejects linked public directories without following their contents',()=>fixture(root=>{
  const target=join(root,'outside');mkdirSync(target);writeFileSync(join(target,'keep.txt'),'private fixture');
  symlinkSync(target,join(root,'public/linked'),process.platform==='win32'?'junction':'dir');
  expect(()=>auditPublicAssets(root)).toThrow(/link|链接/i);
  expect(readFileSync(join(target,'keep.txt'),'utf8')).toBe('private fixture');
 }));
 it('runs the native CLI, writes only ignored reports and rejects unknown arguments',()=>fixture(root=>{
  const before=readFileSync(join(root,'public/content/published.json'));
  const result=spawnSync(process.execPath,['--experimental-strip-types',script],{cwd:root,encoding:'utf8',timeout:15000});
  expect(result.status,result.stderr).toBe(0);
  expect(readdirSync(join(root,'output/release')).sort()).toEqual(['public-inventory.json','public-inventory.md']);
  expect(JSON.parse(readFileSync(join(root,'output/release/public-inventory.json'),'utf8')).summary.runtimeFiles).toBe(3);
  expect(readFileSync(join(root,'public/content/published.json'))).toEqual(before);
  const invalid=spawnSync(process.execPath,['--experimental-strip-types',script,'--approve'],{cwd:root,encoding:'utf8',timeout:15000});
  expect(invalid.status).toBe(1);
 }),20000);
 it('refuses a linked report destination',()=>fixture(root=>{
  const outside=join(root,'outside');mkdirSync(outside);
  symlinkSync(outside,join(root,'output'),process.platform==='win32'?'junction':'dir');
  const result=spawnSync(process.execPath,['--experimental-strip-types',script],{cwd:root,encoding:'utf8',timeout:15000});
  expect(result.status).toBe(1);expect(readdirSync(outside)).toEqual([]);
 }),20000);
 it('covers the real 208-question catalog without WAV, source SVG or delivery archives',()=>{
  const ledger=readFileSync('content/reviews/ledger.json');
  const report=auditPublicAssets(process.cwd());
  expect(report.summary).toMatchObject({publishedQuestions:208});
  // 2026-11-18 课程侧补齐 194 条运行时 MP3 后，发布包运行时音频为 430 条（429 个题库 audioKey + common.encourage.v1）
  expect(report.runtime.filter(file=>file.roles.includes('published') && file.src.endsWith('.mp3'))).toHaveLength(430);
  expect(report.runtime.some(file=>/\.(wav|zip)$|\/assets\/images\//i.test(file.src))).toBe(false);
  expect(report.runtime.filter(file=>/stg001-garden-/.test(file.src))).toHaveLength(4);
  // 2026-11-17 两批补齐后，原始交付 WAV 共 430 个（429 个题库 audioKey + common.encourage.v1）
  expect(report.excluded.filter(file=>file.reason==='original-audio')).toHaveLength(430);
  expect(report.sources).toHaveLength(4); // M24：demo.json 移除后为 4 个清单来源
  expect(readFileSync('content/reviews/ledger.json')).toEqual(ledger);
 },20000);
});
