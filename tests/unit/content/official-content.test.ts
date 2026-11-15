import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parsePublishedBundle } from '../../../src/lib/content/published-bundle';

it('builds usable official content for all three modules without review records', () => {
  execFileSync(process.execPath, ['--experimental-strip-types', 'scripts/build-published-content.ts']);
  const bundle = parsePublishedBundle(JSON.parse(readFileSync('public/content/published.json', 'utf8')));
  for (const moduleId of ['listen', 'speak', 'story']) expect(bundle.questions.some(q => q.moduleId === moduleId)).toBe(true);
  expect(bundle.questions.every(q => !q.review)).toBe(true);
}, 20000); // Rebuilds the full published bundle in a child process; needs headroom under parallel workers.
