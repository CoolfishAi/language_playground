import { existsSync, readFileSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { execFileSync } from 'node:child_process';
import { manifestSchema, validateBank } from '../../src/lib/content/schema.ts';
import { commonAudioSchema } from '../../src/lib/content/common-audio.ts';
import { collectTasks } from './core.ts';
import { createAzureProvider, readAzureConfig } from './azure.ts';
import { parseGenerationArgs, selectTasks } from './generation-plan.ts';
import { FileBatchStore } from './file-store.ts';
import { generateBatch } from './batch.ts';
import { validateMp3 } from './quality.ts';
try {
  const args = parseGenerationArgs(process.argv.slice(2));
  const bank: unknown[] = [];
  for (const name of ['listen', 'speak', 'story']) { const data: unknown = JSON.parse(readFileSync(`content/question-bank/${name}.json`, 'utf8')); if (!Array.isArray(data)) throw new Error('Invalid question bank'); bank.push(...data); }
  const common = commonAudioSchema.parse(JSON.parse(readFileSync('content/common-audio.json', 'utf8')));
  const tasks = selectTasks(collectTasks(validateBank(bank), [common.encouragement]), args.sample);
  const manifest = manifestSchema.parse(JSON.parse(readFileSync('content/manifest.json', 'utf8')));
  if (args.dryRun) {
    for (const task of tasks) { const previous = manifest.audio[task.key]; console.log(JSON.stringify({ ...task, status: previous ? (previous.text === task.text ? 'existing-unverified' : 'changed') : 'missing' })); }
    console.log(`Total: ${tasks.length}`);
  } else {
    if (existsSync('.env.local')) {
      try { loadEnvFile('.env.local'); } catch { throw new Error('Unable to load private .env.local configuration'); }
    }
    const config = readAzureConfig(process.env);
    // Detect missing media tools before consuming any synthesis quota.
    try { for (const tool of ['ffmpeg', 'ffprobe']) execFileSync(tool, ['-version'], { stdio: 'ignore', timeout: 10000 }); }
    catch { throw new Error('Install ffmpeg and ffprobe before generating audio'); }
    const provider = createAzureProvider(config);
    const store = new FileBatchStore(process.cwd(), provider.id);
    console.log(JSON.stringify({ provider: provider.id, voiceId: config.voiceId, region: config.region, speed: config.speed, scope: args.sample ? 'sample' : 'all', tasks: tasks.length }));
    const controller = new AbortController();
    const cancel = (): void => controller.abort();
    process.once('SIGINT', cancel);
    try {
      for (const task of tasks) {
        if (controller.signal.aborted) { process.exitCode = 130; break; }
        const [result] = await generateBatch([task], { provider, voiceId: config.voiceId, speed: config.speed, store, validate: validateMp3, signal: controller.signal });
        if (!result) { process.exitCode = 130; break; }
        console.log(JSON.stringify(result));
        if (result.status === 'failed') {
          // Stop on the first failure, including exhausted F0 quota, rather than trying the whole bank.
          throw new Error(`Audio generation stopped at ${task.key}; check Azure F0 credentials/region/voice/quota and MP3 validation. Successful draft files can be resumed.`);
        }
      }
    } finally { process.removeListener('SIGINT', cancel); }
  }
} catch (error) { console.error(error instanceof Error ? error.message : 'TTS planning failed'); process.exitCode = 1; }
