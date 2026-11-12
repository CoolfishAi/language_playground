import type { Task } from './core.ts';

export const SAMPLE_KEYS = [
  'listen.L001.prompt.v1', 'listen.L019.prompt.v1', 'speak.S001.prompt.v1',
  'speak.S020.turn3.v1', 'story.ST002.model.v1', 'common.encourage.v1',
] as const;
export interface GenerationArgs { dryRun: boolean; sample: boolean }
export function parseGenerationArgs(args: string[]): GenerationArgs {
  if (new Set(args).size !== args.length || args.some(arg => !['--dry-run','--sample','--all'].includes(arg)) || (args.includes('--sample') && args.includes('--all'))) {
    throw new Error('Usage: pnpm tts:generate [--dry-run] [--sample | --all]');
  }
  return { dryRun: args.includes('--dry-run'), sample: args.includes('--sample') || (!args.includes('--dry-run') && !args.includes('--all')) };
}
export function selectTasks(tasks: Task[], sample: boolean): Task[] {
  if (!sample) return tasks;
  return SAMPLE_KEYS.map(key => {
    const task = tasks.find(item => item.key === key);
    if (!task) throw new Error(`Missing audition task: ${key}`);
    return task;
  });
}
