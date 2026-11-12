import { describe, it, expect, vi } from 'vitest';
import { generateBatch } from '../../../scripts/tts/batch';
const task = [{ key: 'listen.a', text: '你好' }];
function fixture() {
  const synthesize = vi.fn(async () => ({ bytes: new Uint8Array([1]), contentType: 'audio/mpeg' }));
  const commit = vi.fn();
  return { provider: { id: 'fake', synthesize }, voiceId: 'test', speed: 1, store: { isReusable: async () => false, commit }, validate: async () => ({ durationMs: 100 }) };
}
describe('generation safety', () => {
  it('never commits failed quality validation', async () => {
    const options = fixture();
    const result = await generateBatch(task, { ...options, validate: async () => { throw new Error('bad audio'); } });
    expect(result[0].status).toBe('failed'); expect(options.store.commit).not.toHaveBeenCalled();
  });
  it.each([Infinity, -1, 1.5, 11])('rejects invalid retry count %s before calling the provider', async retries => {
    const options = fixture(); await expect(generateBatch(task, { ...options, retries })).rejects.toThrow();
    expect(options.provider.synthesize).not.toHaveBeenCalled();
  });
  it.each([Infinity, -1, 0, 1.5, 2147483648])('rejects invalid timeout %s before calling the provider', async timeoutMs => {
    const options = fixture(); await expect(generateBatch(task, { ...options, timeoutMs })).rejects.toThrow();
    expect(options.provider.synthesize).not.toHaveBeenCalled();
  });
  it.each([Infinity, -1, 0, 1.5, Number.MAX_SAFE_INTEGER + 1])('does not commit invalid duration %s', async durationMs => {
    const options = fixture(); const result = await generateBatch(task, { ...options, validate: async () => ({ durationMs }) });
    expect(result[0].status).toBe('failed'); expect(options.store.commit).not.toHaveBeenCalled();
  });
});
