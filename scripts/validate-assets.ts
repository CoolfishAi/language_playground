import { readFileSync } from 'node:fs';
import { manifestSchema, validateBank } from '../src/lib/content/schema.ts';
import { validateAssets } from '../src/lib/content/assets.ts';
import { isValidPublicAsset } from '../src/lib/content/file-validation.ts';
const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
try {
  const all = ['listen', 'speak', 'story'].flatMap(name => { const value = read(`content/question-bank/${name}.json`); if (!Array.isArray(value)) throw new Error(`${name} must be an array`); return value as unknown[]; });
  const errors = validateAssets(validateBank(all), manifestSchema.parse(read('content/manifest.json')), isValidPublicAsset);
  if (errors.length) throw new Error(errors.join('\n'));
  console.log('Published resource references valid');
} catch (error) { console.error(error); process.exitCode = 1; }
