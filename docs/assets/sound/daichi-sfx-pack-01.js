// Daichi: five original sound effects and one 20-second loop.
// The WAV files are made by tools/make-audio.mjs from sine tones and noise. No samples.
// Original code, MIT. Imports nothing.

export const meta = {
  id: 'daichi-sfx-pack-01',
  name: 'Sound pack: five effects and a 20-second loop',
  role: 'Sound and music',
  agent: 'Daichi',
  batch: 1,
  view: 'audio',
  tags: ['sound', 'sfx', 'loop', 'synthesised'],
  original: true,
  license: 'MIT',
  description: 'Five short effects (whoosh, chime, power-up, impact boom, sparkle) and one 20-second ambient loop. Made from synthesised tones and noise. 16-bit mono, 22050 Hz.',
  materials: [],
  sources: [],
  fonts: [],
  audio: [
    { file: 'assets/sound/wav/sfx-whoosh.wav', title: 'Whoosh', note: 'A filtered noise sweep that rises in pitch.' },
    { file: 'assets/sound/wav/sfx-chime.wav', title: 'Chime', note: 'Three sine partials with a slow fade.' },
    { file: 'assets/sound/wav/sfx-power-up.wav', title: 'Power-up', note: 'A rising tone with a gentle wobble.' },
    { file: 'assets/sound/wav/sfx-impact-boom.wav', title: 'Impact boom', note: 'A falling low tone with a short noise click.' },
    { file: 'assets/sound/wav/sfx-sparkle.wav', title: 'Sparkle', note: 'Forty tiny high blips at random times.' },
    { file: 'assets/sound/wav/ambient-loop-20s.wav', title: 'Ambient loop, 20 seconds', note: 'A soft pad with a pulse at 120 beats per minute. Loops.' },
  ],
  params: { volume: 1 },
};

// The sound pack has no 3D geometry; the viewer plays the WAV files directly.
export function build(THREE) {
  const g = new THREE.Group();
  g.name = 'daichi-sfx-pack';
  return g;
}
