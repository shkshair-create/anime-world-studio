# Batch 2 report (2026-12-28)

Seven new pieces, one per agent, built to the PBR spec. Checked in headless Chromium: all seven load with zero errors. Previews are in `docs/previews/`. I looked at the rendered frames myself; the status below is from those frames, not from the brief.

Live site: https://shkshair-create.github.io/anime-world-studio/

## Status per piece

| Piece | Agent | Status | What is visible in the frame |
|---|---|---|---|
| kaito-hero-02 | Kaito | Partial | Eyes now show (catchlight, lashes, brows on the face). Hair is attached to the head. Still cartoonish: hair reads as tubes, skin is a sheen approximation. |
| ryu-sports-car-02 | Ryu | Partial | Red car paint with clear coat, dark rubber seals, embossed sidewall word, brake disc with rust ring, reflection on the floor. Flakes are not clearly visible. Headlights are simple boxes. Motion (bounce, roll, steering) is in the code, not checked on screen. |
| hana-sakura-burst-02 | Hana | Partial pass | No white bloom blobs; petals spin and fade with depth; exhaust smoke rises. Heat haze is a shimmer overlay only, not visible in the frame. |
| sora-lighting-presets-02 | Sora | Partial pass | Three presets (golden hour, neon night, overcast), shadow softness control, blurred floor reflection, horizon band is smooth. The floor's far edge still shows a corner. |
| mei-material-library-02 | Mei | Pass | Eight surfaces (skin, fabric, car paint, glass, chrome, brushed steel, rubber, painted metal), each declaring nine maps, normal strength 0.8, fingerprints on glass and metal, two light presets. Rows now sit on the bar. |
| daichi-sfx-pack-02 | Daichi | Pass (checked by file, not by ear) | Engine loop 20 s, layered whoosh 1.4 s, ambience loop 20 s. WAV, 22050 Hz, mono, 16-bit, peak -1 dBFS, loops join without a click. |
| yuki-street-scene-02 | Yuki | Partial pass | Billboards no longer blow out to white. Shelter glass is clear with a faint fingerprint pattern (slightly blocky). New props: traffic light, bike rack, vending machine, bench, bin, cones, planters, postbox, hydrant (postbox, hydrant and planters are outside the main frame). The car lane is a marked slot in the scene data only; no car is placed in it. |

Hero mode (desktop) and lighter mode (phone) are labelled on each piece.

## Not done or known limits

- Subsurface scattering is not real in this build. Skin uses a sheen and tint approximation.
- Peach fuzz is not a separate layer.
- Hair is instanced strands, not a physics simulation.
- Heat haze is an overlay, not refraction.
- Ryu: flakes not clearly visible; headlight reflector detail not shown.
- Kaito, Ryu, Sora and Hana have no PBR map declarations yet, so the automated PBR checks score them low. Add them only once the maps are actually built.
- Sora: the floor's far edge is a finite plane and shows a corner.
- Yuki: the car lane is a marker only.
- Phone (lighter) mode has not been checked on a real phone.
- Boss review is pending for all seven pieces (boss fields left null).

## Batch 1 rescoring

The scoring rules now include PBR checks. Batch 1 pieces were scored again and lost automated points. Their boss scores are unchanged. New totals: Yuki 89 (was 95), Daichi 88, Hana 85 (was 91), Mei 84 (was 90), Ryu 84 (was 90), Sora 83 (was 87), Kaito 75 (was 81).

## Files

- Manifest: `batches/batch-002.json`; QA results: `batches/batch-002-qa.json`
- Scores: `ranking.json`, `BATCHES.md`
- Pieces: `docs/assets/characters/kaito-hero-02.js`, `docs/assets/vehicles/ryu-sports-car-02.js`, `docs/assets/vfx/hana-sakura-burst-02.js`, `docs/assets/lighting/sora-lighting-presets-02.js`, `docs/assets/materials/mei-material-library-02.js`, `docs/assets/sound/daichi-sfx-pack-02.js`, `docs/assets/environment/yuki-street-scene-02.js`
- Sound: `docs/assets/sound/wav/engine-loop-20s.wav`, `sfx-whoosh-layered.wav`, `ambience-loop-20s.wav`
- Previews: `docs/previews/*-02*.png`
