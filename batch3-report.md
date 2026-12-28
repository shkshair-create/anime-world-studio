# Batch 3 report (2026-12-28)

Seven new pieces, one per agent, each built from the batch 2 boss fix list. Checked in headless Chromium: all seven load with zero errors (`batches/batch-003-qa.json`). Batches 1 and 2 were re-checked after the shared viewer lighting module changed, with zero errors. Previews are in `docs/previews/`. The status below comes from the rendered frames I looked at, not from the brief.

Live site: https://shkshair-create.github.io/anime-world-studio/

Boss review is pending for all seven pieces (boss fields left null). The automated scores are not a quality judgement: they count declared maps and checks, and the PBR corrections below lowered some of them.

## Status per piece

| Piece | Agent | Status | What is visible in the checked frame |
|---|---|---|---|
| kaito-hero-03 | Kaito | Partial | Rounder head with softer shading, pore texture on the skin, eyes with catchlights and lashes, small nose and mouth. Hair is many strands, but they still look like thick dark sticks. The hair cap is a hard dark dome. The hair shadow on the face is not visible. Still cartoonish. |
| ryu-sports-car-03 | Ryu | Partial | Red car with a glossy floor reflection and a soft shadow. Headlights glow but are still boxy. Panel gaps are faint. The brake discs are in the code with a rust edge, but they are hidden behind the wheel in this frame, so I could not confirm them. Suspension and steering motion are in the code and were not checked on screen. |
| hana-sakura-burst-03 | Hana | Partial | Pink petals drift at several depths. A white smoke column rises from the exhaust end of a red block stand-in (not Ryu's car). A bright glow patch sits on the floor at the left. Heat haze is not visible in this frame. |
| sora-lighting-presets-03 | Sora | Partial | Round stage with spheres, a chrome ball, a torus, a cube, a cyan prism and pillars, with soft shadows and a smooth sky. The soft and hard shadow difference is subtle at this size, and there is no clear side-by-side. The three presets (golden hour, neon night, overcast) run with no errors. |
| mei-material-library-03 | Mei | Done in code, fingerprints subtle | Eight spheres on one stage with reflections, covering steel, glass, car paint, fabric, skin, rubber, painted metal and chrome. Thin swirl fingerprint lines are faintly visible on a few glass and metal spheres. Reusable skin, fabric and car-paint materials are exported for later pieces. Two light presets. |
| daichi-sfx-pack-03 | Daichi | Done, checked by file only | Tyre screech 1.2 s, door close 0.8 s, wind loop 20 s. WAV, 22050 Hz, mono, 16-bit, peak -1 dBFS. The wind loop joins without a step larger than normal. Waveforms and players show in the viewer. Not checked by ear. |
| yuki-street-scene-03 | Yuki | Partial | Street with buildings, streetlamps, bench, bollards, traffic light, newspaper stand, bike rack and a blue car in the lane, partly behind the bus shelter. The shelter glass is clearer but still shows a busy, blotchy pattern. The neon-night preset runs with no errors. |

Hero mode (desktop) and lighter mode (phone) are labelled on each piece. The phone mode has not been checked on a real phone.

## PBR maps: what is really built

The settings block of each piece now lists only the maps that the code really builds. Lists that named nine maps for things that had none were removed. The automated score drops where a list was removed; that is the honest count.

- Kaito: colour (iris texture) and normal (skin pores and jacket weave). No roughness, bump, AO, cavity, edge wear, dust or fingerprint maps. Clear coat is on the shoes and on a faint shine layer on the forehead and nose. The jacket has sheen, not a clear coat.
- Ryu: normal (car paint flakes and orange peel, plus clear-coat normal) and colour, alpha and bump on the embossed sidewall lettering. Headlight glass has no maps; its earlier list was removed.
- Hana: no texture maps. The chrome pipe and stand-in paint use flat colour and roughness values, with a clear coat on the paint. The earlier map list was removed.
- Sora: no texture maps. The roughness ladder and metal surfaces are set by values. The earlier map list was removed.
- Yuki: fingerprints on the bus shelter glass (a smudge layer), colour and emissive on the shop signs, colour on the building facades. The painted metal list was removed because nothing used it.
- Mei: all nine maps are generated for each of the eight surfaces. Four are applied as material slots (colour, roughness, normal, occlusion). Bump, cavity, edge wear, dust and fingerprints are generated and baked into the colour and roughness, not separate slots.
- Normal strength 0.8 is declared only where the normal map uses 0.8 (Kaito skin and Mei). Ryu's paint uses 0.35, and the other pieces have no normal map at that strength.

## Automated scores (boss review pending)

Mei 70, Daichi 70, Kaito 68, Yuki 68, Ryu 67, Hana 66, Sora 66. Ranking shows batch 3 on the leaderboard; batch 1 and 2 scores stay in the history with their boss scores unchanged.

## Not done or known limits

- Subsurface scattering is not real in this build. Skin uses a sheen and tint approximation.
- Peach fuzz is not a separate layer.
- Hair is instanced strands, not a physics simulation. The hair shadow on the face is not visible.
- Heat haze is an overlay, not refraction, and is not visible in the checked frame.
- Ryu: brake discs not confirmed in frame; panel gaps are faint; headlight units are still boxy; motion not checked on screen.
- Sora: soft and hard shadow difference is subtle; no clear side-by-side.
- Yuki: shelter glass is still busy; the car is partly hidden by the shelter in the default view.
- Most declared PBR maps are not built for Kaito, Ryu, Hana, Sora and Yuki (see above).
- Daichi: checked by file analysis only, not by ear.
- Phone (lighter) mode has not been checked on a real phone.
- The viewer's shared lighting module changed, so batch 1 and 2 previews were re-rendered. Their QA was re-run with zero errors. Their sound files and boss scores are unchanged in git.

## Files

- Manifest: `batches/batch-003.json`; QA results: `batches/batch-003-qa.json`
- Scores: `ranking.json`, `BATCHES.md`
- Pieces: `docs/assets/characters/kaito-hero-03.js`, `docs/assets/vehicles/ryu-sports-car-03.js`, `docs/assets/vfx/hana-sakura-burst-03.js`, `docs/assets/lighting/sora-lighting-presets-03.js`, `docs/assets/materials/mei-material-library-03.js`, `docs/assets/sound/daichi-sfx-pack-03.js`, `docs/assets/environment/yuki-street-scene-03.js`
- Sound: `docs/assets/sound/wav/sfx-tyre-screech.wav`, `sfx-door-close.wav`, `wind-loop-20s.wav`
- Sound build: `tools/make-audio.mjs` (batch 3 section)
- Previews: `docs/previews/*-03*.png`
