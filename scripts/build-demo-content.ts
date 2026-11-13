import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { buildDemoBundle, demoCourseSelectionSchema } from '../src/lib/content/demo-bundle.ts';
import { isValidPublicAsset } from '../src/lib/content/file-validation.ts';
const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
try {
 const questions = ['listen', 'speak', 'story'].flatMap(name => {
  const input = read(`content/question-bank/${name}.json`);
  if (!Array.isArray(input)) throw new Error('Invalid source bank');
  return input as unknown[];
 });
 const selection = demoCourseSelectionSchema.parse(read('content/demo/courses.json'));
 const bundle = buildDemoBundle(questions, read('content/manifest.json'), read('content/demo/illustrations.json'), isValidPublicAsset, selection.exerciseIds);
 mkdirSync('public/content', { recursive: true });
 writeFileSync('public/content/demo.json', JSON.stringify(bundle, null, 2) + '\n');
 console.log(`Draft demo bundle: ${bundle.questions.length} exercises, ${Object.keys(bundle.manifest.images).length} generated images; no audio`);
} catch (error) { console.error(error); process.exitCode = 1; }
