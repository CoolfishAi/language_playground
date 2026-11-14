import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import commonAudio from '../../../content/common-audio.json';
describe('native Node TTS modules', () => {
  it('imports every reusable runtime module without transpilation', () => {
    const modules = ['core', 'batch', 'file-store', 'quality', 'azure', 'generation-plan'];
    const code = `for (const file of ${JSON.stringify(modules)}) await import('./scripts/tts/' + file + '.ts');`;
    expect(() => execFileSync(process.execPath, ['--experimental-strip-types', '--input-type=module', '-e', code], { cwd: process.cwd(), stdio: 'pipe', timeout: 10000 })).not.toThrow();
  }, 15000);
  it('runs the CLI dry-run under native type stripping', () => {
    const output = execFileSync(process.execPath, ['--experimental-strip-types', 'scripts/tts/generate.ts', '--dry-run'], { cwd: process.cwd(), encoding: 'utf8' }); expect(output).toContain('Total:'); expect(output).toContain(commonAudio.encouragement.key); expect(output).toContain(commonAudio.encouragement.text);
  });
});
