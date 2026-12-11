/** Tiny synth SFX — no audio files needed, works offline. */
let ac: AudioContext | null = null;
let enabled = true;

export function setSoundEnabled(on: boolean) {
  enabled = on;
}

function ctx() {
  if (!ac) {
    const AC =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ac = new AC();
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}

function tone(f: number, d: number, type: OscillatorType = 'sine', v = 0.15, delay = 0, slide?: number) {
  if (!enabled) return;
  try {
    const a = ctx();
    const t0 = a.currentTime + delay,
      o = a.createOscillator(),
      g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + d);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g).connect(a.destination);
    o.start(t0);
    o.stop(t0 + d + 0.03);
  } catch {
    /* audio not available */
  }
}

export const sfx = {
  /** call from a user gesture to unlock audio on mobile */
  unlock() {
    try {
      ctx();
    } catch {
      /* ignore */
    }
  },
  tap() {
    tone(520, 0.06, 'triangle', 0.08);
  },
  good() {
    tone(660, 0.12, 'triangle', 0.18);
    tone(990, 0.18, 'triangle', 0.16, 0.08);
  },
  bad() {
    tone(240, 0.35, 'sawtooth', 0.08, 0, 110);
  },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.16, i * 0.11));
  },
  over() {
    [392, 330, 262].forEach((f, i) => tone(f, 0.3, 'triangle', 0.12, i * 0.16));
  },
};
