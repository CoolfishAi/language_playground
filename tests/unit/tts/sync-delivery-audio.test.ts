// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { expect, it } from 'vitest';

/** The delivery sync is the only supported path from a batch's WAV files to course MP3s. */
it('validates a shipped delivery against hashes, texts and the existing MP3 runtime without writing', () => {
  const stdout = execFileSync(
    process.execPath,
    ['--experimental-strip-types', 'scripts/tts/sync-delivery-audio.ts', 'content/audio-deliveries/2026-11-17/delivery-manifest.json', '--dry-run'],
    { encoding: 'utf8', timeout: 120_000 },
  );
  expect(stdout).toMatch(/Validated 64 deliveries; 0 need conversion, 64 already converted\. Dry-run, no project files written\./);
}, 120_000);
