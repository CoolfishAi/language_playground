import { readFileSync } from 'node:fs';
import { manifestSchema, validateBank } from '../../src/lib/content/schema.ts';
import { commonAudioSchema } from '../../src/lib/content/common-audio.ts';
import { collectTasks } from './core.ts';
import { parseGenerationArgs, selectTasks } from './generation-plan.ts';
try {
  const args = parseGenerationArgs(process.argv.slice(2));
  if (!args.dryRun) throw new Error('Use GPT audio file delivery: export the inventory with node --experimental-strip-types scripts/tts/export-delivery.ts. Legacy Azure generation is disabled; --dry-run remains available.');
  const bank: unknown[] = [];
  for (const name of ['listen', 'speak', 'story']) { const data: unknown = JSON.parse(readFileSync(`content/question-bank/${name}.json`, 'utf8')); if (!Array.isArray(data)) throw new Error('Invalid question bank'); bank.push(...data); }
  const common = commonAudioSchema.parse(JSON.parse(readFileSync('content/common-audio.json', 'utf8')));
  const tasks = selectTasks(collectTasks(validateBank(bank), [common.encouragement]), args.sample);
  const manifest = manifestSchema.parse(JSON.parse(readFileSync('content/manifest.json', 'utf8')));
  for (const task of tasks) { const previous = manifest.audio[task.key]; console.log(JSON.stringify({ ...task, status: previous ? (previous.text === task.text ? 'existing-unverified' : 'changed') : 'missing' })); }
  console.log(`Total: ${tasks.length}`);
} catch (error) { console.error(error instanceof Error ? error.message : 'TTS planning failed'); process.exitCode = 1; }
