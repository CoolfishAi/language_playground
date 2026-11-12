import { describe, it, expect, vi } from 'vitest';
import { AudioPlayer, type AudioPort } from '../../../src/lib/audio/player';
class FakeAudio extends EventTarget implements AudioPort {
  src = ''; currentTime = 0; volume = 1; play = vi.fn(async () => {}); pause = vi.fn();
}
describe('audio player', () => {
  it('plays only on request, pauses and replays without overlapping playback', async () => {
    const audio = new FakeAudio(); const factory = vi.fn(() => audio);
    const player = new AudioPlayer({ a: '/a.mp3' }, { createAudio: factory });
    expect(factory).not.toHaveBeenCalled(); await player.play('a');
    expect(player.getState().status).toBe('playing'); player.pause(); expect(player.getState().status).toBe('paused');
    audio.currentTime = 4; await player.replay(); expect(factory).toHaveBeenCalledTimes(2); player.dispose();
  });
  it('reports missing and playback errors and ignores stale events', async () => {
    const audios: FakeAudio[] = []; const player = new AudioPlayer({ a: '/a', b: '/b' }, { createAudio: () => { const a = new FakeAudio(); audios.push(a); return a; } });
    await player.play('missing'); expect(player.getState().error).toBe('missing');
    await player.play('a'); await player.play('b'); audios[0].dispatchEvent(new Event('error'));
    expect(player.getState().key).toBe('b'); expect(player.getState().status).toBe('playing');
    audios[1].dispatchEvent(new Event('error')); expect(player.getState().error).toBe('playback'); player.dispose();
  });
});
