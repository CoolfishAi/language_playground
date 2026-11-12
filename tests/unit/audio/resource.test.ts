import { describe, expect, it, vi } from 'vitest';
import { AudioPlayer, type AudioPort } from '../../../src/lib/audio/player';
class Media extends EventTarget implements AudioPort { src = ''; currentTime = 0; volume = 1; play = vi.fn(async () => {}); pause = vi.fn(); }
describe('media resource isolation', () => {
  it('releases source and listeners on rejected playback and dispose', async () => {
    vi.useFakeTimers(); const media = new Media(); media.play.mockRejectedValueOnce(new Error('blocked')); const remove = vi.spyOn(media, 'removeEventListener');
    const player = new AudioPlayer({ a: '/a' }, { createAudio: () => media }); await player.play('a');
    expect(media.src).toBe(''); expect(remove).toHaveBeenCalledTimes(2); expect(vi.getTimerCount()).toBe(0); player.dispose(); vi.useRealTimers();
  });
  it('clears the media source on dispose', async () => {
    const media = new Media(); const player = new AudioPlayer({ a: '/a' }, { createAudio: () => media });
    await player.play('a'); player.dispose(); expect(media.src).toBe(''); expect(media.pause).toHaveBeenCalled();
  });
  it('ignores an old ended event after replay', async () => {
    const instances: Media[] = []; const player = new AudioPlayer({ a: '/a' }, { createAudio: () => { const media = new Media(); instances.push(media); return media; } });
    await player.play('a'); await player.replay(); instances[0].dispatchEvent(new Event('ended'));
    expect(player.getState().status).toBe('playing'); expect(instances).toHaveLength(2); expect(instances[0].src).toBe(''); player.dispose();
  });
});
