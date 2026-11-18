import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import rawManifest from '../../../content/manifest.json';
import listen from '../../../content/question-bank/listen.json';
import speak from '../../../content/question-bank/speak.json';
import story from '../../../content/question-bank/story.json';
import { validateBank, manifestSchema, type Manifest } from '../../../src/lib/content/schema';
import { collectReferences } from '../../../src/lib/content/assets';

const manifest = manifestSchema.parse(rawManifest);
// 2026-11-17 batch (L041-L070 / S035-S064 / ST023-ST052) are gouache-comic exercises.
// Some reuse legacy images that still carry an SVG source, but these new exercises are not
// part of the historical SVG production era and are not present in the legacy review pages.
const newBatchIds = new Set<string>([
  ...Array.from({ length: 30 }, (_, i) => 'L' + String(41 + i).padStart(3, '0')),
  ...Array.from({ length: 30 }, (_, i) => 'S' + String(35 + i).padStart(3, '0')),
  ...Array.from({ length: 30 }, (_, i) => 'ST' + String(23 + i).padStart(3, '0')),
]);
const isLegacySvgEra = (id: string): boolean => !newBatchIds.has(id);
// These assertions protect SVG production sources; runtime comics have separate contract tests.
function sourceSvg(entry: Manifest['images'][string]): string {
  const src = entry.artwork?.sourceSvg ?? entry.src;
  expect(src).toMatch(/^\/assets\/images\/[^/]+\.svg$/);
  return src;
}

