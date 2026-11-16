import { describe, expect, it } from 'vitest';
import { parseGenerationArgs, selectTasks, SAMPLE_KEYS } from '../../../scripts/tts/generation-plan';
import { collectTasks } from '../../../scripts/tts/core';
import { validateBank } from '../../../src/lib/content/schema';
import { readFileSync } from 'node:fs';

describe('generation scope', () => {
  it('defaults real generation to six audition files but preserves the full dry-run', () => {
    expect(parseGenerationArgs([])).toEqual({ dryRun: false, sample: true });
    expect(parseGenerationArgs(['--dry-run'])).toEqual({ dryRun: true, sample: false });
    expect(parseGenerationArgs(['--dry-run', '--sample'])).toEqual({ dryRun: true, sample: true });
    expect(parseGenerationArgs(['--all'])).toEqual({ dryRun: false, sample: false });
  });
  it.each([['--all', '--sample'], ['--voice=other'], ['--sample', '--sample']])('rejects ambiguous/unknown flags %j', (...args) => {
    expect(() => parseGenerationArgs(args)).toThrow(/Usage/);
  });
  it('selects existing question, dialogue, story and encouragement texts without inventing resources', () => {
    const bank = ['listen','speak','story'].flatMap(module => JSON.parse(readFileSync(`content/question-bank/${module}.json`, 'utf8')));
    const tasks = collectTasks(validateBank(bank), [{ key: 'common.encourage.v1', text: '太棒啦！' }]);
    const selected = selectTasks(tasks, true);
    expect(selected.map(task => task.key)).toEqual([...SAMPLE_KEYS]);
    expect(selected).toHaveLength(6);
    expect(selectTasks(tasks, false)).toHaveLength(182);
    expect(() => selectTasks(tasks.slice(0, 1), true)).toThrow(/Missing audition/);
  });
});
