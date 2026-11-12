import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { buildPublishedBundle } from '../src/lib/content/published-bundle.ts';
import { isValidPublicAsset } from '../src/lib/content/file-validation.ts';
import { validateBank } from '../src/lib/content/schema.ts';
import { inspectCandidate, publicChecks } from './release/validate-candidate.ts';

const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
try {
  const questions = ['listen', 'speak', 'story'].flatMap(name => {
    const input = read(`content/question-bank/${name}.json`);
    if (!Array.isArray(input)) throw new Error(`${name} must be an array`);
    return input as unknown[];
  });
  const manifest = read('content/manifest.json');
  const common = read('content/common-audio.json');
  const published = validateBank(questions).filter(question => question.status === 'published');
  if (published.length) {
    const ledgerPath = 'content/reviews/ledger.json';
    const checks = publicChecks('public');
    const inspection = inspectCandidate(published, manifest, common, isValidPublicAsset, existsSync(ledgerPath) ? read(ledgerPath) : null, checks.fileHash, checks.imageFormat);
    if (!inspection.ready) throw new Error(`发布审核未通过:\n${inspection.questions.flatMap(question => question.blockers.map(reason => `${question.id}: ${reason}`)).join('\n')}`);
  }
  const bundle = buildPublishedBundle(questions, manifest, isValidPublicAsset, common);
  mkdirSync('public/content', { recursive: true });
  writeFileSync('public/content/published.json', `${JSON.stringify(bundle, null, 2)}\n`, 'utf8');
  console.log(`Published bundle: ${bundle.questions.length} exercises`);
} catch (error) { console.error(error); process.exitCode = 1; }
