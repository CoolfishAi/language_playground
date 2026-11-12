import { describe, expect, it, vi } from 'vitest';
import { AudioPlayer, type AudioPort } from '../../../src/lib/audio/player';
class AudioFake extends EventTarget implements AudioPort { src = ''; currentTime = 0; volume = 1; play = vi.fn(async () => {}); pause = vi.fn(); }
describe('audio lifecycle', () => {
  it('pauses in background and resumes only on user action, then replays from the start', async () => {
    const visibility = new EventTarget(); Object.defineProperty(visibility, 'hidden', { value: true });
    const audio = new AudioFake(); const player = new AudioPlayer({ a: '/a' }, { createAudio: () => audio, visibility: visibility as Document });
    await player.play('a'); audio.currentTime = 12; visibility.dispatchEvent(new Event('visibilitychange')); expect(player.getState().status).toBe('paused'); audio.dispatchEvent(new Event('ended')); expect(player.getState().status).toBe('paused');
    await player.play('a'); expect(audio.currentTime).toBe(12); expect(player.getState().status).toBe('playing'); await player.replay(); expect(audio.play).toHaveBeenCalledTimes(3); player.dispose();
  });
  it('removes listeners and timers on dispose and settles pending play', async () => {
    vi.useFakeTimers(); const audio = new AudioFake(); audio.play = vi.fn(() => new Promise<void>(() => {})); const remove = vi.spyOn(audio, 'removeEventListener');
    const player = new AudioPlayer({ a: '/a' }, { createAudio: () => audio }); const pending = player.play('a'); player.dispose(); await pending;
    expect(vi.getTimerCount()).toBe(0); expect(remove).toHaveBeenCalledTimes(2); audio.dispatchEvent(new Event('error')); expect(player.getState().status).toBe('idle'); vi.useRealTimers();
  }, 1000);
});
