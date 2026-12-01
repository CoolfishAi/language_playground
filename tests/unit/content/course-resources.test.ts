// @vitest-environment node
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { generateCourseResources } from '../../../scripts/build-course-resources';
import { parsePublishedBundle } from '@/lib/content/published-bundle';
import { collectReferences } from '@/lib/content/assets';

const bundle = parsePublishedBundle(JSON.parse(readFileSync('public/content/published.json', 'utf8')));

it('maps every formal question and real resource, including corrected audio sources', () => {
  const doc = generateCourseResources(bundle);
  expect(doc).toContain('167 道课程题目');
  expect(doc).toContain('337 个音频键');
  for (const q of bundle.questions) {
    expect(doc).toContain(`### ${q.id}`);
    expect(doc).toContain(q.prompt.text);
    if ('options' in q) for (const option of q.options) expect(doc).toContain(option.label);
    for (const ref of collectReferences(q)) {
      expect(doc).toContain(ref.key);
      const asset = bundle.manifest[ref.kind]?.[ref.key];
      // Pending TTS keys are listed as "待生成" in the document without a file link.
      if (asset) expect(doc).toContain(`./public${asset.src}`);
      else if (ref.kind === 'audio') expect(doc).toContain('待生成');
    }
  }
  expect(doc).toContain(`./public${bundle.manifest.audio['listen.L002.prompt.v1'].src}`);
  expect(doc).toContain('家长指导');
  expect(doc).toContain('儿童回合');
  expect(doc).toContain('没有 audioKey 的文字不标记为已有配音');
});

it('rejects missing bindings, mismatched wording and unsafe links; escapes document text', () => {
  const missing = structuredClone(bundle);
  delete missing.manifest.images[Object.keys(missing.manifest.images)[0]];
  expect(() => generateCourseResources(missing)).toThrow();
  const mismatch = structuredClone(bundle);
  mismatch.manifest.audio[mismatch.questions[0].prompt.audioKey].text = '错误录音文案';
  expect(() => generateCourseResources(mismatch)).toThrow();
  const unsafe = structuredClone(bundle);
  unsafe.manifest.images[Object.keys(unsafe.manifest.images)[0]].src = '/assets/../private.png';
  expect(() => generateCourseResources(unsafe)).toThrow();
  const escaped = structuredClone(bundle);
  escaped.questions[0].title = '小猫|<script>\n新行';
  const doc = generateCourseResources(escaped);
  expect(doc).toContain('小猫\\|&lt;script&gt;<br>新行');
  expect(doc).not.toContain('<script>');
});

it('keeps the committed resource document synchronized with the formal bundle', () => {
  expect(readFileSync('COURSE_RESOURCES.md', 'utf8').replaceAll('\r\n', '\n')).toBe(generateCourseResources(bundle));
});
