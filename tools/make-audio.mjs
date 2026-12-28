// Makes the original sound effects and the 20-second loop as 16-bit mono WAV files.
// Pure synthesis (sine tones and seeded noise). Deterministic: same output every run.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RATE = 22050;
const here = dirname(fileURLToPath(import.meta.url));
const OUT = join(here, '..', 'docs', 'assets', 'sound', 'wav');

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeBuf(seconds) {
  return new Float64Array(Math.round(seconds * RATE));
}

// Peak-normalise to a headroom level so every file sits at the same loudness ceiling.
function normalise(buf, peak = 0.8) {
  let m = 0;
  for (const v of buf) m = Math.max(m, Math.abs(v));
  if (m > 0) for (let i = 0; i < buf.length; i++) buf[i] *= peak / m;
  return buf;
}

function writeWav(path, buf) {
  const n = buf.length;
  const out = Buffer.alloc(44 + n * 2);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + n * 2, 4);
  out.write('WAVE', 8);
  out.write('fmt ', 12);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20); // PCM
  out.writeUInt16LE(1, 22); // mono
  out.writeUInt32LE(RATE, 24);
  out.writeUInt32LE(RATE * 2, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const s = Math.max(-1, Math.min(1, buf[i]));
    out.writeInt16LE(Math.round(s * 32767), 44 + i * 2);
  }
  writeFileSync(path, out);
}

// 1. Whoosh: band-passed noise whose centre frequency rises, with a swell envelope.
function whoosh() {
  const dur = 0.9;
  const buf = makeBuf(dur);
  const r = rng(101);
  let lo = 0, bp = 0;
  for (let i = 0; i < buf.length; i++) {
    const t = i / RATE;
    const x = r() * 2 - 1;
    const fc = 300 + 2600 * Math.pow(t / dur, 2); // rising sweep
    const f = 2 * Math.sin((Math.PI * fc) / RATE);
    const q = 0.18;
    const hp = x - lo - q * bp;
    bp += f * hp;
    lo += f * bp;
    const env = Math.sin(Math.PI * Math.min(1, t / dur)) ** 1.5;
    buf[i] = bp * env;
  }
  return normalise(buf);
}

// 2. Chime: three sine partials with a slow exponential fade.
function chime() {
  const dur = 1.6;
  const buf = makeBuf(dur);
  const parts = [
    { f: 880, a: 1.0, decay: 1.6 },
    { f: 1320, a: 0.5, decay: 2.4 },
    { f: 1760, a: 0.25, decay: 3.2 },
  ];
  for (let i = 0; i < buf.length; i++) {
    const t = i / RATE;
    let v = 0;
    for (const p of parts) v += p.a * Math.exp(-p.decay * t) * Math.sin(2 * Math.PI * p.f * t);
    buf[i] = v * Math.min(1, t / 0.004);
  }
  return normalise(buf);
}

// 3. Power-up: rising tone with a gentle pitch wobble.
function powerUp() {
  const dur = 1.0;
  const buf = makeBuf(dur);
  let phase = 0;
  for (let i = 0; i < buf.length; i++) {
    const t = i / RATE;
    const u = t / dur;
    const f = 220 + 660 * u * u + 18 * Math.sin(2 * Math.PI * 6 * t) * u;
    phase += (2 * Math.PI * f) / RATE;
    const env = Math.min(1, t / 0.02) * (1 - Math.pow(u, 3) * 0.7) * (1 - Math.exp(-t * 30) * 0 );
    buf[i] = (Math.sin(phase) * 0.8 + Math.sin(phase * 2) * 0.15) * env;
  }
  return normalise(buf);
}

// 4. Impact boom: falling low tone with a short noise click at the start.
function impactBoom() {
  const dur = 1.1;
  const buf = makeBuf(dur);
  const r = rng(202);
  let phase = 0;
  for (let i = 0; i < buf.length; i++) {
    const t = i / RATE;
    const f = 40 + 90 * Math.exp(-t * 7);
    phase += (2 * Math.PI * f) / RATE;
    const body = Math.sin(phase) * Math.exp(-t * 3.2);
    const click = t < 0.012 ? (r() * 2 - 1) * (1 - t / 0.012) * 0.6 : 0;
    buf[i] = body + click;
  }
  return normalise(buf);
}

// 5. Sparkle: forty tiny high blips at random (seeded) times.
function sparkle() {
  const dur = 1.2;
  const buf = makeBuf(dur);
  const r = rng(303);
  for (let k = 0; k < 40; k++) {
    const start = Math.floor(r() * (buf.length - 0.03 * RATE));
    const f = 2000 + r() * 2200;
    const len = Math.round(0.02 * RATE);
    for (let j = 0; j < len; j++) {
      const t = j / RATE;
      buf[start + j] += Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 180) * (0.5 + 0.5 * r());
    }
  }
  return normalise(buf, 0.6);
}

