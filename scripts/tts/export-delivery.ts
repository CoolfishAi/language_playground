import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateBank, type Exercise } from '../../src/lib/content/schema.ts';
import { commonAudioSchema } from '../../src/lib/content/common-audio.ts';
import { collectReferences } from '../../src/lib/content/assets.ts';
import { collectTasks, type Task } from './core.ts';
import { SAMPLE_KEYS, selectTasks } from './generation-plan.ts';

export interface DeliveryRow { audioKey: string; text: string; version: number; targetFile: string; status: 'pending' }
export interface FirstBatch { exercises: Array<{ id: string; version: number }>; items: DeliveryRow[] }
export function makeFirstBatch(exercises: Exercise[], tasks: Task[]): FirstBatch {
  const pilot = ['L001', 'S001', 'ST001'].map(id => {
    const question = exercises.find(q => q.id === id);
    if (!question) throw new Error(`Missing pilot exercise: ${id}`);
    return question;
  });
  const keys = new Set<string>(SAMPLE_KEYS);
  for (const question of pilot) for (const reference of collectReferences(question)) if (reference.kind === 'audio') keys.add(reference.key);
  const byKey = new Map(makeDelivery(tasks).map(item => [item.audioKey, item]));
  const items = [...keys].map(key => {
    const item = byKey.get(key);
    if (!item) throw new Error(`Missing first batch audio: ${key}`);
    return item;
  });
  return { exercises: pilot.map(({ id, version }) => ({ id, version })), items };
}
export interface UnkeyedHintReviewRow {
  exerciseId: string;
  moduleId: Exercise['moduleId'];
  exerciseVersion: number;
  exerciseStatus: Exercise['status'];
  level: 1 | 2 | 3;
  type: Exercise['hints'][number]['type'];
  text: string;
  matchingAudioKeys: string[];
  category: 'child-text-cue' | 'parent-example' | 'resource-review';
  audioRecommendation: 'optional-after-review' | 'keep-parent-guidance' | 'review-missing-resource';
  reason: string;
  decision: 'pending';
}
export function makeUnkeyedHintReview(exercises: Exercise[], tasks: Task[]): UnkeyedHintReviewRow[] {
  const byText = new Map<string, string[]>();
  for (const task of tasks) {
    const text = task.text.trim().normalize('NFC');
    byText.set(text, [...(byText.get(text) ?? []), task.key]);
  }
  return exercises.flatMap(q => q.hints.filter(hint => !hint.audioKey).map(hint => ({
    exerciseId: q.id,
    moduleId: q.moduleId,
    exerciseVersion: q.version,
    exerciseStatus: q.status,
    level: hint.level,
    type: hint.type,
    text: hint.text,
    matchingAudioKeys: byText.get(hint.text.trim().normalize('NFC')) ?? [],
    category: hint.type === 'text' ? 'child-text-cue' as const : hint.type === 'example' ? 'parent-example' as const : 'resource-review' as const,
    audioRecommendation: hint.type === 'text' ? 'optional-after-review' as const : hint.type === 'example' ? 'keep-parent-guidance' as const : 'review-missing-resource' as const,
    reason: hint.type === 'text' ? '当前保留文字，由家长按需朗读；如后续配音，先审核再分配独立音频键。' : hint.type === 'example' ? '当前保留家长示范；不把家长操作指引直接读给孩子，继续记录示范帮助。' : '资源型提示缺少音频键，需核对资源类型和实际引用，不能凭分类视为资源就绪。',
    decision: 'pending' as const,
  })));
}
const csvCell = (value: string | number): string => `"${String(value).replaceAll('"', '""')}"`;
export function hintReviewCsv(rows: UnkeyedHintReviewRow[]): string {
  const header = ['exerciseId','moduleId','exerciseVersion','exerciseStatus','level','type','category','text','matchingAudioKeys','audioRecommendation','reason','decision','reviewer','reviewedAt','note'];
  return '\ufeff' + [header.join(','), ...rows.map(row => [row.exerciseId,row.moduleId,row.exerciseVersion,row.exerciseStatus,row.level,row.type,row.category,row.text,row.matchingAudioKeys.join(';'),row.audioRecommendation,row.reason,row.decision,'','',''].map(csvCell).join(','))].join('\r\n') + '\r\n';
}
export function hintReviewMarkdown(rows: UnkeyedHintReviewRow[]): string {
  const child = rows.filter(row => row.category === 'child-text-cue').length;
  const parent = rows.filter(row => row.category === 'parent-example').length;
  const resource = rows.filter(row => row.category === 'resource-review').length;
  const lines = ['# 无音频键提示整理', '', `共 ${rows.length} 条：${child} 条文字线索、${parent} 条家长示范、${resource} 条资源类型待核对。`, '',
    '当前继续使用文字和家长陪伴，不新增音频键、不修改题目文案/版本、不自动播放示范。分类是整理建议，逐条内容审批仍为 pending。', '',
    '文字线索可在后续内容审核后选择配音；家长示范含操作指引，不直接批量合成为给孩子的语音。文本与已有音频相同仅列为 matchingAudioKeys，不代表可以直接复用；示范帮助仍由既有引擎记录。', '',
    '完整人工记录表为 unkeyed-hints-review.csv；导出会重建 CSV，请将人工结论另行保存到版本化内容审核台账。', ''];
  for (const id of new Set(rows.map(row => row.exerciseId))) {
    const group = rows.filter(row => row.exerciseId === id);
    lines.push(`## ${id} · v${group[0].exerciseVersion} · ${group[0].moduleId}`, '');
    for (const row of group) lines.push(`### 提示 ${row.level} · ${row.category === 'parent-example' ? '家长示范' : row.category === 'child-text-cue' ? '文字线索' : '资源待核对'}`, '', row.text, '', row.reason, ...(row.matchingAudioKeys.length ? ['', `同文音频参考（不自动关联）：${row.matchingAudioKeys.join('、')}`] : []), '');
  }
  return lines.join('\n');
}
export function makeDelivery(tasks: Task[]): DeliveryRow[] {
  const seen = new Set<string>();
  return tasks.map(({ key, text }) => {
    const match = /^(common|listen|speak|story)\.[A-Za-z0-9._-]+\.v([1-9][0-9]*)$/.exec(key);
    if (!match || seen.has(key) || !text.trim()) throw new Error(`Invalid or duplicate delivery key: ${key}`);
    seen.add(key);
    return { audioKey: key, text, version: Number(match[2]), targetFile: `${match[1]}/${key}.mp3`, status: 'pending' };
  });
}
export function toCsv(rows: DeliveryRow[]): string {
  return '\ufeff' + ['audioKey,text,version,targetFile,status', ...rows.map(row => [row.audioKey, row.text, row.version, row.targetFile, row.status].map(csvCell).join(','))].join('\r\n') + '\r\n';
}
function run(): void {
  const bank: unknown[] = [];
  for (const name of ['listen', 'speak', 'story']) {
    const data: unknown = JSON.parse(readFileSync(`content/question-bank/${name}.json`, 'utf8'));
    if (!Array.isArray(data)) throw new Error(`Invalid bank: ${name}`);
    bank.push(...data);
  }
  // Inventory all source questions, including published ones; do not change source status.
  const sourceExercises = validateBank(bank);
  const exercises = sourceExercises.map(q => ({ ...q, status: 'draft' as const }));
  const common = commonAudioSchema.parse(JSON.parse(readFileSync('content/common-audio.json', 'utf8')));
  const tasks = collectTasks(exercises, [common.encouragement]);
  const rows = makeDelivery(tasks);
  const sample = makeDelivery(selectTasks(tasks, true));
  if (sample.length !== SAMPLE_KEYS.length) throw new Error('Incomplete audition list');
  const dir = 'content/task-delivery/03-audio';
  mkdirSync(dir, { recursive: true });
  for (const [name, data] of [['inventory', rows], ['audition', sample]] as const) {
    writeFileSync(`${dir}/${name}.json`, JSON.stringify({ schemaVersion: 1, targetRoot: '待交付文件目录（非 manifest 路径）', items: data }, null, 2) + '\n');
    writeFileSync(`${dir}/${name}.csv`, toCsv(data));
  }
  const firstBatch = makeFirstBatch(sourceExercises, tasks);
  writeFileSync(`${dir}/first-batch.json`, JSON.stringify({ schemaVersion: 1, purpose: '首批试听及三模块代表课程任务快照；文件与审核状态见实际交付记录', ...firstBatch }, null, 2) + '\n');
  writeFileSync(`${dir}/first-batch.csv`, toCsv(firstBatch.items));
  const instructions = [
    '# 首批音频任务清单',
    '',
    `课程版本：${firstBatch.exercises.map(q => `${q.id} v${q.version}`).join('、')}。本包 ${firstBatch.items.length} 项，pending 为任务快照状态，不表示实际文件缺失或尚未选择音色。`,
    '',
    '实际文件接收、来源、统一音色确认和逐条听检状态以 TTS_GUIDE.md 及 content/audio-deliveries 中的版本化记录为准。',
    '',
    '制作要求：使用已确认的统一音色制作普通话 MP3，并如实记录来源。语气温和、清晰、自然，适合 5～7 岁儿童；不要背景音乐、音效或额外开场白。每条单独成文件，只朗读正文，不读编号、键名和文件名。两步指令保留先后停顿；故事中的时间经过自然表达。参考故事不是唯一答案。',
    '',
    '实际模型、音色、语速、生成日期与文件来源须如实记录；未知参数不要编造。听检漏字、增字、读音、停顿、音量及噪声，试听确认前不视作统一音色已定。',
    '',
    '目标文件名仅为待交付目录中的建议。交付后按 TTS_GUIDE.md 做完整解码、哈希及离线导入，保持 draft；不能凭本包改变发布或审核状态。题目或文案修改后重新导出，不沿用旧批准。',
    '',
  ];
  for (const [index, item] of firstBatch.items.entries()) instructions.push(`## ${index + 1}. ${item.audioKey}`, '', `待交付文件名：\`${item.targetFile}\``, '', item.text, '');
  writeFileSync(`${dir}/FIRST_BATCH.md`, instructions.join('\n'));
  const unkeyedHints = makeUnkeyedHintReview(sourceExercises, tasks);
  writeFileSync(`${dir}/unkeyed-hints-review.json`, JSON.stringify({ schemaVersion: 1, purpose: '待决定是否配音；不是音频交付或资源登记', items: unkeyedHints }, null, 2) + '\n');
  writeFileSync(`${dir}/unkeyed-hints-review.csv`, hintReviewCsv(unkeyedHints));
  writeFileSync(`${dir}/UNKEYED_HINTS.md`, hintReviewMarkdown(unkeyedHints));
  console.log(`Inventory: ${rows.length}; audition: ${sample.length}; first batch: ${firstBatch.items.length}; unkeyed hints for review: ${unkeyedHints.length}`);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run();
