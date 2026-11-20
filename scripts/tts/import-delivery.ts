import { createHash } from 'node:crypto';
import { mkdir, open, readFile, realpath, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { manifestSchema, validateBank } from '../../src/lib/content/schema.ts';
import { commonAudioSchema } from '../../src/lib/content/common-audio.ts';
import { collectTasks, taskHash, type AudioAssetIdentity, type Task, type TtsOutput } from './core.ts';
import type { QualityResult } from './batch.ts';
import { FileBatchStore } from './file-store.ts';
import { validateAudio, contentTypeOf, audioFormatOf, type AudioFormat } from './quality.ts';
import { audioDeliverySchema, voiceSelectionSchema, type VoiceSelection } from './delivery-schema.ts';

const digest = (value: string | Uint8Array): string => createHash('sha256').update(value).digest('hex');
export interface PreparedAudio { task:Task; request:AudioAssetIdentity; output:TtsOutput; quality:QualityResult; hash:string; contentHash:string; source:string; provider:string; model:string|null; providerVoiceId:string|null; speed:number|null; generatedAt:string|null; generatedDate:string|null; voiceSelection:VoiceSelection|null }

async function deliveryFile(root: string, file: string, extension: string): Promise<Buffer> {
 if (isAbsolute(file) || /[:?#\0]/.test(file) || file.split(/[\\/]/).some(part => part === '..' || part === '' || part === '.') || !file.toLowerCase().endsWith(extension)) throw new Error(`Unsafe delivery path: ${file}`);
 const actual = await realpath(join(root, file)); const rel = relative(root, actual);
 if (!rel || rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) throw new Error('Delivery path outside root');
 const info = await stat(actual);
 if (!info.isFile() || info.size < 1 || info.size > 20 * 1024 * 1024) throw new Error('Invalid delivery file size');
 return readFile(actual);
}

/** WAV and MP3 deliveries are both accepted; the file extension must match the real container. */
function deliveryFormat(file: string): AudioFormat {
 const format = audioFormatOf(file);
 if (!format) throw new Error(`Unsupported audio delivery format: ${file}`);
 return format;
}

/** Preflight all items before any manifest or asset write. */
export async function prepareAudioDelivery(raw:unknown, tasks:Task[], directory:string, validate:(output:TtsOutput)=>Promise<QualityResult> = validateAudio):Promise<PreparedAudio[]> {
 const receipt=audioDeliverySchema.parse(raw);
 const expected=new Map<string,string>();
 for(const task of tasks) {
  const text=task.text.trim().normalize('NFC');
  if(expected.has(task.key) && expected.get(task.key)!==text) throw new Error(`Conflicting source key: ${task.key}`);
  expected.set(task.key,text);
 }
 const root=await realpath(directory); const seen=new Set<string>(); const result:PreparedAudio[]=[];
 let selection:VoiceSelection|null=null;
 if (receipt.schemaVersion === 2) {
  const selectionBytes = await deliveryFile(root, receipt.voiceSelection.file, '.json');
  if (digest(selectionBytes) !== receipt.voiceSelection.sha256) throw new Error('Voice selection checksum mismatch');
  selection = voiceSelectionSchema.parse(JSON.parse(selectionBytes.toString('utf8')));
  if (selection.provider !== receipt.provider) throw new Error('Voice selection provider mismatch');
  if ((selection.providerVoiceId !== null && selection.providerVoiceId !== receipt.voiceId) || (selection.model !== null && selection.model !== receipt.model) || (selection.speed !== null && selection.speed !== receipt.speed)) throw new Error('Selected voice parameters mismatch');
  for (const sample of selection.referenceSamples) {
   const item = receipt.items.find(item => item.audioKey === sample.key);
   if (!item || item.sha256 !== sample.sha256 || item.text.trim().normalize('NFC') !== sample.text.trim().normalize('NFC')) throw new Error(`Selected sample mismatch: ${sample.key}`);
  }
 }
 const projectVoiceId = selection ? `sample-set:${digest(JSON.stringify([selection.provider, selection.referenceSamples.map(sample => [sample.key, sample.text.trim().normalize('NFC'), sample.sha256]).sort((a,b) => a[0].localeCompare(b[0], 'en'))]))}` : receipt.voiceId;
 if (!projectVoiceId) throw new Error('Missing confirmed voice identity');
 const prepare = async (item: (typeof receipt.items)[number]): Promise<PreparedAudio> => {
  if(seen.has(item.audioKey)) throw new Error(`Duplicate audio key: ${item.audioKey}`);
  seen.add(item.audioKey);
  const text=item.text.trim().normalize('NFC');
  if(expected.get(item.audioKey)!==text) throw new Error(`Audio text or key mismatch: ${item.audioKey}`);
  const format = deliveryFormat(item.file);
  const bytes=await deliveryFile(root,item.file,`.${format}`); const contentHash=digest(bytes);
  if(contentHash!==item.sha256) throw new Error(`Audio checksum mismatch: ${item.audioKey}`);
  const output:TtsOutput={bytes,contentType:contentTypeOf(format)}; const quality=await validate(output);
  if(!Number.isSafeInteger(quality.durationMs) || quality.durationMs<1) throw new Error(`Invalid duration: ${item.audioKey}`);
  const request:AudioAssetIdentity={locale:'zh-CN',voiceId:projectVoiceId};
  const hash = receipt.schemaVersion === 1 ? taskHash({text,...request,speed:receipt.speed,format,provider:receipt.provider}) : digest(JSON.stringify(['file-import-v2',text,request,receipt.source,receipt.provider,receipt.model,receipt.voiceId,receipt.speed,receipt.generatedAt,receipt.generatedDate,selection]));
  return {task:{key:item.audioKey,text},request,output,quality,hash,contentHash,source:receipt.source,provider:receipt.provider,model:receipt.schemaVersion === 2 ? receipt.model : null,providerVoiceId:receipt.voiceId,speed:receipt.speed,generatedAt:receipt.generatedAt,generatedDate:receipt.schemaVersion === 2 ? receipt.generatedDate : null,voiceSelection:selection};
 };
 for (let offset = 0; offset < receipt.items.length; offset += 4) result.push(...await Promise.all(receipt.items.slice(offset, offset + 4).map(prepare)));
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
   const provenance={schemaVersion:2,kind:'source-receipt',audioKey:item.task.key,text:item.task.text,source:item.source,provider:item.provider,voiceId:item.request.voiceId,providerVoiceId:item.providerVoiceId,model:item.model,speed:item.speed,generatedAt:item.generatedAt,generatedDate:item.generatedDate,sha256:item.contentHash,voiceSelection:item.voiceSelection,audioReviewStatus:'pending'};
   const serialized=JSON.stringify(provenance,null,2)+'\n';
   const receiptHash=createHash('sha256').update(serialized).digest('hex');
   const path=join(provenanceDir,`${item.hash}-${item.contentHash}-${receiptHash}.json`);
   try { await writeFile(path,serialized,{flag:'wx'}); } catch(error:unknown) {
    if(!(error instanceof Error && 'code' in error && error.code==='EEXIST') || (await readFile(path,'utf8')).replace(/\r\n/g,'\n')!==serialized) throw error;
   }
   const matches=latest && latest.text===item.task.text && latest.locale===item.request.locale && latest.voiceId===item.request.voiceId && latest.provider===item.provider && latest.contentHash===item.contentHash && latest.durationMs===item.quality.durationMs;
   if(matches && await store.isReusable(item.task.key,item.hash)) { console.log(`${item.task.key}: reused`);continue; }
   await store.commit(item.task,item.hash,item.request,item.output,item.quality);console.log(`${item.task.key}: imported draft`);
  }
 } finally { await lock.close();await rm(lockPath,{force:true}); }
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) run().catch((error:unknown)=>{console.error(error instanceof Error?error.message:'Audio import failed');process.exitCode=1;});
