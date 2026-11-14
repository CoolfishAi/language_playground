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
 it('accepts a selected sample voice with unknown provider parameters without claiming GPT or a default speed', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'audio-delivery-v2-'));
  try {
   await writeFile(join(dir, 'sample.mp3'), bytes);
   const selection = { version: 1, kind: 'voice-selection', status: 'selected', decisionDate: '2026-11-13', confirmedBy: 'user', decisionText: '采用这套音色', scope: 'voice only', delivery: '2026-11-13', catalog: 'fixture', voiceDescription: 'fixture sample', provider: 'doubao', model: null, providerVoiceId: null, speed: null, referenceSamples: [{ key: task.key, text: task.text, src: '/assets/demo-audio/sample.mp3', sha256 }], individualAudioReviewStatus: 'pending', deviceReviewStatus: 'pending', contentPublicationStatus: 'draft' };
   const selectionBytes = JSON.stringify(selection);
   await writeFile(join(dir, 'voice-selection.json'), selectionBytes);
   const v2 = { schemaVersion: 2, source: 'ai-generated-speech', provider: 'doubao', model: null, voiceId: null, speed: null, generatedAt: null, generatedDate: '2026-11-13', voiceSelection: { file: 'voice-selection.json', sha256: createHash('sha256').update(selectionBytes).digest('hex') }, items: receipt.items };
   const plan = await prepareAudioDelivery(v2, [task], dir, quality);
   expect(plan[0]).toMatchObject({ source: 'ai-generated-speech', provider: 'doubao', providerVoiceId: null, model: null, speed: null, generatedAt: null, generatedDate: '2026-11-13' });
   expect(plan[0].request.voiceId).toMatch(/^sample-set:[a-f0-9]{64}$/);
   expect(plan[0].request).not.toHaveProperty('speed');
   const changedSpeed = await prepareAudioDelivery({ ...v2, speed: 1 }, [task], dir, quality);
   expect(changedSpeed[0].hash).not.toBe(plan[0].hash);
   await expect(prepareAudioDelivery({ ...v2, provider: 'other' }, [task], dir, quality)).rejects.toThrow(/provider/i);
   await expect(prepareAudioDelivery({ ...v2, voiceSelection: { ...v2.voiceSelection, sha256: '0'.repeat(64) } }, [task], dir, quality)).rejects.toThrow(/checksum/i);
   await expect(prepareAudioDelivery({ ...v2, voiceSelection: { ...v2.voiceSelection, file: '../outside.json' } }, [task], dir, quality)).rejects.toThrow();
   const changed = JSON.stringify({ ...selection, referenceSamples: [{ ...selection.referenceSamples[0], sha256: '0'.repeat(64) }] });
   await writeFile(join(dir, 'voice-selection.json'), changed);
   await expect(prepareAudioDelivery({ ...v2, voiceSelection: { ...v2.voiceSelection, sha256: createHash('sha256').update(changed).digest('hex') } }, [task], dir, quality)).rejects.toThrow(/sample/i);
  } finally { await rm(dir, { recursive: true, force: true }); }
 });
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
