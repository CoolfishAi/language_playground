import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { isValidPublicAsset } from '../src/lib/content/file-validation.ts';
import { buildDemoBundle, demoCourseSelectionSchema } from '../src/lib/content/demo-bundle.ts';
import { demoAudioCatalogSchema } from '../src/lib/content/demo-audio.ts';
import { artworkCatalogSchema } from '../src/lib/content/artwork.ts';
import { parsePublishedBundle } from '../src/lib/content/published-bundle.ts';
import { correctAudioBindings } from './tts/audio-corrections.ts';
import { validateBank } from '../src/lib/content/schema.ts';
import { parseRetiredExercises } from '../src/lib/content/retired.ts';

// Legacy catalog filenames are retained as source provenance, not a second product version.
const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
const questions = ['listen', 'speak', 'story'].flatMap(name => {
 const input = read(`content/question-bank/${name}.json`);
 if (!Array.isArray(input)) throw new Error(`Invalid question bank: ${name}`);
 return input as unknown[];
});
const selection = demoCourseSelectionSchema.parse(read('content/demo/courses.json'));
const audio = correctAudioBindings(demoAudioCatalogSchema.parse(read('content/demo/audio.json')), read('content/audio-corrections.json'));
const artwork = artworkCatalogSchema.parse(read('content/demo/illustrations.json'));
for (const [kind, items] of [['audio', audio.items], ['images', artwork.images]] as const) {
 for (const item of items) {
  if (!isValidPublicAsset(item.src, kind) || createHash('sha256').update(readFileSync(`public${item.src}`)).digest('hex') !== item.sha256) throw new Error(`Invalid resource: ${item.key}`);
 }
}
// The legacy assembler accepts draft-shaped inputs. Source status is not a content gate.
const assembledQuestions = validateBank(questions).map(({ review, ...question }) => {
 void review;
 return { ...question, status: 'draft' as const };
});
const retired = parseRetiredExercises(read('content/demo/retired.json'));
const source = buildDemoBundle(assembledQuestions, read('content/manifest.json'), artwork, isValidPublicAsset, selection.exerciseIds, { catalog: audio, common: read('content/common-audio.json') }, 'tolerate-missing');
// M25：发布包集合断言——发布包必须与 courses.json 选择完全一致（删 courses ID 立即构建失败）；
// 源题库是候选池，未编入的题目只打印报告不阻塞（编入需要配套音频与 courses 登记）。
// 2026-12-01：候选池里“已登记退役的重复题”必须且只能是不编入的那部分，退役题严禁再回到正式包。
{
 const bankIds = new Set(assembledQuestions.map(question => question.id));
 const selectedIds = [...selection.exerciseIds].sort();
 const retiredIds = new Set(retired.entries.map(entry => entry.id));
 const unknownRetired = [...retiredIds].filter(id => !bankIds.has(id));
 if (unknownRetired.length) throw new Error(`退役题不存在于源题库：${unknownRetired.join(', ')}`);
 const resurrected = selectedIds.filter(id => retiredIds.has(id));
 if (resurrected.length) throw new Error(`退役的重复题仍被编入正式包：${resurrected.join(', ')}`);
 const orphanKeepers = retired.entries.filter(entry => !selectedIds.includes(entry.duplicateOf)).map(entry => entry.duplicateOf);
 if (orphanKeepers.length) throw new Error(`退役题的代表题不在正式包：${[...new Set(orphanKeepers)].join(', ')}`);
 const notSelected = [...bankIds].filter(id => !selectedIds.includes(id)).sort();
 const unexpected = notSelected.filter(id => !retiredIds.has(id));
 if (unexpected.length) throw new Error(`未编入正式包但未登记退役：${unexpected.join(', ')}`);
 const sourceIds = source.questions.map(question => question.id).sort();
 if (JSON.stringify(sourceIds) !== JSON.stringify(selectedIds)) {
  const missing = selectedIds.filter(id => !sourceIds.includes(id));
  const extra = sourceIds.filter(id => !selectedIds.includes(id));
  throw new Error(`发布包与 courses.json 不一致：缺少 ${JSON.stringify(missing)}，多余 ${JSON.stringify(extra)}`);
 }
 console.log(`正式包 ${selectedIds.length} 题；已退役重复题 ${retiredIds.size} 题（${notSelected.join(', ')}）`);
}
const promote = <T extends { status: string }>(entry: T) => ({ ...entry, status: 'published' as const });
const bundle = parsePublishedBundle({
 version: 1,
 questions: source.questions.map(promote),
 manifest: {
  version: source.manifest.version,
  images: Object.fromEntries(Object.entries(source.manifest.images).map(([key, entry]) => [key, promote(entry)])),
  audio: Object.fromEntries(Object.entries(source.manifest.audio).map(([key, entry]) => [key, promote(entry)])),
  animations: {},
 },
 });
writeFileSync('public/content/published.json', JSON.stringify(bundle, null, 2) + '\n');
console.log(`Official bundle: ${bundle.questions.length} exercises (audio keys registered: ${Object.keys(bundle.manifest.audio).length})`);
