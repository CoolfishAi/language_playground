import { spawnSync } from 'node:child_process';
import { expect, it } from 'vitest';

it.each([[], ['--sample'], ['--all']])('stops legacy Azure generation before reading credentials: %j', (...args) => {
  const result = spawnSync(process.execPath, ['--experimental-strip-types', 'scripts/tts/generate.ts', ...args], {
    cwd: process.cwd(), encoding: 'utf8', timeout: 10000,
    env: { ...process.env, TTS_API_KEY: 'undefined', AZURE_SPEECH_REGION: 'undefined' },
  });
  expect(result.status).toBe(1);
  expect(result.stderr).toContain('GPT audio file delivery');
  expect(result.stderr).not.toContain('TTS_API_KEY');
  expect(result.stderr).not.toContain('AZURE_SPEECH_REGION');
});
