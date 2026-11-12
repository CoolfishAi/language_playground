import { describe, it, expect, vi } from 'vitest';
import { AudioPlayer, type AudioPort } from '../../../src/lib/audio/player';
class Fake extends EventTarget implements AudioPort { src = ''; currentTime = 0; volume = 1; pause = vi.fn(); play = vi.fn(() => new Promise<void>(() => {})); }
describe('audio failures', () => {
  it('deduplicates pending requests and times out', async () => {
    vi.useFakeTimers(); const audio = new Fake(); const player = new AudioPlayer({ a: '/a' }, { createAudio: () => audio, timeoutMs: 20 });
    void player.play('a'); void player.play('a'); expect(audio.play).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(20); expect(player.getState().error).toBe('timeout'); player.dispose(); vi.useRealTimers();
  });
  it('reports rejected play and permits retry', async () => {
    const audio = new Fake(); audio.play = vi.fn().mockRejectedValueOnce(new Error('blocked')).mockResolvedValue(undefined);
    const player = new AudioPlayer({ a: '/a' }, { createAudio: () => audio }); await player.play('a'); expect(player.getState().error).toBe('playback'); await player.play('a'); expect(player.getState().status).toBe('playing'); player.dispose();
  });
});
