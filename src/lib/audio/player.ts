export interface AudioPort {
  src: string;
  currentTime: number;
  volume: number;
  play(): Promise<void>;
  pause(): void;
  removeAttribute?(name: string): void;
  load?(): void;
  addEventListener(type: string, listener: EventListener): void;
  removeEventListener(type: string, listener: EventListener): void;
}
export type AudioStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'ended' | 'error';
export type AudioError = 'missing' | 'playback' | 'timeout';
export interface AudioState { status: AudioStatus; key: string | null; error: AudioError | null; volume: number }
export interface AudioPlayerOptions { createAudio?: () => AudioPort; timeoutMs?: number; visibility?: Document }

export class AudioPlayer {
  private state: AudioState = { status: 'idle', key: null, error: null, volume: 1 };
  private audio: AudioPort | null = null;
  private generation = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private cancelPending: (() => void) | null = null;
  private listeners = new Set<(state: AudioState) => void>();
  private cleanup: (() => void) | null = null;
  private disposed = false;
  private visibility?: Document;
  private sources: Readonly<Record<string, string>>;
  private options: AudioPlayerOptions;

  constructor(sources: Readonly<Record<string, string>>, options: AudioPlayerOptions = {}) {
    this.sources = sources;
    this.options = options;
    this.visibility = options.visibility ?? (typeof document === 'undefined' ? undefined : document);
    this.visibility?.addEventListener('visibilitychange', this.onVisibility);
  }
  private onVisibility = (): void => { if (this.visibility?.hidden) this.pause(); };
  getState(): AudioState { return { ...this.state }; }
  subscribe(listener: (state: AudioState) => void): () => void {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }
  private update(state: Partial<AudioState>): void {
    this.state = { ...this.state, ...state };
    for (const listener of this.listeners) listener(this.getState());
  }
  private clearTimer(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    this.cancelPending?.();
    this.cancelPending = null;
  }
  private release(): void {
    this.clearTimer();
    this.cleanup?.();
    this.cleanup = null;
    const audio = this.audio;
    this.audio = null;
    if (audio) {
      audio.pause();
      if (audio.removeAttribute) audio.removeAttribute('src');
      else audio.src = '';
      audio.load?.();
    }
  }
  async play(key: string): Promise<void> {
    if (this.disposed || (this.state.key === key && (this.state.status === 'loading' || this.state.status === 'playing'))) return;
    const src = this.sources[key];
    if (!src) { this.stop(); this.update({ key, status: 'error', error: 'missing' }); return; }
    if (this.state.key !== key || !this.audio || this.state.status === 'error') {
      this.release();
      ++this.generation;
      try { this.audio = this.options.createAudio ? this.options.createAudio() : new Audio(); }
      catch { this.update({ key, status: 'error', error: 'playback' }); return; }
      const audio = this.audio;
      const error: EventListener = () => {
        if (this.audio === audio) { ++this.generation; this.release(); this.update({ status: 'error', error: 'playback' }); }
      };
      const ended: EventListener = () => {
        if (this.audio === audio && (this.state.status === 'playing' || this.state.status === 'loading')) {
          ++this.generation; this.clearTimer(); this.update({ status: 'ended' });
        }
      };
      audio.addEventListener('error', error);
      audio.addEventListener('ended', ended);
      this.cleanup = () => { audio.removeEventListener('error', error); audio.removeEventListener('ended', ended); };
      audio.src = src;
      audio.volume = this.state.volume;
    }
    const audio = this.audio;
    const generation = ++this.generation;
    this.update({ key, status: 'loading', error: null });
    const cancelled = new Promise<void>(resolve => { this.cancelPending = resolve; });
    this.timer = setTimeout(() => {
      if (this.generation === generation) { ++this.generation; this.release(); this.update({ status: 'error', error: 'timeout' }); }
    }, this.options.timeoutMs ?? 10000);
    try {
      await Promise.race([audio.play(), cancelled]);
      if (this.generation === generation) { this.clearTimer(); this.update({ status: 'playing' }); }
    } catch {
      if (this.generation === generation) { ++this.generation; this.release(); this.update({ status: 'error', error: 'playback' }); }
    }
  }
  pause(): void {
    if (!this.audio || !['loading', 'playing'].includes(this.state.status)) return;
    ++this.generation; this.clearTimer(); this.audio.pause(); this.update({ status: 'paused' });
  }
  async replay(): Promise<void> {
    if (!this.audio || !this.state.key || this.disposed) return;
    const key = this.state.key;
    this.audio.currentTime = 0;
    ++this.generation;
    this.release();
    this.update({ status: 'idle' });
    await this.play(key);
  }
  stop(): void { ++this.generation; this.release(); this.update({ status: 'idle', key: null, error: null }); }
  setVolume(volume: number): void {
    if (!Number.isFinite(volume)) return;
    const value = Math.max(0, Math.min(1, volume));
    if (this.audio) this.audio.volume = value;
    this.update({ volume: value });
  }
  dispose(): void {
    if (this.disposed) return;
    this.stop(); this.disposed = true;
    this.visibility?.removeEventListener('visibilitychange', this.onVisibility);
    this.listeners.clear();
  }
}
