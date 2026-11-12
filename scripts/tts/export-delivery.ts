import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateBank, type Exercise } from '../../src/lib/content/schema.ts';
import { commonAudioSchema } from '../../src/lib/content/common-audio.ts';
import { collectTasks, type Task } from './core.ts';
import { SAMPLE_KEYS, selectTasks } from './generation-plan.ts';

export interface DeliveryRow { audioKey: string; text: string; version: number; targetFile: string; status: 'pending' }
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
  const unkeyedHints = makeUnkeyedHintReview(sourceExercises, tasks);
  writeFileSync(`${dir}/unkeyed-hints-review.json`, JSON.stringify({ schemaVersion: 1, purpose: '待决定是否配音；不是音频交付或资源登记', items: unkeyedHints }, null, 2) + '\n');
  console.log(`Inventory: ${rows.length}; audition: ${sample.length}; unkeyed hints for review: ${unkeyedHints.length}`);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run();
