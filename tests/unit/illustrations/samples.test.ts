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
    expect(Object.keys(manifest.images).sort()).toEqual([...new Set(keys)].sort());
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
});
