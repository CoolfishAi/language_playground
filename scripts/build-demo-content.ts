import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { demoAudioCatalogSchema } from '../src/lib/content/demo-audio.ts';
import { buildDemoBundle, demoCourseSelectionSchema } from '../src/lib/content/demo-bundle.ts';
import { isValidPublicAsset } from '../src/lib/content/file-validation.ts';
import { artworkCatalogSchema } from '../src/lib/content/artwork.ts';
import { correctAudioBindings } from './tts/audio-corrections.ts';
const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
try {
 const questions = ['listen', 'speak', 'story'].flatMap(name => {
  const input = read(`content/question-bank/${name}.json`);
  if (!Array.isArray(input)) throw new Error('Invalid source bank');
  return input as unknown[];
 });
 const selection = demoCourseSelectionSchema.parse(read('content/demo/courses.json'));
 const catalog = correctAudioBindings(demoAudioCatalogSchema.parse(read('content/demo/audio.json')), read('content/audio-corrections.json'));
 for (const item of catalog.items) {
  if (!isValidPublicAsset(item.src, 'audio') || createHash('sha256').update(readFileSync(`public${item.src}`)).digest('hex') !== item.sha256) throw new Error(`Invalid candidate audio file: ${item.key}`);
 }
 const artwork = artworkCatalogSchema.parse(read('content/demo/illustrations.json'));
 for (const item of artwork.images) {
  if (!isValidPublicAsset(item.src, 'images') || createHash('sha256').update(readFileSync(`public${item.src}`)).digest('hex') !== item.sha256) throw new Error(`Invalid candidate artwork file: ${item.key}`);
 }
 const bundle = buildDemoBundle(questions, read('content/manifest.json'), artwork, isValidPublicAsset, selection.exerciseIds, { catalog, common: read('content/common-audio.json') });
 mkdirSync('public/content', { recursive: true });
 writeFileSync('public/content/demo.json', JSON.stringify(bundle, null, 2) + '\n');
 console.log(`Draft demo bundle: ${bundle.questions.length} exercises, ${Object.keys(bundle.manifest.images).length} generated images, ${Object.keys(bundle.manifest.audio).length} unreviewed audio candidates`);
} catch (error) { console.error(error); process.exitCode = 1; }
