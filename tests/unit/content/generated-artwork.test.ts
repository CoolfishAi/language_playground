// @vitest-environment node
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { z } from 'zod';
import { parsePublishedBundle } from '@/lib/content/published-bundle';
import { collectReferences } from '@/lib/content/assets';
import { isValidPublicAsset } from '@/lib/content/file-validation';
import { manifestSchema, validateBank } from '@/lib/content/schema';
import { artworkCatalogSchema, matchesRegisteredArtwork } from '@/lib/content/artwork';
import { ledgerSchema, validateEntry } from '../../../scripts/content-review/review';
import { publicChecks } from '../../../scripts/release/validate-candidate';

const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
it('ships actual generated files with matching hashes and unchanged source exercises', () => {
 const bundle = parsePublishedBundle(read('public/content/published.json'));
 const source = validateBank(['listen','speak','story'].flatMap(module => {
  const data = read(`content/question-bank/${module}.json`);
  if (!Array.isArray(data)) throw new Error('Invalid bank');
  return data as unknown[];
 }));
 const artwork = artworkCatalogSchema.parse(read('content/demo/illustrations.json'));
 // The demo bundle projects the selected course list onto the source bank.
 // L031-L040 (2026-11-16 batch) are in the bank but not yet in the selection:
 // their audio is pending delivery (B4). Once selected and rebuilt, this
 // equality covers the full bank again.
 const selection = z.array(z.string()).parse((read('content/demo/courses.json') as { exerciseIds: string[] }).exerciseIds);
 expect(bundle.questions.map(question => question.id).sort()).toEqual(source.filter(question => selection.includes(question.id)).map(question => question.id).sort());
 expect(bundle.questions).toHaveLength(208);
 expect(Object.keys(bundle.manifest.images)).toHaveLength(300);
 for (const question of bundle.questions) {
  expect(question).toEqual({...source.find(item => item.id === question.id)!, review: undefined, status: 'published'});
  for (const ref of collectReferences(question).filter(ref => ref.kind === 'images')) {
   const entry = artwork.images.find(item => item.key === ref.key);
   expect(entry).toBeDefined();
   expect(entry?.src).toBe(bundle.manifest.images[ref.key].src);
  }
 }
 for (const item of artwork.images) {
  expect(isValidPublicAsset(item.src,'images')).toBe(true);
  for (const source of [...(item.sourceSvg ? [item.sourceSvg] : []), ...(item.referenceImages ?? [])]) expect(existsSync(`public${source}`)).toBe(true);
  expect(createHash('sha256').update(readFileSync(`public${item.src}`)).digest('hex')).toBe(item.sha256);
 }
}, 30000);

it('registers every active comic as a traceable draft without approving content or discarding historical SVGs', () => {
 const manifest = manifestSchema.parse(read('content/manifest.json'));
 const catalog = artworkCatalogSchema.parse(read('content/demo/illustrations.json'));
 const ledger = ledgerSchema.parse(read('content/reviews/ledger.json'));
 const bundle = parsePublishedBundle(read('public/content/published.json'));
 const keys = new Set(bundle.questions.flatMap(collectReferences).filter(r => r.kind === 'images').map(r => r.key));
 expect(keys.size).toBe(300);
 expect(new Set([...keys].map(key => manifest.images[key].src)).size).toBe(292);
 expect(Object.keys(manifest.images)).toHaveLength(428);
 expect(Object.values(manifest.images).filter(i => i.src.endsWith('.svg'))).toHaveLength(128);
 for (const key of keys) {
  const image = manifest.images[key];
  expect(matchesRegisteredArtwork(image, catalog.images.find(i => i.key === key)!, catalog)).toBe(true);
  expect(image.status).toBe('draft'); expect(image.artwork?.model).toBeNull();
 }
 expect(ledger.entries).toHaveLength(70);
 const checks = publicChecks('public');
 const historical = bundle.questions.filter(q => ledger.entries.some(e => e.id === q.id));
 expect(historical).toHaveLength(ledger.entries.length);
 expect(bundle.questions.filter(q => !ledger.entries.some(e => e.id === q.id))).toHaveLength(138);
 expect(bundle.questions.filter(q => !ledger.entries.some(e => e.id === q.id)).map(q => q.id)).toEqual(expect.arrayContaining(['LG002','LG003','SG002','STG001','STX501','LG501']));
 for (const q of historical) {
  const entry = ledger.entries.find(e => e.id === q.id)!;
  expect(validateEntry({...q, status:'draft' as const}, manifest, entry, checks.fileHash)).toEqual([]);
  expect(entry.conclusion).toBe('pending'); expect(entry.review).toBeNull();
  expect(Object.values(entry.checks).every(c => c.status === 'pending')).toBe(true);
 }
 expect(z.object({ questions: z.array(z.unknown()) }).parse(read('public/content/published.json')).questions).toHaveLength(208);
}, 30000);
