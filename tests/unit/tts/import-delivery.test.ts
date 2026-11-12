import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { prepareAudioDelivery } from '../../../scripts/tts/import-delivery';

const task = {key:'listen.L001.prompt.v1', text:'请找到小猫'};
const bytes = Buffer.from('test only');
const sha256 = createHash('sha256').update(bytes).digest('hex');
const receipt = {schemaVersion:1, source:'GPT', provider:'GPT', voiceId:'confirmed-voice', speed:1, generatedAt:'2026-11-13T00:00:00.000Z', items:[{audioKey:task.key,text:task.text,file:'sample.mp3',sha256}]};
const quality = async () => ({durationMs:100});

describe('offline audio delivery preparation', () => {
 it('checks metadata, text, hash and audio before returning a plan', async () => {
  const dir = await mkdtemp(join(tmpdir(),'audio-delivery-test-'));
  try { await writeFile(join(dir,'sample.mp3'),bytes); const plan=await prepareAudioDelivery(receipt,[task],dir,quality); expect(plan).toHaveLength(1); expect(plan[0].task).toEqual(task); expect(plan[0].quality.durationMs).toBe(100); }
  finally { await rm(dir,{recursive:true,force:true}); }
 });
 it('rejects mismatched text, checksum, duplicate keys and paths outside the delivery', async () => {
  const dir = await mkdtemp(join(tmpdir(),'audio-delivery-test-'));
  try { await writeFile(join(dir,'sample.mp3'),bytes);
   for (const item of [{...receipt.items[0],text:'错误'}, {...receipt.items[0],sha256:'0'.repeat(64)}, {...receipt.items[0],file:'../sample.mp3'}]) await expect(prepareAudioDelivery({...receipt,items:[item]},[task],dir,quality)).rejects.toThrow();
   await expect(prepareAudioDelivery({...receipt,items:[receipt.items[0],receipt.items[0]]},[task],dir,quality)).rejects.toThrow();
   await expect(prepareAudioDelivery({...receipt,voiceId:''},[task],dir,quality)).rejects.toThrow();
  } finally { await rm(dir,{recursive:true,force:true}); }
 });
});
