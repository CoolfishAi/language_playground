import { readFileSync } from 'node:fs';
import { manifestSchema, validateBank } from '../../src/lib/content/schema.ts';
import { commonAudioSchema } from '../../src/lib/content/common-audio.ts';
import { collectTasks } from './core.ts';
try {
  const args = process.argv.slice(2);
  if (args.some(arg => arg !== '--dry-run')) throw new Error('Usage: node --experimental-strip-types scripts/tts/generate.ts [--dry-run]');
  const bank: unknown[] = [];
  for (const name of ['listen', 'speak', 'story']) { const data: unknown = JSON.parse(readFileSync(`content/question-bank/${name}.json`, 'utf8')); if (!Array.isArray(data)) throw new Error('Invalid question bank'); bank.push(...data); }
  const common = commonAudioSchema.parse(JSON.parse(readFileSync('content/common-audio.json', 'utf8')));
  const tasks = collectTasks(validateBank(bank), [common.encouragement]);
  const manifest = manifestSchema.parse(JSON.parse(readFileSync('content/manifest.json', 'utf8')));
  if (!args.includes('--dry-run')) throw new Error('No confirmed TTS provider and voice adapter configured');
  for (const task of tasks) { const previous = manifest.audio[task.key]; console.log(JSON.stringify({ ...task, status: previous ? (previous.text === task.text ? 'existing-unverified' : 'changed') : 'missing' })); }
  console.log(`Total: ${tasks.length}`);
} catch (error) { console.error(error instanceof Error ? error.message : 'TTS planning failed'); process.exitCode = 1; }