// 6. Ambient loop, 20 s, 120 BPM (2 beats per second, 40 beats).
// Every component has a frequency that is a whole number of cycles in 20 s,
// so the last sample flows straight into the first with no click.
function ambientLoop() {
  const dur = 20;
  const buf = makeBuf(dur);
  const N = buf.length;
  const chord = [220, 277, 330, 440]; // integer Hz: whole cycles in 1 s, so whole in 20 s
  const pulseEvery = RATE / 2; // 120 BPM
  for (let i = 0; i < N; i++) {
    const t = i / RATE;
    // slow swell: 0.05 Hz = one cycle in 20 s
    const swell = 0.75 + 0.25 * Math.sin(2 * Math.PI * 0.05 * t);
    let pad = 0;
    for (const f of chord) pad += Math.sin(2 * Math.PI * f * t) * 0.18;
    for (const f of [440, 660]) pad += Math.sin(2 * Math.PI * f * t + 0.6) * 0.05;
    const beatPos = i % pulseEvery;
    const bt = beatPos / RATE;
    const pulse = Math.sin(2 * Math.PI * 110 * bt) * Math.exp(-bt * 22) * 0.35;
    buf[i] = pad * swell + pulse;
  }
  return normalise(buf, 0.6);
}

// ---- Batch 2 (Daichi). Batch 1 outputs above are unchanged. ----
// Peak target for batch 2 files: -1 dBFS, the same level for every file.
const PEAK_2 = 0.89;

// Bank of sines at whole-Hz frequencies with seeded random phases. Because every
// frequency is a whole number of cycles per second, a 20 s buffer ends exactly where it starts.
function sineBank(buf, lo, hi, step, seed, gainAt) {
  const r = rng(seed);
  for (let f = lo; f <= hi; f += step) {
    const ph = r() * 2 * Math.PI;
    const w = (2 * Math.PI * f) / RATE;
    for (let i = 0; i < buf.length; i++) buf[i] += Math.sin(w * i + ph) * gainAt(i / RATE);
  }
  return buf;
}

// 7. Engine loop, 20 s: a harmonic stack on a 36 Hz base (eight harmonics, falling weights),
// a 2 Hz throb in the level, and an intake layer of sines between 180 and 900 Hz.
function engineLoop() {
  const buf = makeBuf(20);
  const r = rng(707);
  const base = 36;
  for (let k = 1; k <= 8; k++) {
    const amp = 1 / Math.pow(k, 0.9);
    const ph = r() * 2 * Math.PI;
    for (let i = 0; i < buf.length; i++) {
      const t = i / RATE;
      const throb = 0.8 + 0.2 * Math.sin(2 * Math.PI * 2 * t);
      buf[i] += Math.sin(2 * Math.PI * base * k * t + ph) * amp * throb * 0.5;
    }
  }
  sineBank(buf, 180, 900, 6, 708, (t) => 0.02 * (0.7 + 0.3 * Math.sin(2 * Math.PI * 2 * t)));
  return normalise(buf, PEAK_2);
}

// 8. Whoosh, layered: a rising band-passed noise sweep, a falling sub thump at the pass point,
// and a high-passed air tail that decays after it.
function whooshLayered() {
  const dur = 1.4;
  const buf = makeBuf(dur);
  const r = rng(801);
  let lo = 0, bp = 0, hpState = 0;
  const pass = 0.55;
  for (let i = 0; i < buf.length; i++) {
    const t = i / RATE;
    const x = r() * 2 - 1;
    // Layer 1: sweep
    const fc = 300 + 2600 * Math.pow(Math.min(1, t / pass), 2);
    const f = 2 * Math.sin((Math.PI * fc) / RATE);
    const hp1 = x - lo - 0.18 * bp;
    bp += f * hp1;
    lo += f * bp;
    const sweepEnv = Math.sin((Math.PI * Math.min(1, t / pass)) / 2) ** 1.5 * (t < pass ? 1 : Math.exp(-(t - pass) * 9));
    const layer1 = bp * sweepEnv * 0.9;
    // Layer 2: sub thump, falling from 90 Hz to 45 Hz, starting at the pass point
    const tt = t - pass;
    const sub = tt >= 0 ? Math.sin(2 * Math.PI * (45 + 45 * Math.exp(-tt * 14)) * tt) * Math.exp(-tt * 9) * 0.7 : 0;
    // Layer 3: air tail, high-passed noise after the pass point
    hpState += 0.08 * (x - hpState);
    const air = tt >= 0 ? (x - hpState) * Math.exp(-tt * 4) * 0.25 : 0;
    buf[i] = layer1 + sub + air;
  }
  return normalise(buf, PEAK_2);
}

