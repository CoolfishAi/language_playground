import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateBank } from '../../src/lib/content/schema.ts';
import { commonAudioSchema } from '../../src/lib/content/common-audio.ts';
import { collectTasks, type Task } from './core.ts';
import { SAMPLE_KEYS, selectTasks } from './generation-plan.ts';

export interface DeliveryRow { audioKey: string; text: string; version: number; targetFile: string; status: 'pending' }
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
  const exercises = validateBank(bank).map(q => ({ ...q, status: 'draft' as const }));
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
  console.log(`Inventory: ${rows.length}; audition: ${sample.length}`);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run();
