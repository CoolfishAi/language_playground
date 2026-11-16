import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { collectReferences } from '../../../src/lib/content/assets';
import { isValidPublicAsset } from '../../../src/lib/content/file-validation';
import { manifestSchema, validateBank } from '../../../src/lib/content/schema';
import { audioTextEntries } from '../../../src/lib/content/audio-text';
import { z } from 'zod';

const bank = validateBank(['listen', 'speak', 'story'].flatMap(name => JSON.parse(readFileSync(`content/question-bank/${name}.json`, 'utf8'))));
const manifest = manifestSchema.parse(JSON.parse(readFileSync('content/manifest.json', 'utf8')));

describe('resource-backed generalization expansion', () => {
  it.each([
    ['LG002', 'L010', 'speak.S003.scene.v2'],
    ['LG003', 'L013', 'listen.L017.option1.v2'],
    ['SG002', 'S008', 'speak.S005.scene.v2'],
  ])('%s keeps the skill and level while changing the task image', (id, originalId, newImage) => {
    const exercise = bank.find(q => q.id === id);
    const original = bank.find(q => q.id === originalId);
    expect(exercise).toBeDefined();
    expect(original).toBeDefined();
    if (!exercise || !original) return;
    expect(exercise).toMatchObject({ variantOf: original.id, difficulty: original.difficulty, skillId: original.skillId, mode: 'generalization' });
    expect(exercise.prompt).toEqual(original.prompt);
    const refs = collectReferences(exercise);
    expect(refs.some(ref => ref.kind === 'images' && ref.key === newImage)).toBe(true);
    const originalImages = collectReferences(original).filter(ref => ref.kind === 'images').map(ref => manifest.images[ref.key].src);
    expect(originalImages).not.toContain(manifest.images[newImage].src);
    for (const ref of refs) {
      const asset = manifest[ref.kind]?.[ref.key];
      expect(asset, ref.key).toBeDefined();
      if (asset) expect(isValidPublicAsset(asset.src, ref.kind), ref.key).toBe(true);
    }
    expect(manifest.audio[exercise.prompt.audioKey].text).toBe(exercise.prompt.text);
    if ('followUpQuestions' in exercise) for (const followUp of exercise.followUpQuestions) expect(manifest.audio[followUp.audioKey].text).toBe(followUp.text);
    expect(exercise.review).toBeUndefined();
  });
});

describe('delivered coverage production inputs', () => {
  const root = 'content/coverage-production/2026-11-15';
  const planned = validateBank(JSON.parse(readFileSync(`${root}/questions.json`, 'utf8')));
  const existingStory = validateBank(JSON.parse(readFileSync('content/task-delivery/05-generalization/story.json', 'utf8')));
  const production = z.object({
    runtimeIncluded: z.literal(true),
    audioTasks: z.array(z.object({ key: z.string(), text: z.string(), availability: z.enum(['delivered', 'existing']) })),
    imageTasks: z.array(z.object({ key: z.string(), availability: z.enum(['missing', 'existing', 'generated']), scene: z.string().min(1), src: z.string().optional() })),
  }).parse(JSON.parse(readFileSync(`${root}/production-manifest.json`, 'utf8')));

  it('ships all 30 module/mode/level cells with complete, traceable media', () => {
    expect(planned).toHaveLength(14);
    expect(planned.filter(q => q.difficulty === 5)).toHaveLength(6);
    const future = [...planned, ...existingStory];
    const all = bank;
    expect(all).toHaveLength(118);
    for (const moduleId of ['listen', 'speak', 'story']) for (const mode of ['teaching', 'generalization']) for (const difficulty of [1, 2, 3, 4, 5]) {
      expect(all.some(q => q.moduleId === moduleId && q.mode === mode && q.difficulty === difficulty), `${moduleId}/${mode}/L${difficulty}`).toBe(true);
    }
    for (const q of future) {
      expect(bank.find(active => active.id === q.id)).toEqual(q);
      expect(q.review).toBeUndefined();
      for (const ref of collectReferences(q)) {
        const tasks = ref.kind === 'audio' ? production.audioTasks : production.imageTasks;
        expect(tasks.some(task => task.key === ref.key), `${q.id}/${ref.key}`).toBe(true);
        const asset = manifest[ref.kind]?.[ref.key];
        expect(asset, ref.key).toBeDefined();
        if (asset) expect(isValidPublicAsset(asset.src, ref.kind), ref.key).toBe(true);
      }
      for (const entry of audioTextEntries(q)) expect(production.audioTasks.find(task => task.key === entry.key)?.text).toBe(entry.text);
    }
    expect(production.audioTasks.filter(task => task.availability === 'delivered')).toHaveLength(31);
    expect(production.imageTasks.filter(task => task.availability === 'missing')).toHaveLength(0);
    expect(production.imageTasks.filter(task => task.availability === 'generated')).toHaveLength(34);
    expect(production.imageTasks.filter(task => task.availability === 'existing')).toHaveLength(4);
  });

  it('keeps the production inventory one-to-one with question references and verifies the existing story images', () => {
    const raw = z.object({
      voice: z.object({ selection: z.string(), selectionSha256: z.string() }),
      audioTasks: z.array(z.object({ key: z.string(), questionId: z.string() })),
      imageTasks: z.array(z.object({ key: z.string(), questionId: z.string(), availability: z.enum(['missing', 'existing', 'generated']), existingSrc: z.string().optional() })),
    }).parse(JSON.parse(readFileSync(`${root}/production-manifest.json`, 'utf8')));
    expect(createHash('sha256').update(readFileSync(raw.voice.selection)).digest('hex')).toBe(raw.voice.selectionSha256);
    const future = [...planned, ...existingStory];
    for (const [kind, tasks] of [['audio', raw.audioTasks], ['images', raw.imageTasks]] as const) {
      expect(new Set(tasks.map(task => task.key)).size).toBe(tasks.length);
      for (const task of tasks) {
        const question = future.find(item => item.id === task.questionId);
        expect(question, task.key).toBeDefined();
        expect(question && collectReferences(question).some(ref => ref.kind === kind && ref.key === task.key), task.key).toBe(true);
      }
    }
    for (const image of raw.imageTasks.filter(task => task.availability === 'existing')) {
      expect(image.existingSrc, image.key).toBeDefined();
      expect(isValidPublicAsset(image.existingSrc ?? '', 'images'), image.key).toBe(true);
    }
  });

  it('registers 34 unique, real PNG files with matching hashes, dimensions and production keys', () => {
    const catalog = z.object({
      generator: z.literal('built-in-image_gen'), model: z.null(),
      images: z.array(z.object({ key: z.string(), src: z.string(), sha256: z.string(), width: z.number(), height: z.number(), prompt: z.string().min(1) })),
    }).parse(JSON.parse(readFileSync(`${root}/image-generation.json`, 'utf8')));
    expect(catalog.images).toHaveLength(34);
    expect(new Set(catalog.images.map(image => image.sha256)).size).toBe(34);
    for (const image of catalog.images) {
      const bytes = readFileSync(`public${image.src}`);
      expect(isValidPublicAsset(image.src, 'images'), image.key).toBe(true);
      expect(createHash('sha256').update(bytes).digest('hex'), image.key).toBe(image.sha256);
      expect(bytes.readUInt32BE(16)).toBe(image.width);
      expect(bytes.readUInt32BE(20)).toBe(image.height);
      expect(image.width / image.height).toBe(4 / 3);
      expect(production.imageTasks.find(task => task.key === image.key)).toMatchObject({ availability: 'generated', src: image.src });
    }
  });
});