// 9. Ambience loop, 20 s: a wind bed (sines 200 to 1400 Hz, gusts at 0.05 and 0.15 Hz),
// and three soft high chirps placed inside the loop at fixed times.
function ambienceLoop() {
  const buf = makeBuf(20);
  sineBank(buf, 200, 1400, 5, 901, (t) =>
    0.012 * (0.6 + 0.25 * Math.sin(2 * Math.PI * 0.05 * t) + 0.15 * Math.sin(2 * Math.PI * 0.15 * t + 1.1)));
  for (const start of [4.0, 11.3, 16.8]) {
    const s0 = Math.round(start * RATE);
    const len = Math.round(0.16 * RATE);
    let ph = 0;
    for (let j = 0; j < len; j++) {
      const u = j / len;
      const f = 2600 + 800 * u;
      ph += (2 * Math.PI * f) / RATE;
      buf[s0 + j] += Math.sin(ph) * Math.sin(Math.PI * u) * 0.06;
    }
  }
  return normalise(buf, PEAK_2);
}

// ---- Batch 3 (Daichi). Batch 1 and 2 outputs above are unchanged. ----

// 10. Tyre screech, 1.2 s: band-passed noise near 2.6 kHz with a 38 Hz rattle, plus a thin tone that wobbles.
function tyreScreech() {
  const dur = 1.2;
  const buf = makeBuf(dur);
  const r = rng(1001);
  let lo = 0, bp = 0;
  for (let i = 0; i < buf.length; i++) {
    const t = i / RATE;
    const x = r() * 2 - 1;
    const fc = 2200 + 400 * Math.sin(2 * Math.PI * 3 * t);
    const f = 2 * Math.sin((Math.PI * fc) / RATE);
    const hp = x - lo - 0.1 * bp;
    bp += f * hp;
    lo += f * bp;
    const rattle = 0.6 + 0.4 * Math.sin(2 * Math.PI * 38 * t);
    const env = Math.min(1, t / 0.02) * Math.max(0, 1 - Math.max(0, t - 0.9) / 0.3);
    const tone = Math.sin(2 * Math.PI * (2050 + 60 * Math.sin(2 * Math.PI * 5 * t)) * t) * 0.12;
    buf[i] = (bp * rattle * 0.9 + tone) * env;
  }
  return normalise(buf, PEAK_2);
}

// 11. Door close, 0.8 s: a falling low thump, a short click at the start, and a small latch tick at 0.35 s.
function doorClose() {
  const dur = 0.8;
  const buf = makeBuf(dur);
  const r = rng(1101);
  let phase = 0;
  const latch = Math.round(0.35 * RATE);
  for (let i = 0; i < buf.length; i++) {
    const t = i / RATE;
    const f = 60 + 50 * Math.exp(-t * 18);
    phase += (2 * Math.PI * f) / RATE;
    const thump = Math.sin(phase) * Math.exp(-t * 14) * 0.9;
    const click = t < 0.006 ? (r() * 2 - 1) * (1 - t / 0.006) * 0.5 : 0;
    const j = i - latch;
    const tick = j >= 0 && j < 0.03 * RATE ? (r() * 2 - 1) * Math.exp(-(j / RATE) * 120) * 0.35 : 0;
    buf[i] = thump + click + tick;
  }
  return normalise(buf, PEAK_2);
}

// 12. Wind loop, 20 s: a low sine bank (80 to 420 Hz, whole-Hz steps) with gusts at 0.05 and 0.1 Hz.
// Whole-cycle gust rates and whole-Hz tones mean the 20 s buffer joins with no click.
function windLoop() {
  const buf = makeBuf(20);
  sineBank(buf, 80, 420, 4, 1201, (t) =>
    0.014 * (0.5 + 0.3 * Math.sin(2 * Math.PI * 0.05 * t) + 0.2 * Math.sin(2 * Math.PI * 0.1 * t + 2.0)));
  return normalise(buf, PEAK_2);
}

mkdirSync(OUT, { recursive: true });
const files = {
  'sfx-whoosh.wav': whoosh,
  'sfx-chime.wav': chime,
  'sfx-power-up.wav': powerUp,
  'sfx-impact-boom.wav': impactBoom,
  'sfx-sparkle.wav': sparkle,
  'ambient-loop-20s.wav': ambientLoop,
  'engine-loop-20s.wav': engineLoop,
  'sfx-whoosh-layered.wav': whooshLayered,
  'ambience-loop-20s.wav': ambienceLoop,
  'sfx-tyre-screech.wav': tyreScreech,
  'sfx-door-close.wav': doorClose,
  'wind-loop-20s.wav': windLoop,
};
for (const [name, make] of Object.entries(files)) {
  const buf = make();
  writeWav(join(OUT, name), buf);
  console.log(`${name} ${(buf.length / RATE).toFixed(2)} s`);
}