describe('retained draft SVG production sources', () => {
  it('keeps L018 blind review copies free of identity labels', () => {
    for (const n of [1, 2, 3]) {
      const source = readFileSync(`content/course-production/L018/option${n}-blind.svg`, 'utf8').replace(/\r\n/g, '\n');
      const svg = new DOMParser().parseFromString(source, 'image/svg+xml');
      expect(svg.querySelector('parsererror')).toBeNull();
      expect(svg.querySelector('text')).toBeNull();
      expect(source).not.toMatch(/妈妈|爸爸/);
      expect(svg.documentElement.getAttribute('viewBox')).toBe('0 0 480 360');
      const original = readFileSync(`content/course-production/L018/option${n}-candidate.svg`, 'utf8').replace(/\r\n/g, '\n');
      expect(source).toBe(original.replace(/ aria-label="[^"]*"/, '').replace(/<rect x="289" y="280"[^>]*\/><text x="322"[^>]*>[^<]*<\/text>/, ''));
    }
  });
  it('uses the S015 activity-options draft while retaining the original scene', () => {
    const q = validateBank(speak).find(item => item.id === 'S015');
    if (!q || q.type !== 'question_answer') throw new Error('Missing S015');
    expect(q.version).toBe(3);
    expect(q.status).toBe('draft');
    expect(q.sceneImageKey).toBe('speak.S015.scene.v2');
    expect(q.parentGuide.instruction).toContain('不限定积木');
    const entry = manifest.images['speak.S015.scene.v2' as keyof typeof manifest.images];
    const svg = readFileSync(resolve('public', `.${sourceSvg(entry)}`), 'utf8');
    expect(svg).toEqual(readFileSync('content/course-production/S015/scene-activities-draft.svg', 'utf8'));
    for (const id of ['blocks', 'ball', 'puzzle']) expect(svg).toContain(`id="${id}"`);
    expect(Object.keys(manifest.images)).toContain('speak.S015.scene.v1');
  });
  it('uses the S011 drinking candidate while preserving the prior scene', () => {
    const q = validateBank(speak).find(item => item.id === 'S011');
    if (!q || q.type !== 'sentence_expansion') throw new Error('Missing S011');
    expect(q.version).toBe(3);
    expect(q.status).toBe('draft');
    expect(q.sceneImageKey).toBe('speak.S011.scene.v2');
    const entry = manifest.images['speak.S011.scene.v2' as keyof typeof manifest.images];
    const svg = readFileSync(resolve('public', `.${sourceSvg(entry)}`), 'utf8');
    expect(svg).toEqual(readFileSync('content/course-production/S011/scene-drinking-draft.svg', 'utf8'));
    expect(svg).toContain('id="water-surface"');
    expect(svg).toContain('id="tongue"');
    expect(Object.keys(manifest.images)).toContain('speak.S011.scene.v1');
  });
  it('uses the S009 drawing candidate while preserving the earlier scene', () => {
    const q = validateBank(speak).find(item => item.id === 'S009');
    if (!q || q.type !== 'sentence_expansion') throw new Error('Missing S009');
    expect(q.version).toBe(3);
    expect(q.status).toBe('draft');
    expect(q.sceneImageKey).toBe('speak.S009.scene.v2');
    const entry = manifest.images['speak.S009.scene.v2' as keyof typeof manifest.images];
    const svg = readFileSync(resolve('public', `.${sourceSvg(entry)}`), 'utf8');
    expect(svg).toEqual(readFileSync('content/course-production/S009/scene-drawing-draft.svg', 'utf8'));
    expect(svg).toContain('id="crayon"');
    expect(svg).toContain('id="flower"');
    expect(Object.keys(manifest.images)).toContain('speak.S009.scene.v1');
  });
  it('uses the S012 search scene without placing the ball under the table', () => {
    const q = validateBank(speak).find(item => item.id === 'S012');
    if (!q || q.type !== 'sentence_expansion') throw new Error('Missing S012');
    expect(q.version).toBe(2);
    expect(q.status).toBe('draft');
    expect(q.sceneImageKey).toBe('speak.S012.scene.v2');
    const entry = manifest.images['speak.S012.scene.v2' as keyof typeof manifest.images];
    const svg = readFileSync(resolve('public', `.${sourceSvg(entry)}`), 'utf8');
    expect(svg).toEqual(readFileSync('content/course-production/S012/scene-search-draft.svg', 'utf8'));
    expect(svg).toContain('id="thought-ball"');
    expect(svg).toContain('id="empty-under-table"');
    expect(Object.keys(manifest.images)).toContain('speak.S012.scene.v1');
    expect(q.parentGuide.instruction).toContain('其他合理');
  });
  it('uses the L008 eating candidate while retaining the prior image', () => {
    const q = validateBank(listen).find(item => item.id === 'L008');
    if (!q || q.type !== 'picture_select') throw new Error('Missing L008');
    expect(q.options[2].imageKey).toBe('listen.L008.eating.v2');
    const entry = manifest.images['listen.L008.eating.v2' as keyof typeof manifest.images];
    expect(entry.status).toBe('draft');
    expect(readFileSync(resolve('public', `.${sourceSvg(entry)}`))).toEqual(readFileSync('content/course-production/L008/option3-eating-candidate.svg'));
    expect(Object.keys(manifest.images)).toContain('listen.L008.option3.v1');
  });
  it('uses the S017 emotion scene and respects the friend’s wishes', () => {
    const q = validateBank(speak).find(item => item.id === 'S017');
    if (!q || q.type !== 'question_answer') throw new Error('Missing S017');
    expect(q.version).toBe(2);
    expect(q.status).toBe('draft');
    expect(q.sceneImageKey).toBe('speak.S017.scene.v2');
    expect(q.parentGuide.instruction).toContain('安静');
    expect(q.parentGuide.instruction).toContain('不强迫');
    const entry = manifest.images['speak.S017.scene.v2' as keyof typeof manifest.images];
    expect(entry.status).toBe('draft');
    expect(readFileSync(resolve('public', `.${sourceSvg(entry)}`))).toEqual(readFileSync('content/course-production/S017/scene-candidate.svg'));
    expect(Object.keys(manifest.images)).toContain('speak.S017.scene.v1');
  });
  it('uses the S016 rainy-day scene and open-ended guidance', () => {
    const q = validateBank(speak).find(item => item.id === 'S016');
    if (!q || q.type !== 'question_answer') throw new Error('Missing S016');
    expect(q.version).toBe(2);
    expect(q.status).toBe('draft');
    expect(q.sceneImageKey).toBe('speak.S016.scene.v2');
    expect(q.parentGuide.instruction).toContain('不限于图中');
    expect(q.parentGuide.instruction).toContain('独自玩');
    const entry = manifest.images['speak.S016.scene.v2' as keyof typeof manifest.images];
    expect(entry.status).toBe('draft');
    expect(readFileSync(resolve('public', `.${sourceSvg(entry)}`))).toEqual(readFileSync('content/course-production/S016/scene-candidate.svg'));
    expect(Object.keys(manifest.images)).toContain('speak.S016.scene.v1');
  });
  it('uses the S014 shared-play scene and keeps the original image', () => {
    const q = validateBank(speak).find(item => item.id === 'S014');
    if (!q || q.type !== 'question_answer') throw new Error('Missing S014');
    expect(q.version).toBe(3);
    expect(q.status).toBe('draft');
    expect(q.sceneImageKey).toBe('speak.S014.scene.v3');
    expect(q.hints[1].text).toContain('其他人');
    expect(q.parentGuide.instruction).toContain('自己玩');
    const entry = manifest.images['speak.S014.scene.v3' as keyof typeof manifest.images];
    expect(readFileSync(resolve('public', `.${sourceSvg(entry)}`))).toEqual(readFileSync('content/course-production/S014/candidate-scene-v3.svg'));
    expect(Object.keys(manifest.images)).toContain('speak.S014.scene.v2');
    expect(Object.keys(manifest.images)).toContain('speak.S014.scene.v1');
  });
  it('uses the S004 kitchen candidate and retains the previous scene', () => {
    const q = validateBank(speak).find(item => item.id === 'S004');
    if (!q || q.type !== 'picture_description') throw new Error('Missing S004');
    expect(q.version).toBe(3);
    expect(q.status).toBe('draft');
    expect(q.sceneImageKey).toBe('speak.S004.scene.v2');
    const entry = manifest.images['speak.S004.scene.v2' as keyof typeof manifest.images];
    expect(entry.status).toBe('draft');
    expect(readFileSync(resolve('public', `.${sourceSvg(entry)}`))).toEqual(readFileSync('content/course-production/S004/scene-candidate-draft.svg'));
    expect(Object.keys(manifest.images)).toContain('speak.S004.scene.v1');
  });
  it('uses the S005 dog-and-ball candidate and retains the previous scene', () => {
    const q = validateBank(speak).find(item => item.id === 'S005');
    if (!q || q.type !== 'picture_description') throw new Error('Missing S005');
    expect(q.version).toBe(3);
    expect(q.status).toBe('draft');
    expect(q.sceneImageKey).toBe('speak.S005.scene.v2');
    const entry = manifest.images['speak.S005.scene.v2' as keyof typeof manifest.images];
    expect(entry.status).toBe('draft');
    expect(readFileSync(resolve('public', `.${sourceSvg(entry)}`))).toEqual(readFileSync('content/course-production/S005/scene-candidate.svg'));
    expect(Object.keys(manifest.images)).toContain('speak.S005.scene.v1');
  });
  it('uses the S003 handwashing candidate and retains the previous scene', () => {
    const q = validateBank(speak).find(item => item.id === 'S003');
    if (!q || q.type !== 'picture_description') throw new Error('Missing S003');
    expect(q.version).toBe(3);
    expect(q.status).toBe('draft');
    expect(q.sceneImageKey).toBe('speak.S003.scene.v2');
    const entry = manifest.images['speak.S003.scene.v2' as keyof typeof manifest.images];
    expect(entry.status).toBe('draft');
    expect(readFileSync(resolve('public', `.${sourceSvg(entry)}`))).toEqual(readFileSync('content/course-production/S003/scene-candidate.svg'));
    expect(Object.keys(manifest.images)).toContain('speak.S003.scene.v1');
  });
  it('uses the S002 skipping-rope candidate and retains the previous scene', () => {
    const q = validateBank(speak).find(item => item.id === 'S002');
    if (!q || q.type !== 'picture_description') throw new Error('Missing S002');
    expect(q.version).toBe(3);
    expect(q.status).toBe('draft');
    expect(q.sceneImageKey).toBe('speak.S002.scene.v2');
    const entry = manifest.images['speak.S002.scene.v2' as keyof typeof manifest.images];
    expect(entry.status).toBe('draft');
    expect(readFileSync(resolve('public', `.${sourceSvg(entry)}`))).toEqual(readFileSync('content/course-production/S002/scene-candidate.svg'));
    expect(Object.keys(manifest.images)).toContain('speak.S002.scene.v1');
  });
  it('uses the L027 spill-action candidates while preserving earlier drafts', () => {
    const q = validateBank(listen).find(item => item.id === 'L027');
    if (!q || q.type !== 'picture_select') throw new Error('Missing L027');
    expect(q.version).toBe(3);
    expect(q.status).toBe('draft');
    expect(q.acceptedOptionIds).toEqual(['option1']);
    expect(q.options.map(option => option.imageKey)).toEqual([1, 2, 3].map(i => `listen.L027.option${i}.v2`));
    for (const i of [1, 2, 3]) {
      const entry = manifest.images[`listen.L027.option${i}.v2` as keyof typeof manifest.images];
      expect(entry.status).toBe('draft');
      expect(readFileSync(resolve('public', `.${sourceSvg(entry)}`))).toEqual(readFileSync(`content/course-production/L027/option${i}.svg`));
      expect(Object.keys(manifest.images)).toContain(`listen.L027.option${i}.v1`);
    }
  });
  it('uses the three L025 weather candidates without discarding previous resources', () => {
    const q = validateBank(listen).find(item => item.id === 'L025');
    if (!q || q.type !== 'picture_select') throw new Error('Missing L025');
    expect(q.version).toBe(3);
    expect(q.status).toBe('draft');
    expect(q.acceptedOptionIds).toEqual(['option1']);
    expect(q.options.map(option => option.imageKey)).toEqual([1,2,3].map(i=>`listen.L025.option${i}.v2`));
    for (const i of [1,2,3]) {
      const entry = manifest.images[`listen.L025.option${i}.v2` as keyof typeof manifest.images];
      expect(entry.status).toBe('draft');
      expect(readFileSync(resolve('public', `.${sourceSvg(entry)}`))).toEqual(readFileSync(`content/course-production/L025/option${i}-candidate.svg`));
      expect(Object.keys(manifest.images)).toContain(`listen.L025.option${i}.v1`);
    }
  });
  it('uses the L026 swimming candidate while retaining the old illustration', () => {
    const q = validateBank(listen).find(item => item.id === 'L026');
    if (!q || q.type !== 'picture_select') throw new Error('Missing L026');
    expect(q.version).toBe(3);
    expect(q.status).toBe('draft');
    expect(q.acceptedOptionIds).toEqual(['option1']);
    expect(q.options[2].imageKey).toBe('listen.L026.swimming.v2');
    const entry = manifest.images['listen.L026.swimming.v2' as keyof typeof manifest.images];
    expect(entry.status).toBe('draft');
    expect(readFileSync(resolve('public', `.${sourceSvg(entry)}`))).toEqual(readFileSync('content/course-production/L026/option3-candidate.svg'));
    expect(Object.keys(manifest.images)).toContain('listen.L026.option3.v1');
  });
  it('uses a single drying-hands draft for the last L023 distractor frame', () => {
    const q = validateBank(listen).find(item => item.id === 'L023');
    if (!q || q.type !== 'sequence_select') throw new Error('Missing L023');
    expect(q.version).toBe(4);
    expect(q.status).toBe('draft');
    expect(q.acceptedOptionIds).toEqual(['option1']);
    expect(q.options[2].frames[1].imageKey).toBe('listen.L023.dry-hands.v2');
    expect(q.options[0].frames[1].imageKey).toBe('story.ST005.card3.v2');
    expect(q.options[1].frames[0].imageKey).toBe('story.ST005.card3.v2');
    const entry = manifest.images['listen.L023.dry-hands.v2' as keyof typeof manifest.images];
    expect(entry.status).toBe('draft');
    const svg = readFileSync(resolve('public', `.${sourceSvg(entry)}`), 'utf8');
    expect(svg).toEqual(readFileSync('content/course-production/L023/dry-hands-v2.svg', 'utf8'));
    expect(svg).toContain('id="towel-folds"');
    expect(Object.keys(manifest.images)).toContain('listen.L023.option3.frame2.v1');
  });
  it('uses distinct L019 action drafts with the placed apple resting on the plate', () => {
    const q = validateBank(listen).find(item => item.id === 'L019');
    if (!q || q.type !== 'sequence_select') throw new Error('Missing L019');
    expect(q.version).toBe(3);
    expect(q.status).toBe('draft');
    expect(q.acceptedOptionIds).toEqual(['option1']);
    expect(q.options.map(option => option.frames.map(frame => frame.imageKey))).toEqual([
      ['listen.L019.take-table.v2','listen.L019.place-plate.v2'],
      ['listen.L019.place-plate.v2','listen.L019.take-plate.v2'],
      ['listen.L019.take-table.v2','listen.L019.hold.v2'],
    ]);
    const entry = manifest.images['listen.L019.place-plate.v2' as keyof typeof manifest.images];
    const svg = readFileSync(resolve('public', `.${sourceSvg(entry)}`), 'utf8');
    expect(entry.status).toBe('draft');
    expect(svg).toContain('translate(322 215)');
    expect(svg).toEqual(readFileSync('content/course-production/L019/place-plate-v2.svg', 'utf8'));
    expect(Object.keys(manifest.images)).toContain('listen.L019.option1.frame1.v1');
  });
  it('uses the same L022 shoe and door drafts in both sequence orders', () => {
    const q = validateBank(listen).find(item => item.id === 'L022');
    if (!q || q.type !== 'sequence_select') throw new Error('Missing L022');
    expect(q.version).toBe(3);
    expect(q.status).toBe('draft');
    expect(q.acceptedOptionIds).toEqual(['option1']);
    expect(q.options.map(option => option.frames.map(frame => frame.imageKey))).toEqual([
      ['listen.L022.shoe.v2','listen.L022.door.v2'],
      ['listen.L022.door.v2','listen.L022.shoe.v2'],
      ['listen.L022.option3.frame1.v1','listen.L022.option3.frame2.v1'],
    ]);
    for (const name of ['shoe','door']) {
      const entry = manifest.images[`listen.L022.${name}.v2` as keyof typeof manifest.images];
      expect(entry.status).toBe('draft');
      expect(readFileSync(resolve('public', `.${sourceSvg(entry)}`))).toEqual(readFileSync(`content/course-production/L022/${name}.svg`));
    }
    expect(Object.keys(manifest.images)).toContain('listen.L022.option1.frame1.v1');
  });
  it('keeps the L021 draft scenes consistent across the three sequences', () => {
    const q = validateBank(listen).find(item => item.id === 'L021');
    if (!q || q.type !== 'sequence_select') throw new Error('Missing L021');
    expect(q.version).toBe(3);
    expect(q.status).toBe('draft');
    expect(q.acceptedOptionIds).toEqual(['option1']);
    expect(q.options.map(option => option.frames.map(frame => frame.imageKey))).toEqual([
      ['listen.L021.place-book.v2','listen.L021.pick-ball-after-book.v2'],
      ['listen.L021.pick-ball-first.v2','listen.L021.place-book-after-ball.v2'],
      ['listen.L021.place-book.v2','listen.L021.book-stays.v2'],
    ]);
    for (const name of ['place-book','pick-ball-after-book','pick-ball-first','place-book-after-ball','book-stays']) {
      const entry = manifest.images[`listen.L021.${name}.v2` as keyof typeof manifest.images];
      expect(entry.status).toBe('draft');
      expect(readFileSync(resolve('public', `.${sourceSvg(entry)}`))).toEqual(readFileSync(`content/course-production/L021/${name}.svg`));
    }
    expect(Object.keys(manifest.images)).toContain('listen.L021.option1.frame1.v1');
  });
  it('uses the five L020 draft scenes in the intended two-step sequences', () => {
    const q = validateBank(listen).find(item => item.id === 'L020');
    if (!q || q.type !== 'sequence_select') throw new Error('Missing L020');
    expect(q.version).toBe(3);
    expect(q.status).toBe('draft');
    expect(q.acceptedOptionIds).toEqual(['option1']);
    expect(q.options.map(option => option.frames.map(frame => frame.imageKey))).toEqual([
      ['listen.L020.blue-pick.v2','listen.L020.red-in-box.v2'],
      ['listen.L020.red-in-box.v2','listen.L020.blue-after-red.v2'],
      ['listen.L020.red-pick.v2','listen.L020.red-hold.v2'],
    ]);
    for (const name of ['blue-pick','red-in-box','blue-after-red','red-pick','red-hold']) {
      const entry = manifest.images[`listen.L020.${name}.v2` as keyof typeof manifest.images];
      expect(entry.status).toBe('draft');
      expect(readFileSync(resolve('public', `.${sourceSvg(entry)}`))).toEqual(readFileSync(`content/course-production/L020/${name}.svg`));
    }
    expect(Object.keys(manifest.images)).toContain('listen.L020.option1.frame1.v1');
  });
  it('uses distinguishable draft scenes for L024 while preserving previous resources', () => {
    const q = validateBank(listen).find(item => item.id === 'L024');
    if (!q || q.type !== 'sequence_select') throw new Error('Missing L024');
    expect(q.version).toBe(3);
    expect(q.status).toBe('draft');
    expect(q.acceptedOptionIds).toEqual(['option1']);
    const keys = q.options.map(option => option.frames.map(frame => frame.imageKey));
    expect(keys).toEqual([
      ['listen.L024.pour.v2','listen.L024.ground.v2'],
      ['listen.L024.ground.v2','listen.L024.pour.v2'],
      ['listen.L024.pour.v2','listen.L024.hold.v2'],
    ]);
    for (const name of ['pour','ground','hold']) {
      const entry = manifest.images[`listen.L024.${name}.v2` as keyof typeof manifest.images];
      expect(entry.status).toBe('draft');
      expect(readFileSync(resolve('public', `.${sourceSvg(entry)}`))).toEqual(readFileSync(`content/course-production/L024/${name}.svg`));
    }
    expect(Object.keys(manifest.images)).toContain('listen.L024.option1.frame1.v1');
  });
  it('keeps the historical listening and speaking review index aligned with source SVGs', () => {
    const html = readFileSync('content/course-production/listen-speak-review.html', 'utf8');
    const doc = new DOMParser().parseFromString(html, 'text/html');
    for (const q of validateBank([...listen, ...speak]).filter(q=>isLegacySvgEra(q.id) && q.mode==='teaching' && collectReferences(q).filter(r => r.kind === 'images').every(r => manifest.images[r.key].artwork?.sourceSvg))) {
      const section = doc.getElementById(q.id);
      expect(section, q.id).not.toBeNull();
      const keys = [...new Set(collectReferences(q).filter(ref => ref.kind === 'images').map(ref => ref.key))];
      const expected = keys.map(key => `../../public${sourceSvg(manifest.images[key as keyof typeof manifest.images])}`);
      const current = [...section!.querySelectorAll('.grid:first-of-type img')].map(img => img.getAttribute('src'));
      expect(current, q.id).toEqual(expected);
    }
  });
  it('keeps each story production SVG aligned with its retained source', () => {
    const source = (id: string, index: number): string => {
      if (id === 'ST011') return `public/assets/images/ST011-proposal/card${index}.svg`;
      if (id === 'ST012') return `content/course-production/ST012/st012-${['morning', 'day', 'evening'][index - 1]}.svg`;
      return `content/course-production/${id}/card${index}.svg`;
    };
    for (const q of validateBank(story).filter(item => item.type === 'picture_order').filter(item => /^ST\d+$/.test(item.id)).filter(item => isLegacySvgEra(item.id)).filter(item => item.cards.every(c => manifest.images[c.imageKey]?.artwork?.sourceSvg))) {
      q.cards.forEach((card, index) => {
        const asset = manifest.images[card.imageKey as keyof typeof manifest.images];
        expect(readFileSync(source(q.id, index + 1)), `${q.id} card ${index + 1}`).toEqual(readFileSync(resolve('public', `.${sourceSvg(asset)}`)));
      });
    }
  });
  it('retains every historical SVG production source alongside new reference-based rasters', () => {
    const keys = validateBank([...listen, ...speak, ...story]).filter(q=>isLegacySvgEra(q.id) && q.mode==='teaching').flatMap(q => collectReferences(q).filter(ref => ref.kind === 'images' && (manifest.images[ref.key]?.artwork?.sourceSvg || manifest.images[ref.key]?.src.endsWith('.svg'))).map(ref => ref.key));
    expect(new Set(keys).size).toBe(167);
    expect(Object.keys(manifest.images)).toEqual(expect.arrayContaining([...new Set(keys)]));
    const files = new Set(Object.values(manifest.images).filter(entry => entry.artwork?.sourceSvg || entry.src.endsWith('.svg')).map(entry => sourceSvg(entry).replace('/assets/images/', '')));
    expect([...files].sort()).toEqual(readdirSync(resolve('public/assets/images')).filter(name => name.endsWith('.svg')).sort());
    for (const key of keys) {
      const entry = manifest.images[key as keyof typeof manifest.images];
      expect(entry, key).toBeDefined();
      expect(entry.status).toBe('draft');
      expect(entry.alt).toBeTruthy();
      expect(entry.width).toBeGreaterThan(0);
      expect(entry.height).toBeGreaterThan(0);
      const xml = readFileSync(resolve('public', `.${sourceSvg(entry)}`), 'utf8');
      const doc = new DOMParser().parseFromString(xml, 'image/svg+xml');
      expect(doc.querySelector('parsererror')).toBeNull();
      expect(doc.documentElement.tagName.toLowerCase()).toBe('svg');
      expect(doc.documentElement.getAttribute('viewBox')).toBe('0 0 480 360');
      expect(doc.documentElement.getAttribute('width')).toBe('480');
      expect(doc.documentElement.getAttribute('height')).toBe('360');
      expect(doc.querySelector('text')).toBeNull();
    }
  });
  it('uses versioned planting candidates while preserving the prior draft resources', () => {
    const planting = validateBank(story).find(q => q.id === 'ST002');
    expect(planting?.version).toBe(3);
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
    expect(exercise?.version).toBe(id === 'L012' ? 4 : 3);
    expect(exercise?.status).toBe('draft');
    if (!exercise || exercise.type !== 'picture_select') throw new Error(`Missing ${id}`);
    expect(exercise.acceptedOptionIds).toEqual(['option1']);
    expect(exercise.options.map(option => option.imageKey)).toEqual([1, 2, 3].map(i => `listen.${id}.option${i}.v${id === 'L012' ? 3 : 2}`));
    for (const i of [1, 2, 3]) expect(Object.keys(manifest.images)).toContain(`listen.${id}.option${i}.v1`);
  });
  it('enlarges all L012 blocks with the same transform while retaining the previous drafts', () => {
    for (const i of [1, 2, 3]) {
      const entry = manifest.images[`listen.L012.option${i}.v3` as keyof typeof manifest.images];
      expect(entry.status).toBe('draft');
      const doc = new DOMParser().parseFromString(readFileSync(resolve('public', `.${sourceSvg(entry)}`), 'utf8'), 'image/svg+xml');
      expect(doc.querySelector('g')?.getAttribute('transform')).toBe('translate(-120 -141) scale(1.5)');
      expect(Object.keys(manifest.images)).toContain(`listen.L012.option${i}.v2`);
    }
  });
  it.each(['S006', 'S007', 'S008', 'S010'])('keeps both versions of %s scene', id => {
    const exercise = validateBank(speak).find(q => q.id === id);
    expect(exercise?.version).toBe(3);
    expect(exercise?.status).toBe('draft');
    if (!exercise || !('sceneImageKey' in exercise)) throw new Error(`Missing scene for ${id}`);
    expect(exercise.sceneImageKey).toBe(`speak.${id}.scene.v2`);
    expect(Object.keys(manifest.images)).toContain(`speak.${id}.scene.v1`);
    expect(Object.keys(manifest.images)).toContain(`speak.${id}.scene.v2`);
  });
  it('references versioned draft images for every story without discarding v1', () => {
    for (const question of validateBank(story).filter(q => q.type === 'picture_order').filter(q => /^ST\d+$/.test(q.id)).filter(q => isLegacySvgEra(q.id)).filter(q => q.cards.every(c => manifest.images[c.imageKey]?.artwork?.sourceSvg))) {
      expect(question.version, question.id).toBe(question.id === 'ST003' ? 4 : 3);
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
