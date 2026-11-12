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
  exerciseVersion: number;
  exerciseStatus: Exercise['status'];
  level: 1 | 2 | 3;
  type: Exercise['hints'][number]['type'];
  text: string;
  matchingAudioKeys: string[];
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
    exerciseVersion: q.version,
    exerciseStatus: q.status,
    level: hint.level,
    type: hint.type,
    text: hint.text,
    matchingAudioKeys: byText.get(hint.text.trim().normalize('NFC')) ?? [],
    decision: 'pending' as const,
  })));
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
  const quote = (value: string | number): string => `"${String(value).replaceAll('"', '""')}"`;
  return '\ufeff' + ['audioKey,text,version,targetFile,status', ...rows.map(row => [row.audioKey, row.text, row.version, row.targetFile, row.status].map(quote).join(','))].join('\r\n') + '\r\n';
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
  writeFileSync(`${dir}/first-batch.json`, JSON.stringify({ schemaVersion: 1, purpose: '首批试听及三模块代表课程；文件尚未生成', ...firstBatch }, null, 2) + '\n');
  writeFileSync(`${dir}/first-batch.csv`, toCsv(firstBatch.items));
  const instructions = [
    '# 首批 GPT 音频制作包（待生成、待试听）',
    '',
    `课程版本：${firstBatch.exercises.map(q => `${q.id} v${q.version}`).join('、')}。本包 ${firstBatch.items.length} 项，全部 pending，不代表文件存在或音色已确认。`,
    '',
    '先制作 audition.json 中的 6 条试听，确认统一音色后再制作本包其余条目；不要一次生成全量音频。',
    '',
    '制作要求：使用 GPT 生成普通话 MP3。语气温和、清晰、自然，适合 5～7 岁儿童；不要背景音乐、音效或额外开场白。每条单独成文件，只朗读其正文，不读编号、键名和文件名。两步指令保留先后停顿；故事中的时间经过自然表达。参考故事不是唯一答案。',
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
  console.log(`Inventory: ${rows.length}; audition: ${sample.length}; first batch: ${firstBatch.items.length}; unkeyed hints for review: ${unkeyedHints.length}`);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run();
