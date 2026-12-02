/** Web Audio primitives shared by E3/E4 (and the noise bed for E1/E2). */

export interface AudioLab {
  context: AudioContext;
  resume(): Promise<void>;
  close(): void;
}

export interface ToneOptions {
  frequency?: number;
  durationMs?: number;
  volume?: number;
  when?: number;
  type?: OscillatorType;
}

export interface SpatialToneOptions extends ToneOptions {
  /** 0 = front, 90 = right, 180 = back, 270 = left. */
  angle: number;
}

type AudioContextConstructor = typeof AudioContext;

function audioContextConstructor(): AudioContextConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as Window & { webkitAudioContext?: AudioContextConstructor };
  return w.webkitAudioContext ?? (window as unknown as { AudioContext?: AudioContextConstructor }).AudioContext ?? null;
}

export function createAudioLab(): AudioLab | null {
  const Ctor = audioContextConstructor();
  if (!Ctor) return null;
  try {
    const context = new Ctor({ latencyHint: 'interactive' });
    return {
      context,
      resume: async (): Promise<void> => {
        if (context.state === 'suspended') await context.resume();
      },
      close: (): void => {
        void context.close().catch(() => {});
      },
    };
  } catch {
    return null;
  }
}

/** Schedule one short tone; `when` is an absolute AudioContext time. */
export function scheduleTone(lab: AudioLab, options: ToneOptions = {}): void {
  const ctx = lab.context;
  const when = options.when ?? ctx.currentTime + 0.02;
  const duration = Math.max(0.02, (options.durationMs ?? 180) / 1000);
  const volume = Math.max(0, Math.min(1, options.volume ?? 0.28));
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = options.type ?? 'sine';
  osc.frequency.setValueAtTime(options.frequency ?? 660, when);
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume), when + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(when);
  osc.stop(when + duration + 0.03);
}

/** Three short pings make the hidden source easier to locate without words. */
export function scheduleSpatialCue(lab: AudioLab, options: SpatialToneOptions): 'hrtf' | 'stereo' {
  const ctx = lab.context;
  const when = options.when ?? ctx.currentTime + 0.05;
  const duration = Math.max(0.02, (options.durationMs ?? 220) / 1000);
  const volume = Math.max(0, Math.min(1, options.volume ?? 0.24));
  const angle = options.angle * Math.PI / 180;
  const x = Math.sin(angle) * 1.6;
  const z = -Math.cos(angle) * 1.6;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = options.type ?? 'triangle';
  osc.frequency.setValueAtTime(options.frequency ?? 640, when);
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(volume, when + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  osc.connect(gain);

  let mode: 'hrtf' | 'stereo' = 'hrtf';
  try {
    const panner = ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 1;
    panner.maxDistance = 4;
    panner.rolloffFactor = 0.3;
    if (typeof panner.positionX !== 'undefined') {
      panner.positionX.setValueAtTime(x, when);
      panner.positionY.setValueAtTime(0, when);
      panner.positionZ.setValueAtTime(z, when);
    } else {
      panner.setPosition(x, 0, z);
    }
    gain.connect(panner);
    panner.connect(ctx.destination);
  } catch {
    mode = 'stereo';
    const stereo = ctx.createStereoPanner();
    stereo.pan.setValueAtTime(Math.sin(angle), when);
    gain.connect(stereo);
    stereo.connect(ctx.destination);
  }

  osc.start(when);
  osc.stop(when + duration + 0.04);
  return mode;
}

export interface NoiseLoop {
  setLevel(level: number): void;
  stop(): void;
}

/** Low-level white-noise bed; used for the difficulty knob, not as a target. */
export function createNoiseLoop(lab: AudioLab, level = 0.06): NoiseLoop {
  const ctx = lab.context;
  const buffer = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * 2)), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = buffer;
  source.loop = true;
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(720, ctx.currentTime);
  gain.gain.setValueAtTime(Math.max(0, level), ctx.currentTime);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start();
  return {
    setLevel: (value: number): void => {
      gain.gain.setTargetAtTime(Math.max(0, Math.min(0.5, value)), ctx.currentTime, 0.1);
    },
    stop: (): void => {
      try { source.stop(); } catch { /* already stopped */ }
      try { source.disconnect(); filter.disconnect(); gain.disconnect(); } catch { /* already closed */ }
    },
  };
}

/** Best-effort output latency; E4 still asks the child to tap four warm-up beats. */
export function mediaLatencyMs(lab: AudioLab): number {
  const outputLatency = typeof lab.context.outputLatency === 'number' ? lab.context.outputLatency : 0;
  const baseLatency = typeof lab.context.baseLatency === 'number' ? lab.context.baseLatency : 0;
  return Math.round((outputLatency + baseLatency) * 1000);
}
