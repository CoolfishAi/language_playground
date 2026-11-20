import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parsePublishedBundle } from '../src/lib/content/published-bundle.ts';
import { collectReferences } from '../src/lib/content/assets.ts';
import { audioTextEntries } from '../src/lib/content/audio-text.ts';
import { ENCOURAGEMENT_AUDIO_KEY } from '../src/lib/content/common-audio.ts';
import { isValidPublicAsset } from '../src/lib/content/file-validation.ts';
import { trainingModules } from '../src/config/training-modules.ts';
import type { Exercise } from '../src/lib/content/schema.ts';

const md = (text: string): string => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replace(/[\\`*_[\]{}|]/g, '\\$&').replace(/\r?\n/g, '<br>');
const normalized = (text: string): string => text.trim().normalize('NFC');
function fileLink(src: string, label: string): string {
  if (!/^\/assets\/[A-Za-z0-9/._-]+\.(png|jpe?g|mp3|wav)$/.test(src) || src.split('/').some(part => part === '.' || part === '..')) throw new Error(`Unsafe resource path: ${src}`);
  return `[${label}](./public${src})`;
}
interface Binding { role: string; text: string; key: string }
function images(q: Exercise): Binding[] {
  const rows: Binding[] = [];
  if (q.prompt.imageKey) rows.push({ role: '题干配图', text: q.title, key: q.prompt.imageKey });
  if ('sceneImageKey' in q) rows.push({ role: '场景图', text: q.title, key: q.sceneImageKey });
  for (const hint of q.hints) if (hint.imageKey) rows.push({ role: `提示${hint.level}配图`, text: hint.text, key: hint.imageKey });
  if ('options' in q) for (const option of q.options) {
    if ('imageKey' in option) rows.push({ role: `选项 ${option.id}`, text: option.label, key: option.imageKey });
    else for (const [i, frame] of option.frames.entries()) rows.push({ role: `选项 ${option.id} 第${i + 1}幅`, text: frame.description, key: frame.imageKey });
  }
  if ('cards' in q) for (const card of q.cards) rows.push({ role: `卡片 ${card.id}`, text: card.description, key: card.imageKey });
  return rows;
}
function audio(q: Exercise): Binding[] {
  const rows = [{ role: '题干', text: q.prompt.text, key: q.prompt.audioKey }];
  for (const hint of q.hints) if (hint.audioKey) rows.push({ role: `提示${hint.level}`, text: hint.text, key: hint.audioKey });
  if ('followUpQuestions' in q) for (const [i, item] of q.followUpQuestions.entries()) rows.push({ role: `追问${i + 1}`, text: item.text, key: item.audioKey });
  if (q.type === 'dialogue') for (const [i, turn] of q.dialogueTurns.entries()) if (turn.role !== 'child') rows.push({ role: `对话第${i + 1}回合（${turn.role === 'parent' ? '家长' : '系统'}）`, text: turn.text, key: turn.audioKey });
  if ('modelAudioKey' in q) rows.push({ role: '示范故事', text: q.modelStory, key: q.modelAudioKey });
  if (JSON.stringify(rows.map(({ key, text }) => ({ key, text }))) !== JSON.stringify(audioTextEntries(q))) throw new Error(`Incomplete audio mapping: ${q.id}`);
  return rows;
}

/** A read-only course document derived from the exact formal runtime bindings. */
export function generateCourseResources(input: unknown): string {
  const bundle = parsePublishedBundle(input);
  const manifest = bundle.manifest;
  const lines = ['# 课程文案与图片音频资源对照', '',
    `当前正式题库共 ${bundle.questions.length} 道课程题目、${Object.keys(manifest.images).length} 个图片键、${Object.keys(manifest.audio).length} 个音频键。共享资源按键去重统计，同一文件可供多题使用。`, '',
    '供家长与内容维护者按题号查找完整文案和实际使用的素材。图片文件可点击查看，MP3可点击打开或下载；课程中的排序规则与参考表达仅供维护核对，开放表达不要求唯一答案。', '',
    '数据来自 [正式题包](./public/content/published.json)，音频链接使用当前生效的纠错绑定。没有 audioKey 的文字不标记为已有配音；儿童回合由孩子表达，不配系统代答音频。', '',
    '维护源文件：`content/question-bank/*.json`、`content/manifest.json`、`content/demo/`资源目录与`content/audio-corrections.json`。修改后运行 `pnpm docs:resources` 重新生成本表；不要直接修改生成内容。', '',
    '## 课程索引', '', '| 题号 | 课程名称 | 模块 | 模式 | 难度 | 主题 |', '|---|---|---|---|---|---|'];
  for (const [i, q] of bundle.questions.entries()) {
    const trainingModule = trainingModules[q.moduleId];
    const theme = trainingModule.skills.find(skill => skill.id === q.skillId)?.title ?? q.skillId;
    lines.push(`| [${md(q.id)}](#course-${i + 1}) | ${md(q.title)} | ${trainingModule.title} | ${q.mode === 'teaching' ? '教学' : '泛化'} | L${q.difficulty} | ${md(theme)} |`);
  }
  lines.push('', '## 通用鼓励语', '');
  const common = manifest.audio[ENCOURAGEMENT_AUDIO_KEY];
  if (!common) throw new Error('Missing encouragement audio');
  lines.push(`${md(common.text)} · ${md(ENCOURAGEMENT_AUDIO_KEY)} · ${fileLink(common.src, '试听MP3')}`, '');
  for (const [i, q] of bundle.questions.entries()) {
    const imageRows = images(q);
    const audioRows = audio(q);
    const expected = collectReferences(q);
    if (JSON.stringify(imageRows.map(r => r.key).sort()) !== JSON.stringify(expected.filter(r => r.kind === 'images').map(r => r.key).sort())) throw new Error(`Incomplete image mapping: ${q.id}`);
    lines.push(`<a id="course-${i + 1}"></a>`, '', `### ${md(q.id)}`, '', `**${md(q.title)}** · ${trainingModules[q.moduleId].title} · ${q.mode === 'teaching' ? '教学' : '泛化'} · L${q.difficulty} · 题型 ${md(q.type)} · 题目版本 v${q.version}`, '',
      `训练目标：${md(q.objective)}`, '', `题干：${md(q.prompt.text)}`, '', '#### 图片对应', '', '| 用途 | 画面说明 | imageKey | 文件 |', '|---|---|---|---|');
    for (const row of imageRows) {
      const asset = manifest.images[row.key];
      if (!asset) throw new Error(`Missing image: ${row.key}`);
      lines.push(`| ${md(row.role)} | ${md(row.text)} | ${md(row.key)} | ${fileLink(asset.src, '查看图片')} |`);
    }
    lines.push('', '#### 音频与逐字文案', '', '| 用途 | 朗读原文 | audioKey | 文件 | 时长 |', '|---|---|---|---|---|');
    for (const row of audioRows) {
      const asset = manifest.audio[row.key];
      if (!asset) {
        // Audio clip still in production: keep the key and exact wording in the
        // document so the delivery list stays auditable; runtime shows a fallback.
        lines.push(`| ${md(row.role)} | ${md(row.text)} | ${md(row.key)} | 待生成 | — |`);
        continue;
      }
      if (normalized(asset.text) !== normalized(row.text)) throw new Error(`Audio text mismatch: ${row.key}`);
      lines.push(`| ${md(row.role)} | ${md(row.text)} | ${md(row.key)} | ${fileLink(asset.src, '试听MP3')} | ${(asset.durationMs / 1000).toFixed(2)}秒 |`);
    }
    lines.push('', '#### 提示与其他训练文案', '', '| 用途 | 原文 |', '|---|---|');
    for (const hint of q.hints) lines.push(`| 提示${hint.level}（${hint.type === 'example' ? '家长示范' : hint.audioKey ? '有配音' : hint.type === 'image' ? '配图' : '文字'}） | ${md(hint.text)} |`);
    if ('options' in q) for (const option of q.options) lines.push(`| 选项 ${md(option.id)} 文案 | ${md(option.label)} |`);
    if (q.variantOf) lines.push(`| 泛化基础题 | ${md(q.variantOf)} |`);
    if ('baseSentence' in q) lines.push(`| 基础句 | ${md(q.baseSentence)} |`);
    if ('steps' in q) for (const [n, step] of q.steps.entries()) lines.push(`| 动作${n + 1} | ${md(step)} |`);
    if ('recallPrompt' in q) lines.push(`| 复述提示 | ${md(q.recallPrompt)} |`);
    if (q.type === 'dialogue') for (const [n, turn] of q.dialogueTurns.entries()) if (turn.role === 'child') {
      lines.push(`| 儿童回合${n + 1}表达意图 | ${md(turn.expectedIntent)} |`);
      for (const answer of turn.exampleAnswers) lines.push(`| 儿童回合${n + 1}参考表达 | ${md(answer)} |`);
    }
    if ('acceptedOptionIds' in q) lines.push(`| 接受的选项ID | ${q.acceptedOptionIds.map(md).join('、')} |`);
    if (q.type === 'picture_order') lines.push(`| 排序规则 | ${q.orderRule.kind === 'parent_review' ? md(q.orderRule.guidance) : q.orderRule.sequences.map(sequence => sequence.map(md).join(' → ')).join('；')} |`);
    lines.push('', '#### 家长指导', '', md(q.parentGuide.instruction), '');
    if (q.parentGuide.exampleAnswers.length) lines.push('参考表达（不是唯一答案）：', '', ...q.parentGuide.exampleAnswers.map(answer => `- ${md(answer)}`), '');
    lines.push('观察要点：', '', ...q.parentGuide.observationPoints.map(point => `- ${md(point)}`), '');
  }
  return lines.join('\n');
}

function main(): void {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 1 || args[0] !== '--check')) throw new Error('Usage: build-course-resources.ts [--check]');
  const bundle = parsePublishedBundle(JSON.parse(readFileSync('public/content/published.json', 'utf8')));
  for (const [kind, entries] of [['images', bundle.manifest.images], ['audio', bundle.manifest.audio]] as const) for (const [key, resource] of Object.entries(entries)) if (!isValidPublicAsset(resource.src, kind)) throw new Error(`Missing or invalid resource: ${key}`);
  const document = generateCourseResources(bundle);
  if (args[0] === '--check') {
    if (readFileSync('COURSE_RESOURCES.md', 'utf8').replaceAll('\r\n', '\n') !== document) throw new Error('Stale course resource document; run pnpm docs:resources');
  } else writeFileSync('COURSE_RESOURCES.md', document, 'utf8');
  console.log(`Course resources: ${bundle.questions.length} exercises; ${args[0] === '--check' ? 'document is current' : 'saved COURSE_RESOURCES.md'}`);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error: unknown) { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; }
}
