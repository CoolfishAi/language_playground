import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { expect, it } from 'vitest';
import { demoAudioCatalogSchema } from '../../../src/lib/content/demo-audio';
import { parsePublishedBundle } from '../../../src/lib/content/published-bundle';
import { collectReferences } from '../../../src/lib/content/assets';
import { parseRetiredExercises } from '../../../src/lib/content/retired';
import { validateBank, type Exercise } from '../../../src/lib/content/schema';
import { correctAudioBindings } from '../../../scripts/tts/audio-corrections';
import { z } from 'zod';

const bankQuestions = (): Exercise[] => validateBank(['listen', 'speak', 'story'].flatMap(module => JSON.parse(readFileSync(`content/question-bank/${module}.json`, 'utf8')) as unknown[]));
const audioKeysOf = (questions: readonly Exercise[]): Set<string> => new Set(questions.flatMap(question => collectReferences(question).filter(ref => ref.kind === 'audio').map(ref => ref.key)));

it('binds every bank audio key to a file that has actual transcription evidence, whether shipped or retired', () => {
 const corpus = z.object({ version: z.literal(1), items: z.array(z.object({
  key: z.string().min(1), text: z.string().min(1), sha256: z.string().regex(/^[a-f0-9]{64}$/),
  transcript: z.string().min(1), model: z.string().min(1), comparison: z.enum(['exact', 'phonetic-match', 'independent-exact']),
 })) }).parse(JSON.parse(readFileSync('content/audio-transcripts.json', 'utf8')));
 const published = parsePublishedBundle(JSON.parse(readFileSync('public/content/published.json', 'utf8')));
 // 2026-12-01 去重：源题库 208 题保留全部历史音频（430 键 = 429 个题库键 + common），正式包只发 337 键。
 const bank = bankQuestions();
 const bankKeys = audioKeysOf(bank);
 bankKeys.add('common.encourage.v1');
 expect(corpus.items.map(item => item.key).sort()).toEqual([...bankKeys].sort());
 const retired = parseRetiredExercises(JSON.parse(readFileSync('content/demo/retired.json', 'utf8')));
 const retiredIds = new Set(retired.entries.map(entry => entry.id));
 const retiredKeys = audioKeysOf(bank.filter(question => retiredIds.has(question.id)));
 for (const entry of corpus.items) {
  const audio = published.manifest.audio[entry.key];
  if (!audio) {
   expect(retiredKeys.has(entry.key), `${entry.key}: 未编入正式包，但也不属于任何退役重复题`).toBe(true);
   continue;
  }
  expect(audio.text, `${entry.key}: changed wording needs audio realignment`).toBe(entry.text);
  expect(audio.contentHash, `${entry.key}: changed audio needs new transcription evidence`).toBe(entry.sha256);
  expect(createHash('sha256').update(readFileSync(`public${audio.src}`)).digest('hex')).toBe(entry.sha256);
 }
});

it('keeps all eleven investigated audio results tied to the actual shipped files', () => {
 const evidence = z.object({ items: z.array(z.object({
  key: z.string(), afterText: z.string(), afterSha256: z.string(),
  crossArchitectureTranscript: z.string(),
  resolution: z.enum(['text-corrected', 'extra-speech-removed', 'recognition-error']),
 })) }).parse(JSON.parse(readFileSync('content/audio-alignment-verification.json', 'utf8')));
 const published = parsePublishedBundle(JSON.parse(readFileSync('public/content/published.json', 'utf8')));
 expect(evidence.items).toHaveLength(11);
 expect(new Set(evidence.items.map(item => item.key)).size).toBe(11);
 for (const item of evidence.items) {
  expect(published.manifest.audio[item.key]).toMatchObject({ text: item.afterText, contentHash: item.afterSha256 });
  const spokenText = (text: string): string => text.replace(/[他她它]/g, '他').replace(/[^\p{L}\p{N}]/gu, '');
  expect(spokenText(item.crossArchitectureTranscript)).toBe(spokenText(item.afterText));
 }
});

it('uses the actual encouragement wording and removes the extra S018 sentence', () => {
 const original = demoAudioCatalogSchema.parse(JSON.parse(readFileSync('content/demo/audio.json', 'utf8')));
 const published = parsePublishedBundle(JSON.parse(readFileSync('public/content/published.json', 'utf8')));
 expect(published.manifest.audio['common.encourage.v1'].text).toBe('太棒了！');
 const before = original.items.find(item => item.key === 'speak.S018.prompt.v1');
 const after = published.manifest.audio['speak.S018.prompt.v1'];
 expect(before).toBeDefined();
 expect(after.text).toBe('如果没听懂别人说的话，你可以怎么说？');
 expect(after.src).not.toBe(before?.src);
 expect(after.contentHash).toBe('782ce39ce7ef74e7195f9000d8a4ece501ee4b34f1fd1ff2f68979bbacaa4a1e');
 expect(after.durationMs).toBeLessThan((before?.durationMs ?? 0) - 1000);
});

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
 const changedKeys = new Set([...corrections.corrections, ...corrections.textCorrections, ...corrections.edits].map((fix: {key:string}) => fix.key));
 expect(corrected.items.filter(item => !changedKeys.has(item.key)))
  .toEqual(original.items.filter(item => !changedKeys.has(item.key)));
 expect(() => correctAudioBindings(original, { ...corrections, corrections: [...corrections.corrections, corrections.corrections[0]] })).toThrow();
 expect(() => correctAudioBindings(original, { ...corrections, corrections: [{ ...corrections.corrections[0], sourceSha256: '0'.repeat(64) }] })).toThrow();
 expect(() => correctAudioBindings(original, { ...corrections, corrections: [{ ...corrections.corrections[0], text: 'changed text' }] })).toThrow();
 expect(() => correctAudioBindings(original, { ...corrections, edits: [{ ...corrections.edits[0], removedEndMs: 1 }] })).toThrow();
 expect(() => correctAudioBindings(original, { ...corrections, edits: [{ ...corrections.edits[0], sourceSha256: '0'.repeat(64) }] })).toThrow();
});
