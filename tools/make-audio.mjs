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

mkdirSync(OUT, { recursive: true });
const files = {
  'sfx-whoosh.wav': whoosh,
  'sfx-chime.wav': chime,
  'sfx-power-up.wav': powerUp,
  'sfx-impact-boom.wav': impactBoom,
  'sfx-sparkle.wav': sparkle,
  'ambient-loop-20s.wav': ambientLoop,
};
for (const [name, make] of Object.entries(files)) {
  const buf = make();
  writeWav(join(OUT, name), buf);
  console.log(`${name} ${(buf.length / RATE).toFixed(2)} s`);
}
