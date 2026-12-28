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
| 1 | Mei | Materials | PBR material library: eight surfaces with nine maps each | 94 | 70 | 24 | Legend Leader |
| 2 | Yuki | Environment, props and graphics | Tora Street, redo with lane slot and more props | 92 | 70 | 22 | Elite |
| 3 | Daichi | Sound and music | Layered sound pack: engine, whoosh and ambience | 90 | 70 | 20 | Pro |
| 4 | Ryu | Vehicles | Tora GT, paint, lights and motion | 87 | 66 | 21 | Rising |
| 5 | Kaito | Characters | Kaito, face and hair redo | 86 | 66 | 20 | Apprentice |
| 6 | Hana | VFX and particles | Sakura petals and exhaust smoke | 86 | 64 | 22 | Trainee |
| 7 | Sora | Lighting and cameras | Lighting test set: three presets, soft shadows, blurred reflections | 82 | 66 | 16 | Rework Desk |

### Needs rework

- Ryu: No PBR maps are declared. Fix: add a pbr block that lists the nine maps for each material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8.
- Kaito: No PBR maps are declared. Fix: add a pbr block that lists the nine maps for each material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8.
- Hana: Few surface features were found. Fix: add a clear-coat, gradient, emissive or similar detail. No PBR maps are declared. Fix: add a pbr block that lists the nine maps for each material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8.
- Sora: No PBR maps are declared. Fix: add a pbr block that lists the nine maps for each material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8.

### Boss decisions

- Batch 2 boss review done.
- Batch 3 priorities: Kaito head shape + hair strands + hair shadow; Ryu paint reflections, panel gaps, brake disc; Sora horizon and test scene; Yuki shelter glass + car in lane; Hana smoke/haze tied to car; Mei fingerprints and full maps; Kaito, Ryu, Sora, Hana declare PBR maps.

## Batch 3 (2026-12-28)

Third batch: one new piece from each agent, each an improvement on its batch 2 version and built from the batch 2 boss fix list. Kaito reshapes the head, thins the hair strands and adds hair shadow. Ryu adds clearer paint reflections, panel gaps and brighter lights. Hana ties the smoke and heat haze to a car-sized stand-in. Sora smooths the horizon and adds a soft versus hard shadow test scene. Mei makes the fingerprints clearer and adds reusable skin, fabric and paint materials. Daichi adds a tyre screech, a door close and a wind loop. Yuki smooths the shelter glass and places a car in the lane. Hero mode (desktop) and lighter mode (phone) are labelled on each piece.

| Place | Agent | Role | Piece | Score | Automated | Boss review | Tier |
|---|---|---|---|---|---|---|---|
| 1 | Daichi | Sound and music | Sound pack: tyre screech, door close and wind loop | 70 | 70 | pending | Not ranked yet (boss review pending) |
| 1 | Mei | Materials | PBR material library: clear fingerprints and reusable skin, fabric and paint | 70 | 70 | pending | Not ranked yet (boss review pending) |
| 3 | Kaito | Characters | Kaito, shaped head, thin hair and hair shadow | 68 | 68 | pending | Not ranked yet (boss review pending) |
| 3 | Yuki | Environment, props and graphics | Tora Street, smooth glass and a car in the lane | 68 | 68 | pending | Not ranked yet (boss review pending) |
| 5 | Ryu | Vehicles | Tora GT, reflections, panel gaps and brighter lights | 67 | 67 | pending | Not ranked yet (boss review pending) |
| 6 | Hana | VFX and particles | Sakura petals, wide exhaust smoke and heat haze | 66 | 66 | pending | Not ranked yet (boss review pending) |
| 6 | Sora | Lighting and cameras | Lighting test set: smooth horizon, soft vs hard shadow | 66 | 66 | pending | Not ranked yet (boss review pending) |

### Needs rework

- Kaito: Some materials do not declare all nine PBR maps. Fix: list albedo, roughness, normal, bump, AO, cavity, edge wear, dust mask and fingerprints for every material.
- Yuki: Some materials do not declare all nine PBR maps. Fix: list albedo, roughness, normal, bump, AO, cavity, edge wear, dust mask and fingerprints for every material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8.
- Ryu: Some materials do not declare all nine PBR maps. Fix: list albedo, roughness, normal, bump, AO, cavity, edge wear, dust mask and fingerprints for every material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8. Glass or metal materials are missing fingerprints. Fix: add a fingerprints map to each glass and metal material.
- Hana: No PBR maps are declared. Fix: add a pbr block that lists the nine maps for each material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8.
- Sora: No PBR maps are declared. Fix: add a pbr block that lists the nine maps for each material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8.

### Boss decisions

- Batch 3 built from the batch 2 boss fix list (priorities quoted in batch-002.json). Boss review pending for all seven pieces.
