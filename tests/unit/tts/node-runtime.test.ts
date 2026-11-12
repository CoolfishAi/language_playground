import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
describe('native Node TTS modules', () => {
  it('imports every reusable runtime module without transpilation', () => {
    for (const file of ['core', 'batch', 'file-store', 'quality', 'azure', 'generation-plan']) {
      expect(() => execFileSync(process.execPath, ['--experimental-strip-types', '--input-type=module', '-e', `await import('./scripts/tts/${file}.ts')`], { cwd: process.cwd(), stdio: 'pipe' })).not.toThrow();
    }
  });
  it('runs the CLI dry-run under native type stripping', () => {
    const output = execFileSync(process.execPath, ['--experimental-strip-types', 'scripts/tts/generate.ts', '--dry-run'], { cwd: process.cwd(), encoding: 'utf8' }); expect(output).toContain('Total:'); expect(output).toContain('common.encourage.v1'); expect(output).toContain('太棒啦！');
  });
});
