import { readFileSync } from 'node:fs';
import { parsePublishedBundle } from '../src/lib/content/published-bundle.ts';
import { validateAssets } from '../src/lib/content/assets.ts';
import { isValidPublicAsset } from '../src/lib/content/file-validation.ts';
const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
try {
  // H4：校验对象是正式发布包本身（源题库为历史 draft 形态，不再是校验入口）。
  const bundle = parsePublishedBundle(read('public/content/published.json'));
  const errors = validateAssets(bundle.questions, bundle.manifest, isValidPublicAsset);
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(`Published resource references valid: ${bundle.questions.length} exercises`);
} catch (error) { console.error(error); process.exitCode = 1; }
