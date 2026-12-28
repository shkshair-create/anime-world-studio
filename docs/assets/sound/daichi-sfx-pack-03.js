// Daichi: layered effects and loops, batch 3. The WAV files are made by tools/make-audio.mjs
// from sine tones and seeded noise. No samples. Original code, MIT. Imports nothing.
// All batch 3 files are 16-bit mono WAV at 22050 Hz, peaked at -1 dBFS (same level for every file).
// The loops are exactly 20 seconds and built from whole-Hz or whole-cycle parts, so they join with no click.
// Batch 3 adds a tyre screech, a door close and a wind loop. The batch 2 files are kept as they were (see daichi-sfx-pack-02).

export const meta = {
  id: 'daichi-sfx-pack-03',
  name: 'Sound pack: tyre screech, door close and wind loop',
  role: 'Sound and music',
  agent: 'Daichi',
  batch: 3,
  view: 'audio',
  tags: ['sound', 'tyre', 'screech', 'door', 'wind', 'loop', 'synthesised'],
  original: true,
  license: 'MIT',
  description: 'Three new sounds: a tyre screech with a rattle, a door close with a latch tick, and a 20-second wind loop. The batch 2 engine, whoosh and ambience sounds stay in their own piece. The loop is 20 seconds. All files are normalised to the same peak level.',
  materials: [],
  sources: [],
  fonts: [],
  audio: [
    {
      file: 'assets/sound/wav/sfx-tyre-screech.wav',
      title: 'Tyre screech, 1.2 seconds',
      note: 'Band-passed noise near 2.6 kHz with a 38 Hz rattle and a thin wobbling tone. New in batch 3.',
    },
    {
      file: 'assets/sound/wav/sfx-door-close.wav',
      title: 'Door close, 0.8 seconds',
      note: 'A falling low thump, a short click at the start and a small latch tick. New in batch 3.',
    },
    {
      file: 'assets/sound/wav/wind-loop-20s.wav',
      title: 'Wind loop, 20 seconds',
      note: 'A low sine bank with slow gusts at 0.05 and 0.1 Hz. Loops. New in batch 3.',
    },
  ],
  params: { volume: 1, layers: 3 },
};

// The sound pack has no 3D geometry; the viewer plays the WAV files directly.
export function build(THREE) {
  const g = new THREE.Group();
  g.name = 'daichi-sfx-pack-03';
  return g;
}
