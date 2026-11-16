// @vitest-environment node
import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { validateBank, manifestSchema } from '../../../src/lib/content/schema';
import { audioTextEntries } from '../../../src/lib/content/audio-text';
import { collectReferences } from '../../../src/lib/content/assets';
import { artworkCatalogSchema, matchesRegisteredArtwork } from '../../../src/lib/content/artwork';
import { ledgerSchema, validateEntry } from '../../../scripts/content-review/review';
import { publicChecks } from '../../../scripts/release/validate-candidate';

const read = (path:string):unknown=>JSON.parse(readFileSync(path,'utf8'));
const bank=validateBank(['listen','speak','story'].flatMap(name=>{
 const rows=read(`content/question-bank/${name}.json`); if(!Array.isArray(rows))throw new Error('Invalid bank'); return rows as unknown[];
}));
it('preserves the two original resource-complete generalization drafts and preserves their base skill, level and assessment',()=>{
 expect(bank.filter(q=>q.mode==='teaching')).toHaveLength(102);
 const variants=bank.filter(q=>['LG001','SG001'].includes(q.id));
 expect(variants.map(q=>q.id)).toEqual(['LG001','SG001']);
 expect(bank.find(q=>q.id==='STG001')).toMatchObject({mode:'generalization',difficulty:3,version:2});
 for(const q of variants){
  const base=bank.find(b=>b.id===q.variantOf)!;
  expect([q.skillId,q.difficulty,q.type,q.moduleId]).toEqual([base.skillId,base.difficulty,base.type,base.moduleId]);
  expect(q.status).toBe('draft'); expect(q.review).toBeUndefined(); expect(q.version).toBe(2);
 }
 const speak=variants.find(q=>q.id==='SG001'); expect(speak?.type==='picture_description' && speak.sceneImageKey).toBe('speak.S005.scene.v2');
});
it('uses exact existing voice/text and real registered comics, with pending review snapshots',()=>{
 const manifest=manifestSchema.parse(read('content/manifest.json'));
 const catalog=artworkCatalogSchema.parse(read('content/demo/illustrations.json'));
 const ledger=ledgerSchema.parse(read('content/reviews/ledger.json'));
 const variants=bank.filter(q=>['LG001','SG001'].includes(q.id)); expect(variants).toHaveLength(2);
 const checks=publicChecks('public');
 for(const q of variants){
  for(const item of audioTextEntries(q)){expect(manifest.audio[item.key].text).toBe(item.text);expect(manifest.audio[item.key].status).toBe('draft');}
  for(const ref of collectReferences(q).filter(r=>r.kind==='images')){
   const image=manifest.images[ref.key];const source=catalog.images.find(i=>i.key===ref.key)!;
   expect(matchesRegisteredArtwork(image,source,catalog)).toBe(true);
   expect(createHash('sha256').update(readFileSync(`public${image.src}`)).digest('hex')).toBe(source.sha256);
  }
  const entry=ledger.entries.find(e=>e.id===q.id)!; expect(validateEntry(q,manifest,entry,checks.fileHash)).toEqual([]);
  expect(Object.values(entry.checks).every(check=>check.status==='pending')).toBe(true);
 }
 for(let i=1;i<=4;i++) expect(manifest.images[`story.STG001.card${i}.v1`]).toMatchObject({status:'draft',artwork:{model:null}});
 expect(manifest.audio['story.STG001.prompt.v1'].text).toBe('请把图片排好，再讲一讲种菜苗。');
 expect(manifest.audio['story.STG001.model.v1'].provider).toBe('doubao');
 const proof=z.object({items:z.array(z.object({exerciseId:z.string(),audioKey:z.string(),text:z.string(),source:z.string(),sourceSha256:z.string(),operation:z.literal('ffmpeg stream copy; identical decoded PCM; no new speech synthesis')})),unavailable:z.array(z.object({key:z.string(),status:z.literal('requires-new-source-recording')}))}).parse(read('content/task-delivery/05-generalization/audio-reuse-proof.json'));
 expect(proof.items).toHaveLength(3); expect(proof.unavailable.map(item=>item.key)).toEqual(['story.STG001.prompt.v1','story.STG001.model.v1']);
 for(const item of proof.items){
  const q=variants.find(q=>q.id===item.exerciseId)!;
  expect(audioTextEntries(q)).toContainEqual({key:item.audioKey,text:item.text});
  expect(checks.fileHash(item.source)).toBe(item.sourceSha256);
 }
});
