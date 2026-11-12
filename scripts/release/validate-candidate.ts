import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { isAbsolute, relative, resolve } from 'node:path';
import { ledgerSchema, validateEntry } from '../content-review/review.ts';
import { validateBank, manifestSchema } from '../../src/lib/content/schema.ts';
import { collectReferences, validateAssets } from '../../src/lib/content/assets.ts';
import { buildPublishedBundle } from '../../src/lib/content/published-bundle.ts';
import { commonAudioSchema, validateCommonAudio } from '../../src/lib/content/common-audio.ts';
import { isValidPublicAsset } from '../../src/lib/content/file-validation.ts';
import type { ResourceKind } from '../../src/lib/content/assets.ts';

type FileCheck = (src: string, kind: ResourceKind) => boolean;
export function inspectCandidate(input: unknown, manifestInput: unknown, commonInput: unknown, exists: FileCheck, ledgerInput: unknown, fileHash: (src: string) => string | null, imageFormat: (src: string) => boolean) {
  const questions = validateBank(input);
  const manifest = manifestSchema.parse(manifestInput);
  const common = commonAudioSchema.parse(commonInput);
  const ledger = ledgerInput == null ? null : ledgerSchema.parse(ledgerInput);
  if (ledger && new Set(ledger.entries.map(e => e.id)).size !== ledger.entries.length) throw new Error('duplicate ledger IDs');
  const commonBlockers = validateCommonAudio(manifest, exists, common.encouragement.text);
  const results = questions.map(q => {
    const blockers: string[] = [...commonBlockers];
    if (q.status !== 'published') blockers.push(`题目状态为 ${q.status}，尚未发布`);
    if (!q.review) blockers.push('缺少题目人工审核记录');
    // Run the same resource checks as the published gate on a temporary projection.
    blockers.push(...validateAssets([{ ...q, status: 'published' }], manifest, exists));
    const references = collectReferences(q);
    for (const ref of references) {
      const entry = manifest[ref.kind]?.[ref.key];
      if (entry && !exists(entry.src, ref.kind)) blockers.push(ref.key + ': 资源文件缺失或签名无效 ' + entry.src);
      if (ref.kind === 'images' && entry && !imageFormat(entry.src)) blockers.push(`${ref.key}: 正式图片须为 GPT-image2.6 的 PNG/JPG，当前 ${entry.src}`);
    }
    const audioTexts: Array<[string, string]> = [[q.prompt.audioKey, q.prompt.text]];
    for (const hint of q.hints) if (hint.audioKey) audioTexts.push([hint.audioKey, hint.text]);
    if ('followUpQuestions' in q) for (const f of q.followUpQuestions) audioTexts.push([f.audioKey, f.text]);
    if ('modelAudioKey' in q) audioTexts.push([q.modelAudioKey, q.modelStory]);
    if (q.type === 'dialogue') for (const turn of q.dialogueTurns) if (turn.role !== 'child') audioTexts.push([turn.audioKey, turn.text]);
    for (const [key, expected] of audioTexts) if (manifest.audio[key] && manifest.audio[key].text !== expected) blockers.push(`${key}: audio 文本与题目不一致`);
    const record = ledger?.entries.find(e => e.id === q.id);
    if (!record) blockers.push('缺少对应题目审核台账');
    else {
      blockers.push(...validateEntry(q, manifest, record, fileHash).map(issue => `审核台账: ${issue}`));
      if (record.conclusion !== 'approved' || !record.review || !q.review || JSON.stringify(record.review) !== JSON.stringify(q.review)) blockers.push('审核台账: 人工批准或题目 review 不匹配');
      for (const [name, check] of Object.entries(record.checks)) if (check.status !== 'passed' || !check.evidence.trim()) blockers.push(`审核台账: ${name} 缺少通过结果或人工证据`);
    }
    return { id: q.id, moduleId: q.moduleId, version: q.version, references, blockers: [...new Set(blockers)] };
  });
  let publishedGate: string;
  let covered = false;
  try {
    const bundle = buildPublishedBundle(input, manifestInput, exists, commonInput);
    covered = questions.length > 0 && bundle.questions.length === questions.length && questions.every(q => bundle.questions.some(item => item.id === q.id));
    publishedGate = `现有 published bundle 门禁通过，实际发布 ${bundle.questions.length}/${questions.length} 题`;
  } catch (error) { publishedGate = `现有 published bundle 门禁失败: ${String(error)}`; }
  return { ready: covered && results.every(q => q.blockers.length === 0), publishedGate, questions: results };
}

export function publicChecks(root: string) {
  const base = resolve(root);
  const readAsset = (src: string): Buffer | null => {
    if (!src.startsWith('/') || src.startsWith('//') || /[\\?#]/.test(src)) return null;
    const target = resolve(base, `.${src}`);
    if (!existsSync(base) || !existsSync(target)) return null;
    const rel = relative(realpathSync(base), realpathSync(target));
    if (!rel || rel.startsWith('..') || isAbsolute(rel) || !statSync(target).isFile()) return null;
    return readFileSync(target);
  };
  return {
    fileHash: (src: string): string | null => { const bytes = readAsset(src); return bytes ? createHash('sha256').update(bytes).digest('hex') : null; },
    imageFormat: (src: string): boolean => {
      const bytes = readAsset(src);
      if (!bytes) return false;
      return (/\.png$/i.test(src) && bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) || (/\.jpe?g$/i.test(src) && bytes.subarray(0, 3).equals(Buffer.from([255,216,255])));
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
    const bank = ['listen', 'speak', 'story'].flatMap(name => {
      const data = read(`content/question-bank/${name}.json`);
      if (!Array.isArray(data)) throw new Error(`${name} must be an array`);
      return data as unknown[];
    });
    const ids = process.argv.slice(2);
    const selected = ids.length ? bank.filter(q => typeof q === 'object' && q !== null && 'id' in q && typeof q.id === 'string' && ids.includes(q.id)) : bank;
    if (ids.length && (new Set(ids).size !== ids.length || selected.length !== ids.length)) throw new Error('候选 ID 重复或不存在');
    const ledgerPath = 'content/reviews/ledger.json';
    const checks = publicChecks('public');
    const result = inspectCandidate(selected, read('content/manifest.json'), read('content/common-audio.json'), isValidPublicAsset, existsSync(ledgerPath) ? read(ledgerPath) : null, checks.fileHash, checks.imageFormat);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 1;
  } catch (error) { console.error(error); process.exitCode = 1; }
}
