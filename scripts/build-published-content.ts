import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { buildPublishedBundle } from '../src/lib/content/published-bundle.ts';
import { isValidPublicAsset } from '../src/lib/content/file-validation.ts';

const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
try {
  const questions = ['listen', 'speak', 'story'].flatMap(name => {
    const input = read(`content/question-bank/${name}.json`);
    if (!Array.isArray(input)) throw new Error(`${name} must be an array`);
    return input as unknown[];
  });
  const bundle = buildPublishedBundle(questions, read('content/manifest.json'), isValidPublicAsset, read('content/common-audio.json'));
  mkdirSync('public/content', { recursive: true });
  writeFileSync('public/content/published.json', `${JSON.stringify(bundle, null, 2)}\n`, 'utf8');
  console.log(`Published bundle: ${bundle.questions.length} exercises`);
} catch (error) { console.error(error); process.exitCode = 1; }
