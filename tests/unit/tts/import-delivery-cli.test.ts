import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';

const exec = promisify(execFile);
describe('offline audio import CLI', () => {
 it('defaults to read-only, imports as draft, preserves provenance and reuses exact files', async () => {
  const dir=await mkdtemp(join(tmpdir(),'audio-import-test-')); const project=process.cwd();
  try {
   await mkdir(join(dir,'content','question-bank'),{recursive:true});
   for(const name of ['listen','speak','story']) await cp(join(project,'content','question-bank',`${name}.json`),join(dir,'content','question-bank',`${name}.json`));
   await cp(join(project,'content','common-audio.json'),join(dir,'content','common-audio.json'));
   const original=JSON.stringify({version:1,images:{},audio:{},animations:{}}); await writeFile(join(dir,'content','manifest.json'),original);
   const audio=await readFile(join(project,'tests','fixtures','child','test-tone.mp3'));await writeFile(join(dir,'sample.mp3'),audio);
   const receipt={schemaVersion:1,source:'GPT',provider:'fixture',voiceId:'test-only',speed:1,generatedAt:'2026-11-13T00:00:00.000Z',items:[{audioKey:'listen.L001.prompt.v1',text:'请找到小猫',file:'sample.mp3',sha256:createHash('sha256').update(audio).digest('hex')}]};
   await writeFile(join(dir,'receipt.json'),JSON.stringify(receipt));
   const script=resolve(project,'scripts/tts/import-delivery.ts'); const command=(...args:string[])=>exec(process.execPath,['--experimental-strip-types',script,join(dir,'receipt.json'),...args],{cwd:dir});
   expect((await command()).stdout).toContain('dry-run'); expect(await readFile(join(dir,'content','manifest.json'),'utf8')).toBe(original);
   const corrupt=Buffer.from('not an mp3'); await writeFile(join(dir,'corrupt.mp3'),corrupt);
   await writeFile(join(dir,'receipt.json'),JSON.stringify({...receipt,items:[{...receipt.items[0],file:'corrupt.mp3',sha256:createHash('sha256').update(corrupt).digest('hex')}]}));
   await expect(command()).rejects.toThrow(); expect(await readFile(join(dir,'content','manifest.json'),'utf8')).toBe(original);
   await writeFile(join(dir,'receipt.json'),JSON.stringify(receipt));
   expect((await command('--apply')).stdout).toContain('imported draft');
   const manifest=JSON.parse(await readFile(join(dir,'content','manifest.json'),'utf8'));expect(manifest.audio[receipt.items[0].audioKey]).toMatchObject({status:'draft',text:receipt.items[0].text,provider:'fixture',voiceId:'test-only'});
   const receipts=await readdir(join(dir,'content','audio-import-receipts')); expect(receipts).toHaveLength(1);
   const provenance=JSON.parse(await readFile(join(dir,'content','audio-import-receipts',receipts[0]),'utf8'));
   expect(provenance).toMatchObject({kind:'source-receipt',audioKey:receipt.items[0].audioKey,sha256:receipt.items[0].sha256,generatedAt:receipt.generatedAt});
   expect((await command('--apply')).stdout).toContain('reused');
   manifest.audio[receipt.items[0].audioKey].voiceId='incorrect'; await writeFile(join(dir,'content','manifest.json'),JSON.stringify(manifest));
   expect((await command('--apply')).stdout).toContain('imported draft');
   const repaired=JSON.parse(await readFile(join(dir,'content','manifest.json'),'utf8'));
   expect(repaired.audio[receipt.items[0].audioKey].voiceId).toBe('test-only');
   for (const status of ['review','published']) {
    manifest.audio[receipt.items[0].audioKey].status=status; await writeFile(join(dir,'content','manifest.json'),JSON.stringify(manifest));
    await expect(command('--apply')).rejects.toThrow();
   }
  } finally { await rm(dir,{recursive:true,force:true}); }
 },30000);
});
