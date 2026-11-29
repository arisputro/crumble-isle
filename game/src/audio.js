// Sound, made with oscillators and noise — no files, nothing to load. The
// context is created on the first gesture, since browsers mute a page until then.
let ctx = null;
let master = null;
let noise = null;
let muted = false;

function ensure() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.34;
  master.connect(ctx.destination);
  const frames = Math.floor(ctx.sampleRate * 0.5);
  noise = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < frames; i += 1) data[i] = Math.random() * 2 - 1;
  return ctx;
}

export function unlockAudio() {
  ensure();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.34;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type = 'sine', gain = 0.3, slide = 0, delay = 0) {
  if (!ensure() || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function hiss(dur, gain = 0.2, freq = 900, q = 1.2, delay = 0) {
  if (!ensure() || muted) return;
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t0);
  filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

export const sfx = {
  dig(kind = 0) {
    hiss(0.055, 0.16, 500 + (kind % 5) * 170, 1.6);
  },
  breakBlock(kind = 0) {
    hiss(0.14, 0.26, 320 + (kind % 5) * 130, 1.1);
    tone(120 + kind * 12, 0.1, 'triangle', 0.12, -40);
  },
  place() {
    tone(330, 0.07, 'square', 0.09, 90);
    hiss(0.05, 0.1, 1600, 2);
  },
  pickup() {
    tone(780, 0.1, 'sine', 0.12, 260);
    tone(1170, 0.12, 'sine', 0.07, 180, 0.05);
  },
  jump() {
    tone(260, 0.12, 'sine', 0.07, 220);
  },
  doubleJump() {
    tone(420, 0.16, 'triangle', 0.09, 320);
    hiss(0.1, 0.07, 2400, 2);
  },
  hurt() {
    tone(180, 0.26, 'sawtooth', 0.2, -110);
    hiss(0.2, 0.16, 400, 0.8);
  },
  warn() {
    tone(520, 0.14, 'square', 0.08);
    tone(390, 0.2, 'square', 0.08, 0, 0.16);
  },
  turn() {
    tone(70, 1.1, 'sine', 0.3, 180);
    hiss(0.9, 0.16, 300, 0.6);
    tone(880, 0.6, 'sine', 0.05, -520, 0.2);
  },
  lock() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.5, 'triangle', 0.12, 0, i * 0.09));
  },
  denied() {
    tone(160, 0.18, 'square', 0.1, -40);
  },
  shard() {
    tone(1046, 0.16, 'sine', 0.1, 320);
    tone(1568, 0.2, 'sine', 0.05, 220, 0.07);
  },
  shrine() {
    tone(392, 0.4, 'sine', 0.1, 120);
    tone(588, 0.5, 'sine', 0.08, 80, 0.12);
  },
  win() {
    [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 1.1, 'triangle', 0.13, 0, i * 0.14));
    hiss(1.2, 0.1, 1800, 0.8);
  },
  lose() {
    [392, 349.23, 293.66, 196].forEach((f, i) => tone(f, 0.6, 'triangle', 0.14, -30, i * 0.16));
  },
};
