import { describe, it, expect } from 'vitest';
import { collectTasks, taskHash } from '../../../scripts/tts/core';
import { validateBank } from '../../../src/lib/content/schema';
import { readFileSync } from 'node:fs';
describe('TTS task planning', () => {
  it('collects validated prompts and follow-ups and detects key conflicts', () => {
    const bank = validateBank(JSON.parse(readFileSync('content/question-bank/speak.json', 'utf8')));
    const tasks = collectTasks(bank); expect(tasks.some(t => t.key === 'speak.S001.followup1.v1')).toBe(true);
    expect(() => collectTasks([bank[0], { ...bank[0], prompt: { ...bank[0].prompt, text: 'different' } }])).toThrow(/conflict/i);
  });
  it('changes the cache key when voice changes', () => {
    const base = { text: '你好', locale: 'zh-CN' as const, voiceId: 'a', speed: 0.9, format: 'mp3' as const, provider: 'test' };
    expect(taskHash(base)).not.toBe(taskHash({ ...base, voiceId: 'b' }));
  });
});
