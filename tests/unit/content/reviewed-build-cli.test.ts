import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parsePublishedBundle } from '../../../src/lib/content/published-bundle';

it('accepts official content without review metadata and still rejects missing assets', () => {
 const bundle = JSON.parse(readFileSync('public/content/published.json', 'utf8'));
 expect(parsePublishedBundle(bundle).questions.length).toBeGreaterThan(0);
 expect(() => parsePublishedBundle({ ...bundle, manifest: { ...bundle.manifest, images: {} } })).toThrow();
 expect(() => parsePublishedBundle({ ...bundle, manifest: { ...bundle.manifest, audio: {} } })).toThrow();
});
