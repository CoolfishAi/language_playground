import { createHash } from 'node:crypto';
import { mkdir, open, readFile, realpath, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { manifestSchema, validateBank } from '../../src/lib/content/schema.ts';
import { commonAudioSchema } from '../../src/lib/content/common-audio.ts';
import { collectTasks, taskHash, type Task, type TtsOutput, type TtsRequest } from './core.ts';
import type { QualityResult } from './batch.ts';
import { FileBatchStore } from './file-store.ts';
import { validateMp3 } from './quality.ts';

const receiptSchema = z.strictObject({
 schemaVersion:z.literal(1), source:z.literal('GPT'), provider:z.string().trim().min(1), voiceId:z.string().trim().min(1),
 speed:z.number().finite().positive(), generatedAt:z.iso.datetime(),
 items:z.array(z.strictObject({audioKey:z.string().regex(/^(common|listen|speak|story)\.[A-Za-z0-9._-]+\.v[1-9][0-9]*$/),text:z.string().min(1),file:z.string().min(1),sha256:z.string().regex(/^[a-f0-9]{64}$/)})).min(1),
});
type Receipt = z.infer<typeof receiptSchema>;
export interface PreparedAudio { task:Task; request:TtsRequest; output:TtsOutput; quality:QualityResult; hash:string; contentHash:string; provider:string; generatedAt:string }

/** Preflight all items before any manifest or asset write. */
export async function prepareAudioDelivery(raw:unknown, tasks:Task[], directory:string, validate:(output:TtsOutput)=>Promise<QualityResult> = validateMp3):Promise<PreparedAudio[]> {
 const receipt:Receipt=receiptSchema.parse(raw);
 const expected=new Map<string,string>();
 for(const task of tasks) {
  const text=task.text.trim().normalize('NFC');
  if(expected.has(task.key) && expected.get(task.key)!==text) throw new Error(`Conflicting source key: ${task.key}`);
  expected.set(task.key,text);
 }
 const root=await realpath(directory); const seen=new Set<string>(); const result:PreparedAudio[]=[];
 for(const item of receipt.items) {
  if(seen.has(item.audioKey)) throw new Error(`Duplicate audio key: ${item.audioKey}`);
  seen.add(item.audioKey);
  const text=item.text.trim().normalize('NFC');
  if(expected.get(item.audioKey)!==text) throw new Error(`Audio text or key mismatch: ${item.audioKey}`);
  if(isAbsolute(item.file) || item.file.split(/[\\/]/).some(part=>part==='..' || part==='' || part==='.') || !item.file.toLowerCase().endsWith('.mp3')) throw new Error(`Unsafe audio path: ${item.audioKey}`);
  const actual=await realpath(join(root,item.file)); const rel=relative(root,actual);
  if(!rel || rel==='..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) throw new Error(`Audio path outside delivery: ${item.audioKey}`);
  const info=await stat(actual); if(!info.isFile() || info.size<1 || info.size>20*1024*1024) throw new Error(`Invalid audio size: ${item.audioKey}`);
  const bytes=await readFile(actual); const contentHash=createHash('sha256').update(bytes).digest('hex');
  if(contentHash!==item.sha256) throw new Error(`Audio checksum mismatch: ${item.audioKey}`);
  const output:TtsOutput={bytes,contentType:'audio/mpeg'}; const quality=await validate(output);
  if(!Number.isSafeInteger(quality.durationMs) || quality.durationMs<1) throw new Error(`Invalid duration: ${item.audioKey}`);
  const request:TtsRequest={text,locale:'zh-CN',voiceId:receipt.voiceId,speed:receipt.speed,format:'mp3'};
  result.push({task:{key:item.audioKey,text},request,output,quality,hash:taskHash({...request,provider:receipt.provider}),contentHash,provider:receipt.provider,generatedAt:receipt.generatedAt});
 }
 return result;
}

async function run():Promise<void> {
 const args=process.argv.slice(2); const apply=args.includes('--apply');
 const paths=args.filter(arg=>arg!=='--apply' && arg!=='--dry-run');
 if(paths.length!==1 || (apply && args.includes('--dry-run')) || args.some(arg=>arg.startsWith('--') && arg!=='--apply' && arg!=='--dry-run')) throw new Error('Usage: node --experimental-strip-types scripts/tts/import-delivery.ts <receipt.json> [--dry-run|--apply]');
 const root=process.cwd();const receiptPath=resolve(paths[0]);
 const raw:unknown=JSON.parse(await readFile(receiptPath,'utf8'));const all:unknown[]=[];
 for(const name of ['listen','speak','story']) { const value:unknown=JSON.parse(await readFile(join(root,'content','question-bank',`${name}.json`),'utf8'));if(!Array.isArray(value)) throw new Error(`Invalid bank: ${name}`);all.push(...value); }
 const common=commonAudioSchema.parse(JSON.parse(await readFile(join(root,'content','common-audio.json'),'utf8')));
 const tasks=collectTasks(validateBank(all).map(q=>({...q,status:'draft' as const})),[common.encouragement]);
 const plan=await prepareAudioDelivery(raw,tasks,dirname(receiptPath));
 const manifestPath=join(root,'content','manifest.json');const manifest=manifestSchema.parse(JSON.parse(await readFile(manifestPath,'utf8')));
 for(const item of plan) if(manifest.audio[item.task.key] && manifest.audio[item.task.key].status!=='draft') throw new Error(`Non-draft audio cannot be replaced: ${item.task.key}`);
 if(!apply) { console.log(`Validated ${plan.length} files; dry-run, no project files written.`);return; }
 // This lock coordinates only importers using this CLI; other manifest writers must be stopped separately.
 const lockPath=join(root,'content','.audio-import.lock');const lock=await open(lockPath,'wx');
 try {
  const store=new FileBatchStore(root,plan[0].provider);
  const provenanceDir=join(root,'content','audio-import-receipts');await mkdir(provenanceDir,{recursive:true});
  for(const item of plan) {
   const latest=manifestSchema.parse(JSON.parse(await readFile(manifestPath,'utf8'))).audio[item.task.key];
   if(latest && latest.status!=='draft') throw new Error(`Non-draft audio cannot be replaced: ${item.task.key}`);
   const provenance={schemaVersion:1,kind:'source-receipt',audioKey:item.task.key,text:item.task.text,source:'GPT',provider:item.provider,voiceId:item.request.voiceId,speed:item.request.speed,generatedAt:item.generatedAt,sha256:item.contentHash};
   const serialized=JSON.stringify(provenance,null,2)+'\n';
   const receiptHash=createHash('sha256').update(serialized).digest('hex');
   const path=join(provenanceDir,`${item.hash}-${item.contentHash}-${receiptHash}.json`);
   try { await writeFile(path,serialized,{flag:'wx'}); } catch(error:unknown) {
    if(!(error instanceof Error && 'code' in error && error.code==='EEXIST') || await readFile(path,'utf8')!==serialized) throw error;
   }
   const matches=latest && latest.text===item.task.text && latest.locale===item.request.locale && latest.voiceId===item.request.voiceId && latest.provider===item.provider && latest.contentHash===item.contentHash && latest.durationMs===item.quality.durationMs;
   if(matches && await store.isReusable(item.task.key,item.hash)) { console.log(`${item.task.key}: reused`);continue; }
   await store.commit(item.task,item.hash,item.request,item.output,item.quality);console.log(`${item.task.key}: imported draft`);
  }
 } finally { await lock.close();await rm(lockPath,{force:true}); }
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) run().catch((error:unknown)=>{console.error(error instanceof Error?error.message:'Audio import failed');process.exitCode=1;});
