// Daichi: layered effects and loops, batch 2. The WAV files are made by tools/make-audio.mjs
// from sine tones and seeded noise. No samples. Original code, MIT. Imports nothing.
// All batch 2 files are 16-bit mono WAV at 22050 Hz, peaked at -1 dBFS (same level for every file).
// The loops are exactly 20 seconds and built from whole-Hz components, so they join with no click.

export const meta = {
  id: 'daichi-sfx-pack-02',
  name: 'Layered sound pack: engine, whoosh and ambience',
  role: 'Sound and music',
  agent: 'Daichi',
  batch: 2,
  view: 'audio',
  tags: ['sound', 'engine', 'whoosh', 'ambience', 'loop', 'layered', 'synthesised'],
  original: true,
  license: 'MIT',
  description: 'Three layered sounds. Engine loop: a harmonic stack with a throb and an intake layer. Layered whoosh: a rising sweep, a sub thump and an air tail. Ambience loop: a wind bed with three soft chirps. Loops are 20 seconds. All files are normalised to the same peak level.',
  materials: [],
  sources: [],
  fonts: [],
  audio: [
    {
      file: 'assets/sound/wav/engine-loop-20s.wav',
      title: 'Engine loop, 20 seconds',
      note: 'Three layers: a 36 Hz harmonic stack with eight harmonics, a 2 Hz throb, and an intake layer of sines. Loops.',
    },
    {
      file: 'assets/sound/wav/sfx-whoosh-layered.wav',
      title: 'Whoosh, layered',
      note: 'Three layers: a rising noise sweep, a falling sub thump at the pass point, and an air tail.',
    },
    {
      file: 'assets/sound/wav/ambience-loop-20s.wav',
      title: 'Ambience loop, 20 seconds',
      note: 'A wind bed with slow gusts and three soft high chirps at fixed times. Loops.',
    },
  ],
  params: { volume: 1, layers: 3 },
};

// The sound pack has no 3D geometry; the viewer plays the WAV files directly.
export function build(THREE) {
  const g = new THREE.Group();
  g.name = 'daichi-sfx-pack-02';
  return g;
}
