import { mkdirSync, readFileSync, existsSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { z } from 'zod';
import { validateBank, manifestSchema } from '../../src/lib/content/schema.ts';
import { demoAudioCatalogSchema } from '../../src/lib/content/demo-audio.ts';
import { audioTextEntries } from '../../src/lib/content/audio-text.ts';
import { validateMp3 } from './quality.ts';
import { publicChecks } from '../release/validate-candidate.ts';

const read=(file:string):unknown=>JSON.parse(readFileSync(file,'utf8'));
const sha=(bytes:Uint8Array):string=>createHash('sha256').update(bytes).digest('hex');
function pcmHash(path:string):string {
 const result=spawnSync('ffmpeg',['-v','error','-xerror','-i',path,'-f','s16le','-acodec','pcm_s16le','-ar','44100','-ac','1','-'],{maxBuffer:16*1024*1024,timeout:30000,windowsHide:true});
 if(result.status!==0)throw new Error(`Audio decode failed: ${result.error?.message ?? result.stderr.toString()}`);
 return sha(result.stdout);
}
try {
 const bank=validateBank(['listen','speak','story'].flatMap(name=>z.array(z.unknown()).parse(read(`content/question-bank/${name}.json`))));
 const manifest=manifestSchema.parse(read('content/manifest.json'));
 const catalog=demoAudioCatalogSchema.parse(read('content/demo/audio.json'));
 const checks=publicChecks('public'); const root='output/qa/p03/audio-reuse';mkdirSync(root,{recursive:true});
 const items=[];
 for(const q of bank.filter(q=>q.mode==='generalization')) for(const [index,entry] of audioTextEntries(q).entries()) {
  if(!/^[A-Za-z0-9._-]+$/.test(q.id))throw new Error('Unsafe exercise ID');
  const original=manifest.audio[entry.key]; const demo=catalog.items.find(item=>item.key===entry.key);
  if(!original || !demo || original.text!==entry.text || demo.text!==entry.text || checks.fileHash(original.src)!==original.contentHash || checks.fileHash(demo.src)!==demo.sha256)throw new Error(`Exact audio reuse failed: ${entry.key}`);
  const source=resolve(`public${original.src}`); const output=`${root}/${q.id}-${index+1}.mp3`;
  if(!existsSync(output)) {
   const result=spawnSync('ffmpeg',['-v','error','-n','-i',source,'-map','0:a:0','-map_metadata','-1','-c:a','copy',output],{encoding:'utf8',timeout:30000,windowsHide:true});
   if(result.status!==0)throw new Error(`MP3 stream copy failed: ${result.error?.message ?? result.stderr}`);
  }
  const bytes=readFileSync(output);const quality=await validateMp3({bytes,contentType:'audio/mpeg'});
  const sourcePcm=pcmHash(source);if(pcmHash(output)!==sourcePcm)throw new Error('Stream copy changed decoded speech');
  items.push({exerciseId:q.id,audioKey:entry.key,text:entry.text,source:original.src,sourceSha256:original.contentHash,provider:original.provider,voiceId:original.voiceId,output,sha256:sha(bytes),durationMs:quality.durationMs,pcmSha256:sourcePcm,operation:'ffmpeg stream copy; identical decoded PCM; no new speech synthesis',reviewStatus:'pending'});
 }
 const story=validateBank(read('content/task-delivery/05-generalization/story.json'));
 const unavailable=story.flatMap(audioTextEntries).filter(entry=>!catalog.items.some(item=>item.text===entry.text)).map(entry=>({...entry,status:'requires-new-source-recording',missingCharacters:[...new Set([...entry.text].filter(char=>/\p{Script=Han}/u.test(char) && !catalog.items.some(item=>item.text.includes(char))))]}));
 writeFileSync('content/task-delivery/05-generalization/audio-reuse-proof.json',JSON.stringify({version:1,kind:'exact-existing-speech-reuse',sourceCatalog:'content/demo/audio.json',items,unavailable},null,2)+'\n');
 console.log(`Exact speech reuse: ${items.length}; missing new recordings: ${unavailable.length}`);
} catch(error) {console.error(error);process.exitCode=1;}
