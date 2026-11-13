// @vitest-environment node
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { z } from 'zod';
import { parseDemoBundle } from '@/lib/content/demo-bundle';
import { collectReferences } from '@/lib/content/assets';
import { isValidPublicAsset } from '@/lib/content/file-validation';
import { validateBank } from '@/lib/content/schema';

const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
it('ships actual generated files with matching hashes and unchanged source exercises', () => {
 const bundle = parseDemoBundle(read('public/content/demo.json'));
 const source = validateBank(['listen','speak','story'].flatMap(module => {
  const data = read(`content/question-bank/${module}.json`);
  if (!Array.isArray(data)) throw new Error('Invalid bank');
  return data as unknown[];
 }));
 const artwork = z.object({ images: z.array(z.object({ key: z.string(), src: z.string(), sha256: z.string(), sourceSvg: z.string() })) }).parse(read('content/demo/illustrations.json'));
 expect(bundle.questions.map(question => question.id)).toEqual(source.map(question => question.id));
 expect(bundle.questions).toHaveLength(68);
 expect(Object.keys(bundle.manifest.images)).toHaveLength(167);
 for (const question of bundle.questions) {
  expect(question).toEqual(source.find(item => item.id === question.id));
  for (const ref of collectReferences(question).filter(ref => ref.kind === 'images')) {
   const entry = artwork.images.find(item => item.key === ref.key);
   expect(entry).toBeDefined();
   expect(entry?.src).toBe(bundle.manifest.images[ref.key].src);
  }
 }
 for (const item of artwork.images) {
  expect(isValidPublicAsset(item.src,'images')).toBe(true);
  expect(existsSync(`public${item.sourceSvg}`)).toBe(true);
  expect(createHash('sha256').update(readFileSync(`public${item.src}`)).digest('hex')).toBe(item.sha256);
 }
}, 30000);
