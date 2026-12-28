# Batches

Each batch is seven pieces, one per agent. Scores are out of 100: 70 automated, 30 boss review.

## Batch 1 (2026-12-28)

First batch: one piece each from the seven agents.

| Place | Agent | Role | Piece | Score | Automated | Boss review | Tier |
|---|---|---|---|---|---|---|---|
| 1 | Yuki | Environment, props and graphics | Tora Street, evening street scene | 89 | 64 | 25 | Legend Leader |
| 2 | Daichi | Sound and music | Sound pack: five effects and a 20-second loop | 88 | 70 | 18 | Elite |
| 3 | Hana | VFX and particles | Sakura wind and energy burst | 85 | 64 | 21 | Pro |
| 4 | Mei | Materials | Material library: eight surfaces | 84 | 64 | 20 | Rising |
| 5 | Ryu | Vehicles | Tora GT, sports car | 84 | 64 | 20 | Apprentice |
| 6 | Sora | Lighting and cameras | Lighting presets: golden hour, neon night, overcast | 83 | 66 | 17 | Trainee |
| 7 | Kaito | Characters | Kaito, hero character | 75 | 64 | 11 | Rework Desk |

### Needs rework

- Yuki: No PBR maps are declared. Fix: add a pbr block that lists the nine maps for each material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8. Fewer than two light presets. Fix: list at least two presets in the settings block so the piece shows under two lights.
- Hana: No PBR maps are declared. Fix: add a pbr block that lists the nine maps for each material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8. Fewer than two light presets. Fix: list at least two presets in the settings block so the piece shows under two lights.
- Mei: No PBR maps are declared. Fix: add a pbr block that lists the nine maps for each material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8. Fewer than two light presets. Fix: list at least two presets in the settings block so the piece shows under two lights.
- Ryu: No PBR maps are declared. Fix: add a pbr block that lists the nine maps for each material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8. Fewer than two light presets. Fix: list at least two presets in the settings block so the piece shows under two lights.
- Sora: No PBR maps are declared. Fix: add a pbr block that lists the nine maps for each material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8.
- Kaito: No PBR maps are declared. Fix: add a pbr block that lists the nine maps for each material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8. Fewer than two light presets. Fix: list at least two presets in the settings block so the piece shows under two lights.

### Boss decisions

- Batch 1 boss review done. Standard from Batch 2: PBR spec (anime-world-pbr-spec). Priority: skin+eyes, car paint, hair, cloth, car motion.
- Batch 2: Mei reworks Batch 1 materials first; Kaito gets a full face redo.

## Batch 2 (2026-12-28)

Second batch: one new piece from each agent, built to the PBR spec. Mei reworks the material library, Kaito redoes the face and hair, Ryu adds car paint, Hana fixes the bloom and adds smoke and heat haze, Sora fixes the horizon and adds shadow softness, Daichi adds layered sounds, Yuki fixes the shelter glass and billboards.

| Place | Agent | Role | Piece | Score | Automated | Boss review | Tier |
|---|---|---|---|---|---|---|---|
| 1 | Daichi | Sound and music | Layered sound pack: engine, whoosh and ambience | 70 | 70 | pending | Not ranked yet (boss review pending) |
| 1 | Mei | Materials | PBR material library: eight surfaces with nine maps each | 70 | 70 | pending | Not ranked yet (boss review pending) |
| 1 | Yuki | Environment, props and graphics | Tora Street, redo with lane slot and more props | 70 | 70 | pending | Not ranked yet (boss review pending) |
| 4 | Kaito | Characters | Kaito, face and hair redo | 66 | 66 | pending | Not ranked yet (boss review pending) |
| 4 | Ryu | Vehicles | Tora GT, paint, lights and motion | 66 | 66 | pending | Not ranked yet (boss review pending) |
| 4 | Sora | Lighting and cameras | Lighting test set: three presets, soft shadows, blurred reflections | 66 | 66 | pending | Not ranked yet (boss review pending) |
| 7 | Hana | VFX and particles | Sakura petals and exhaust smoke | 64 | 64 | pending | Not ranked yet (boss review pending) |

### Needs rework

- Kaito: No PBR maps are declared. Fix: add a pbr block that lists the nine maps for each material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8.
- Ryu: No PBR maps are declared. Fix: add a pbr block that lists the nine maps for each material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8.
- Sora: No PBR maps are declared. Fix: add a pbr block that lists the nine maps for each material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8.
- Hana: Few surface features were found. Fix: add a clear-coat, gradient, emissive or similar detail. No PBR maps are declared. Fix: add a pbr block that lists the nine maps for each material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8.

### Boss decisions

- Batch 2 is built to the PBR spec. Hero mode (desktop) and lighter mode (phone) are labelled on each piece. Boss review is pending for all seven.
