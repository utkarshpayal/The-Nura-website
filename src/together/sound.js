/**
 * Tiny synthesised sound effects (no audio files to download). Off until a
 * player has interacted with the page, and mutable; the choice is kept.
 */
const MUTE_KEY = 'nura.together.muted';
let ctx = null;
let muted = false;
try {
  muted = localStorage.getItem(MUTE_KEY) === '1';
} catch {
  // ignore
}

export const isMuted = () => muted;
export const setMuted = (value) => {
  muted = value;
  try {
    localStorage.setItem(MUTE_KEY, value ? '1' : '0');
  } catch {
    // ignore
  }
};

const audio = () => {
  if (muted || typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    ctx = new Ctx();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
};

const tone = (freq, { dur = 0.12, type = 'sine', gain = 0.08, slide = 0, delay = 0 } = {}) => {
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + delay;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
};

export const sfx = {
  jump: () => tone(420, { dur: 0.12, type: 'square', gain: 0.03, slide: 300 }),
  coin: () => {
    tone(880, { dur: 0.08, type: 'square', gain: 0.04 });
    tone(1320, { dur: 0.12, type: 'square', gain: 0.04, delay: 0.07 });
  },
  heart: () => [523, 659, 784].forEach((f, i) => tone(f, { dur: 0.14, gain: 0.06, delay: i * 0.07 })),
  hurt: () => tone(220, { dur: 0.3, type: 'sawtooth', gain: 0.05, slide: -150 }),
  click: () => tone(660, { dur: 0.05, type: 'triangle', gain: 0.05 }),
  good: () => [660, 880].forEach((f, i) => tone(f, { dur: 0.12, gain: 0.07, delay: i * 0.08 })),
  bad: () => tone(180, { dur: 0.25, type: 'square', gain: 0.04, slide: -60 }),
  tick: () => tone(1000, { dur: 0.04, type: 'square', gain: 0.03 }),
  go: () => tone(880, { dur: 0.3, type: 'square', gain: 0.05 }),
  win: () =>
    [523, 659, 784, 1047].forEach((f, i) => tone(f, { dur: 0.22, type: 'triangle', gain: 0.08, delay: i * 0.12 })),
  freeze: () => tone(1400, { dur: 0.4, type: 'sine', gain: 0.05, slide: -900 }),
};
