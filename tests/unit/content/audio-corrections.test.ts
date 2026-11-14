import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { demoAudioCatalogSchema } from '../../../src/lib/content/demo-audio';
import { parsePublishedBundle } from '../../../src/lib/content/published-bundle';
import { correctAudioBindings } from '../../../scripts/tts/audio-corrections';

it('binds the six misplaced listening prompts to the files verified by speech transcription', () => {
 const original = demoAudioCatalogSchema.parse(JSON.parse(readFileSync('content/demo/audio.json', 'utf8')));
 const published = parsePublishedBundle(JSON.parse(readFileSync('public/content/published.json', 'utf8')));
 // Independent, observed spoken-content mapping; raw deliveries remain unchanged.
 for (const [target, donor] of [[2, 7], [3, 2], [4, 3], [5, 4], [6, 5], [7, 6]]) {
  const key = `listen.L${String(target).padStart(3, '0')}.prompt.v1`;
  const source = original.items.find(item => item.key === `listen.L${String(donor).padStart(3, '0')}.prompt.v1`);
  expect(source).toBeDefined();
  expect(published.manifest.audio[key].contentHash).toBe(source?.sha256);
  expect(published.manifest.audio[key].src).toBe(source?.src);
 }
});

it('preserves original deliveries and rejects stale or conflicting correction data', () => {
 const original = demoAudioCatalogSchema.parse(JSON.parse(readFileSync('content/demo/audio.json', 'utf8')));
 const corrections = JSON.parse(readFileSync('content/audio-corrections.json', 'utf8'));
 const before = JSON.stringify(original);
 const corrected = correctAudioBindings(original, corrections);
 expect(JSON.stringify(original)).toBe(before);
 expect(corrected.items.filter(item => !corrections.corrections.some((fix: {key:string}) => fix.key === item.key)))
  .toEqual(original.items.filter(item => !corrections.corrections.some((fix: {key:string}) => fix.key === item.key)));
 expect(() => correctAudioBindings(original, { ...corrections, corrections: [...corrections.corrections, corrections.corrections[0]] })).toThrow();
 expect(() => correctAudioBindings(original, { ...corrections, corrections: [{ ...corrections.corrections[0], sourceSha256: '0'.repeat(64) }] })).toThrow();
 expect(() => correctAudioBindings(original, { ...corrections, corrections: [{ ...corrections.corrections[0], text: 'changed text' }] })).toThrow();
});
