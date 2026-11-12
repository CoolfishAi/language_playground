import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import manifest from '../../../content/manifest.json';
import listen from '../../../content/question-bank/listen.json';
import speak from '../../../content/question-bank/speak.json';
import story from '../../../content/question-bank/story.json';
import { validateBank } from '../../../src/lib/content/schema';
import { collectReferences } from '../../../src/lib/content/assets';

describe('draft illustration samples', () => {
  it('registers every referenced illustration as a local draft SVG', () => {
    const keys = validateBank([...listen, ...speak, ...story]).flatMap(q => collectReferences(q).filter(ref => ref.kind === 'images').map(ref => ref.key));
    expect(new Set(keys).size).toBe(178);
    expect(Object.keys(manifest.images)).toEqual(expect.arrayContaining([...new Set(keys)]));
    const files = new Set(Object.values(manifest.images).map(entry => entry.src.replace('/assets/images/', '')));
    expect([...files].sort()).toEqual(readdirSync(resolve('public/assets/images')).filter(name => name.endsWith('.svg')).sort());
    for (const key of keys) {
      const entry = manifest.images[key as keyof typeof manifest.images];
      expect(entry, key).toBeDefined();
      expect(entry.status).toBe('draft');
      expect(entry.alt).toBeTruthy();
      expect(entry.width).toBe(480);
      expect(entry.height).toBe(360);
      const xml = readFileSync(resolve('public', `.${entry.src}`), 'utf8');
      const doc = new DOMParser().parseFromString(xml, 'image/svg+xml');
      expect(doc.querySelector('parsererror')).toBeNull();
      expect(doc.documentElement.tagName.toLowerCase()).toBe('svg');
      expect(doc.documentElement.getAttribute('viewBox')).toBe('0 0 480 360');
      expect(doc.querySelector('text')).toBeNull();
    }
  });
  it('uses versioned planting candidates while preserving the prior draft resources', () => {
    const planting = validateBank(story).find(q => q.id === 'ST002');
    expect(planting?.version).toBe(2);
    expect(planting?.status).toBe('draft');
    expect(planting && 'cards' in planting ? planting.cards.map(card => card.imageKey) : []).toEqual(
      [1, 2, 3, 4].map(i => `story.ST002.card${i}.v2`),
    );
    for (const i of [1, 2, 3, 4]) {
      expect(Object.keys(manifest.images)).toContain(`story.ST002.card${i}.v1`);
      expect(Object.keys(manifest.images)).toContain(`story.ST002.card${i}.v2`);
    }
  });
  it.each(['L007', 'L009', 'L010', 'L012', 'L013', 'L015', 'L016', 'L017'])('keeps both versions of %s pictures', id => {
    const exercise = validateBank(listen).find(q => q.id === id);
    expect(exercise?.version).toBe(2);
    expect(exercise?.status).toBe('draft');
    if (!exercise || exercise.type !== 'picture_select') throw new Error(`Missing ${id}`);
    expect(exercise.acceptedOptionIds).toEqual(['option1']);
    expect(exercise.options.map(option => option.imageKey)).toEqual([1, 2, 3].map(i => `listen.${id}.option${i}.v2`));
    for (const i of [1, 2, 3]) expect(Object.keys(manifest.images)).toContain(`listen.${id}.option${i}.v1`);
  });
  it.each(['S006', 'S007', 'S008', 'S010'])('keeps both versions of %s scene', id => {
    const exercise = validateBank(speak).find(q => q.id === id);
    expect(exercise?.version).toBe(id === 'S007' || id === 'S010' ? 3 : 2);
    expect(exercise?.status).toBe('draft');
    if (!exercise || !('sceneImageKey' in exercise)) throw new Error(`Missing scene for ${id}`);
    expect(exercise.sceneImageKey).toBe(`speak.${id}.scene.v2`);
    expect(Object.keys(manifest.images)).toContain(`speak.${id}.scene.v1`);
    expect(Object.keys(manifest.images)).toContain(`speak.${id}.scene.v2`);
  });
  it('references versioned draft images for every story without discarding v1', () => {
    for (const question of validateBank(story).filter(q => q.type === 'picture_order')) {
      expect(question.version, question.id).toBe(question.id === 'ST001' || question.id === 'ST011' ? 3 : 2);
      expect(question.status, question.id).toBe('draft');
      question.cards.forEach((card, index) => {
        const base = `story.${question.id}.card${index + 1}`;
        expect(card.imageKey).toBe(`${base}.v2`);
        expect(Object.keys(manifest.images)).toContain(`${base}.v1`);
        expect(Object.keys(manifest.images)).toContain(`${base}.v2`);
      });
    }
  });
});
