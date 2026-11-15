import { describe, expect, it } from 'vitest';
import { buildDemoBundle, parseDemoBundle } from '../../../src/lib/content/demo-bundle';
import { parsePublishedBundle } from '../../../src/lib/content/published-bundle';
import { collectReferences } from '../../../src/lib/content/assets';
import { validateBank } from '../../../src/lib/content/schema';
import listen from '../../../content/question-bank/listen.json';
import speak from '../../../content/question-bank/speak.json';
import story from '../../../content/question-bank/story.json';
import rawManifest from '../../../content/manifest.json';
import realArtwork from '../../../content/demo/illustrations.json';
import { manifestSchema } from '../../../src/lib/content/schema';
import { audioTextEntries } from '../../../src/lib/content/audio-text';
import { audioSources, demoAudioSources } from '../../../src/lib/audio';
import common from '../../../content/common-audio.json';

const manifest = manifestSchema.parse(rawManifest);
for (const image of realArtwork.images) {
  if (!image.sourceSvg) continue;
  const { artwork: _artwork, ...original } = manifest.images[image.key]; void _artwork;
  manifest.images[image.key] = { ...original, src: image.sourceSvg };
}
const questions = validateBank([...listen, ...speak, ...story]);
const pilot = questions.filter(q => ['L001', 'S001', 'ST001'].includes(q.id));
const references = pilot.flatMap(collectReferences).filter(ref => ref.kind === 'images');
const artwork = { version: 1, generator: 'built-in-image_gen', model: null, images: references.map(ref => ({
  key: ref.key, src: `/assets/demo/${ref.key}.png`, width: 800, height: 600,
  sourceSvg: manifest.images[ref.key as keyof typeof manifest.images].src,
  prompt: 'Isolated fixture, not generated artwork', sha256: '0'.repeat(64),
})) };

describe('draft demonstration content', () => {
  it('allows checked draft audio only inside a demo and rejects missing or mismatched candidates', () => {
    const entries = [common.encouragement, ...pilot.flatMap(audioTextEntries)];
    const catalog = { version: 1, kind: 'unreviewed-audio-candidates', provenance: { provider: null, model: null, voiceId: null, speed: null, generatedDate: '2026-11-13', voiceDescription: '试听候选', reviewStatus: 'pending' }, encoding: { format: 'mp3', sampleRate: 44100, channels: 1, bitRateKbps: 96 }, items: entries.map(entry => ({ ...entry, src: `/assets/demo-audio/${entry.key}.mp3`, sha256: '0'.repeat(64), durationMs: 1000, source: { file: `/assets/audio/common/${entry.key}.wav`, sha256: '1'.repeat(64), url: 'https://example.com/fixture', durationMs: 1000 } })) };
    const audio = { catalog, common };
    const bundle = buildDemoBundle(questions, manifest, artwork, () => true, ['L001','S001','ST001'], audio);
    expect(Object.keys(bundle.manifest.audio)).toHaveLength(entries.length);
    expect(Object.values(bundle.manifest.audio).every(item => item.status === 'draft' && item.provider === 'unconfirmed-delivery')).toBe(true);
    expect(audioSources(bundle.manifest)).toEqual({});
    expect(Object.keys(demoAudioSources(bundle))).toHaveLength(entries.length);
    expect(() => demoAudioSources({ ...bundle, kind: undefined })).toThrow();
    expect(() => parsePublishedBundle(bundle)).toThrow();
    expect(() => buildDemoBundle(questions, manifest, artwork, (src, kind) => kind !== 'audio', ['L001','S001','ST001'], audio)).toThrow();
    expect(() => buildDemoBundle(questions, manifest, artwork, () => true, ['L001','S001','ST001'], { common, catalog: { ...catalog, items: catalog.items.slice(1) } })).toThrow();
    expect(() => buildDemoBundle(questions, manifest, artwork, () => true, ['L001','S001','ST001'], { common, catalog: { ...catalog, items: catalog.items.map(item => ({ ...item, text: '错误正文' })) } })).toThrow();
    expect(() => parseDemoBundle({ ...bundle, manifest: { ...bundle.manifest, audio: { ...bundle.manifest.audio, [entries[0].key]: { ...bundle.manifest.audio[entries[0].key], status: 'published' } } } })).toThrow();
  });
  it('expands the configured themes while retaining each source difficulty and version', () => {
    const ids = ['L001','L009','S001','S002','ST001','ST003'];
    const expanded = { ...artwork, images: questions.filter(q => ids.includes(q.id)).flatMap(collectReferences).filter(ref => ref.kind === 'images').map(ref => ({ key: ref.key, src: `/assets/demo/${ref.key}.png`, width: 800, height: 600, sourceSvg: manifest.images[ref.key as keyof typeof manifest.images].src, prompt: 'Isolated fixture', sha256: '0'.repeat(64) })) };
    const bundle = buildDemoBundle(questions, manifest, expanded, () => true, ids);
    expect(bundle.questions.map(q => q.id)).toEqual(ids);
    expect(bundle.questions.map(q => q.difficulty)).toEqual([1,2,1,1,2,2]);
    for (const q of bundle.questions) expect(q).toEqual(questions.find(source => source.id === q.id));
    expect(Object.keys(bundle.manifest.images)).toHaveLength(15);
    expect(() => buildDemoBundle(questions, manifest, expanded, () => true, [])).toThrow();
    expect(() => buildDemoBundle(questions, manifest, expanded, () => true, ['L001','L001'])).toThrow();
  });
  it('keeps original drafts and uses only the three illustrated pilot exercises without audio', () => {
    const before = JSON.stringify(questions);
    const bundle = buildDemoBundle(questions, manifest, artwork, () => true);
    expect(bundle.questions.map(q => q.id)).toEqual(['L001', 'S001', 'ST001']);
    expect(bundle.questions.every(q => q.status === 'draft' && !q.review)).toBe(true);
    expect(bundle.manifest.audio).toEqual({});
    expect(Object.keys(bundle.manifest.images)).toHaveLength(8);
    expect(Object.values(bundle.manifest.images).every(image => image.src.startsWith('/assets/demo/') && image.status === 'draft')).toBe(true);
    expect(JSON.stringify(questions)).toBe(before);
    expect(parseDemoBundle(bundle)).toEqual(bundle);
    expect(() => parsePublishedBundle(bundle)).toThrow();
  });
  it('rejects incomplete or missing artwork and missing pilot content', () => {
    expect(() => buildDemoBundle(questions, manifest, { ...artwork, images: artwork.images.slice(1) }, () => true)).toThrow();
    expect(() => buildDemoBundle(questions, manifest, artwork, () => false)).toThrow();
    expect(() => buildDemoBundle(questions.filter(q => q.id !== 'ST001'), manifest, artwork, () => true)).toThrow();
  });
  it('rejects fake publication and ungenerated SVG substitutes in the demo catalog', () => {
    const bundle = buildDemoBundle(questions, manifest, artwork, () => true);
    expect(() => parseDemoBundle({ ...bundle, questions: bundle.questions.map(q => ({ ...q, status: 'published', review: { reviewer: 'fake', reviewedAt: '2026-01-01T00:00:00Z' } })) })).toThrow();
    expect(() => buildDemoBundle(questions, manifest, { ...artwork, images: artwork.images.map(image => ({ ...image, src: image.sourceSvg })) }, () => true)).toThrow();
  });
});
