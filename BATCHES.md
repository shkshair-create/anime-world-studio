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
| 1 | Mei | Materials | PBR material library: clear fingerprints and reusable skin, fabric and paint | 94 | 70 | 24 | Legend Leader |
| 2 | Yuki | Environment, props and graphics | Tora Street, smooth glass and a car in the lane | 92 | 68 | 24 | Elite |
| 3 | Daichi | Sound and music | Sound pack: tyre screech, door close and wind loop | 90 | 70 | 20 | Pro |
| 4 | Hana | VFX and particles | Sakura petals, wide exhaust smoke and heat haze | 88 | 66 | 22 | Rising |
| 5 | Kaito | Characters | Kaito, shaped head, thin hair and hair shadow | 87 | 68 | 19 | Apprentice |
| 6 | Ryu | Vehicles | Tora GT, reflections, panel gaps and brighter lights | 86 | 67 | 19 | Trainee |
| 7 | Sora | Lighting and cameras | Lighting test set: smooth horizon, soft vs hard shadow | 84 | 66 | 18 | Rework Desk |

### Needs rework

- Yuki: Some materials do not declare all nine PBR maps. Fix: list albedo, roughness, normal, bump, AO, cavity, edge wear, dust mask and fingerprints for every material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8.
- Hana: No PBR maps are declared. Fix: add a pbr block that lists the nine maps for each material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8.
- Kaito: Some materials do not declare all nine PBR maps. Fix: list albedo, roughness, normal, bump, AO, cavity, edge wear, dust mask and fingerprints for every material.
- Ryu: Some materials do not declare all nine PBR maps. Fix: list albedo, roughness, normal, bump, AO, cavity, edge wear, dust mask and fingerprints for every material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8. Glass or metal materials are missing fingerprints. Fix: add a fingerprints map to each glass and metal material.
- Sora: No PBR maps are declared. Fix: add a pbr block that lists the nine maps for each material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8.

### Boss decisions

- Batch 3 boss review done. Progress is incremental: shapes are still basic. Batch 4 focus: Kaito head sculpt, Ryu wheel close-up and panel lines, smoke on the real car, hair shadow.

## Batch 4 (2026-12-29)

Batch 4 narrows the scope to characters, cars and objects. Sora (lighting), Hana (VFX) and Daichi (sound) are skipped this batch. Kaito adds Aki, a full-body anime character built from cel shading, an outline, eyes with layered irises, strand hair, cloth folds, a rig and a breathing idle. Mei adds Tomas Hale, a full-body realistic character with skin, hair, shirt, trousers and shoes, with the skin, cloth and paint ideas re-implemented inside the file. Ryu adds a garage scene with the Tora GT sports car (curved body, panel gaps, round lamps, brake discs and calipers, tyre tread, interior behind the glass, mirrors and grille) and a new hatchback, Nami City. Yuki adds four props: a katana, a backpack, a full-face motorbike helmet and a vending machine. This is a first pass. Renders show the characters are still basic (small heads, blocky limbs, hair as strands), and the batch 3 gaps (hair shadow, brake disc visibility, headlight shape, panel gaps) are only partly closed. Each piece has a hero mode (desktop) and a lighter phone mode.

| Place | Agent | Role | Piece | Score | Automated | Boss review | Tier |
|---|---|---|---|---|---|---|---|
| 1 | Ryu | Vehicles | Ryu garage: Tora GT upgrade and Nami City hatch | 69 | 69 | pending | Not ranked yet (boss review pending) |
| 1 | Yuki | Environment, props and graphics | Yuki props: katana, backpack, helmet and vending machine | 69 | 69 | pending | Not ranked yet (boss review pending) |
| 3 | Mei | Characters | Tomas Hale, realistic full-body character | 68 | 68 | pending | Not ranked yet (boss review pending) |
| 4 | Kaito | Characters | Aki, anime full-body character | 67 | 67 | pending | Not ranked yet (boss review pending) |

### Needs rework

- Ryu: Some materials do not declare all nine PBR maps. Fix: list albedo, roughness, normal, bump, AO, cavity, edge wear, dust mask and fingerprints for every material.
- Yuki: Some materials do not declare all nine PBR maps. Fix: list albedo, roughness, normal, bump, AO, cavity, edge wear, dust mask and fingerprints for every material.
- Mei: Some materials do not declare all nine PBR maps. Fix: list albedo, roughness, normal, bump, AO, cavity, edge wear, dust mask and fingerprints for every material.
- Kaito: Some materials do not declare all nine PBR maps. Fix: list albedo, roughness, normal, bump, AO, cavity, edge wear, dust mask and fingerprints for every material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8.

### Boss decisions

- Batch 4 boss review not done yet. Scores stay empty until the boss review is run.

## Batch 5 (2026-12-29)

Batch 5 is a second revision of the two batch 4 characters, and it holds only these two. Mei rebuilds Tomas Hale (realistic) with a shaped head (jaw, cheekbones, brow ridge, nose, lips, ears), eyes with lids that close, hair clumps with forehead shadow, an open jacket over a shirt, trousers, shoes with laces, five-finger hands, a breathing rig, blinking and a head look-at, and three light presets. Kaito rebuilds Aki (anime) with cel shading and an outline, larger layered eyes, layered hair clumps with a fringe, a ponytail and cloth sway, a school outfit, boots and a ribbon, and idle motion. Batch 4 stays as history. Cars and props are not in this batch. Scores stay empty until the boss review is run.

| Place | Agent | Role | Piece | Score | Automated | Boss review | Tier |
|---|---|---|---|---|---|---|---|
| 1 | Mei | Characters | Tomas Hale, realistic full-body character (revision 5) | 68 | 68 | pending | Not ranked yet (boss review pending) |
| 2 | Kaito | Characters | Aki, anime full-body character (revision 5) | 67 | 67 | pending | Not ranked yet (boss review pending) |

### Needs rework

- Mei: Some materials do not declare all nine PBR maps. Fix: list albedo, roughness, normal, bump, AO, cavity, edge wear, dust mask and fingerprints for every material.
- Kaito: Some materials do not declare all nine PBR maps. Fix: list albedo, roughness, normal, bump, AO, cavity, edge wear, dust mask and fingerprints for every material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8.

### Boss decisions

- Batch 5 boss review not done yet. Scores stay empty until the boss review is run.

## Batch 6 (2026-12-29)

Batch 6: Tomas Hale revision 6 (Partial: smoother face, belt over the hem, eyes bigger, hair off the cheeks) and Aki revision 6 (Partial: eyes and white shirt with red tie now show, fringe above the eyes, neck thicker). Both are about 230k and 31k triangles. Scores are automatic; boss review pending.

| Place | Agent | Role | Piece | Score | Automated | Boss review | Tier |
|---|---|---|---|---|---|---|---|
| 1 | Mei | Characters | Tomas Hale, realistic full-body character (revision 6) | 68 | 68 | pending | Not ranked yet (boss review pending) |
| 2 | Kaito | Characters | Aki, anime full-body character (revision 6) | 67 | 67 | pending | Not ranked yet (boss review pending) |

### Needs rework

- Mei: Some materials do not declare all nine PBR maps. Fix: list albedo, roughness, normal, bump, AO, cavity, edge wear, dust mask and fingerprints for every material.
- Kaito: Some materials do not declare all nine PBR maps. Fix: list albedo, roughness, normal, bump, AO, cavity, edge wear, dust mask and fingerprints for every material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8.

### Boss decisions

- Batch 6 boss review not done yet. Scores stay empty until the boss review is run.

## Batch 7 (2026-12-29)

Batch 7: Tomas Hale revision 7 (Partial: smoother face and cheek, belt now a thin line under the hem, clean waist, bigger hands, bump map on the jacket; jacket edge flecks and sleeve edges still visible; 234,112 triangles) and Aki revision 7 (Partial: deeper skirt pleats, shorter neck, rounder shoulder and elbow joints, hands about 1.3 times larger; crown still blocky with a forehead band; 32,980 triangles). Boss review pending.

| Place | Agent | Role | Piece | Score | Automated | Boss review | Tier |
|---|---|---|---|---|---|---|---|
| 1 | Mei | Characters | Tomas Hale, realistic full-body character (revision 7) | 68 | 68 | pending | Not ranked yet (boss review pending) |
| 2 | Kaito | Characters | Aki, anime full-body character (revision 7) | 67 | 67 | pending | Not ranked yet (boss review pending) |

### Needs rework

- Mei: Some materials do not declare all nine PBR maps. Fix: list albedo, roughness, normal, bump, AO, cavity, edge wear, dust mask and fingerprints for every material.
- Kaito: Some materials do not declare all nine PBR maps. Fix: list albedo, roughness, normal, bump, AO, cavity, edge wear, dust mask and fingerprints for every material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8.

### Boss decisions

- Batch 7 boss review not done yet. Scores stay empty until the boss review is run.

## Batch 8 (2026-12-29)

Batch 8: Tomas Hale revision 8 (human-style figure: relaxed stance with weight on one leg, hip tilt, S-curve spine, asymmetric shoulders, bent elbows, curled fingers, turned head; three poses relaxed/pockets/walk; idle breathing, weight shift, blink, head look-at; shirt now only behind the collar so the jacket no longer shows white flecks) and Aki revision 8 (relaxed, hands together and walk poses; hair cap rebuilt to hug the skull with the fringe over the forehead). Status: Partial, both still stylised rather than photographic. Boss review pending.

| Place | Agent | Role | Piece | Score | Automated | Boss review | Tier |
|---|---|---|---|---|---|---|---|
| 1 | Mei | Characters | Tomas Hale, realistic full-body character (revision 8) | 68 | 68 | pending | Not ranked yet (boss review pending) |
| 2 | Kaito | Characters | Aki, anime full-body character (revision 8) | 67 | 67 | pending | Not ranked yet (boss review pending) |

### Needs rework

- Mei: Some materials do not declare all nine PBR maps. Fix: list albedo, roughness, normal, bump, AO, cavity, edge wear, dust mask and fingerprints for every material.
- Kaito: Some materials do not declare all nine PBR maps. Fix: list albedo, roughness, normal, bump, AO, cavity, edge wear, dust mask and fingerprints for every material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8.

### Boss decisions

- Batch 8 boss review not done yet. Scores stay empty until the boss review is run.

## Batch 9 (2026-12-29)

Batch 9: design lock (docs/design/tomas-aki-design-04.md) and head and face work. Tomas revision 9: pocket pose with hands in the pockets position, slimmer knuckles. Aki revision 9: head and hair rebuilt. Status: Partial. Boss review pending.

| Place | Agent | Role | Piece | Score | Automated | Boss review | Tier |
|---|---|---|---|---|---|---|---|
| 1 | Mei | Characters | Tomas Hale, realistic full-body character (revision 9) | 68 | 68 | pending | Not ranked yet (boss review pending) |
| 2 | Kaito | Characters | Aki, anime full-body character (revision 9) | 67 | 67 | pending | Not ranked yet (boss review pending) |

### Needs rework

- Mei: Some materials do not declare all nine PBR maps. Fix: list albedo, roughness, normal, bump, AO, cavity, edge wear, dust mask and fingerprints for every material.
- Kaito: Some materials do not declare all nine PBR maps. Fix: list albedo, roughness, normal, bump, AO, cavity, edge wear, dust mask and fingerprints for every material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8.

### Boss decisions

- Batch 9 boss review not done yet. Scores stay empty until the boss review is run.

## Batch 10 (2026-12-29)

Batch 10: one new piece, a photo-based realistic man (man-photoreal-fullbody-10). Built from three AI reference photos (front, side, back) and a face close-up, projected onto a sculpted body in rest pose. Status: in progress. Boss review pending.

| Place | Agent | Role | Piece | Score | Automated | Boss review | Tier |
|---|---|---|---|---|---|---|---|
| 1 | Mei | Characters | Man, photo-based realistic full-body character (batch 10) | 68 | 68 | pending | Not ranked yet (boss review pending) |

### Needs rework

- Mei: Some materials do not declare all nine PBR maps. Fix: list albedo, roughness, normal, bump, AO, cavity, edge wear, dust mask and fingerprints for every material.

### Boss decisions

- Batch 10 boss review not done yet. Scores stay empty until the boss review is run.

## Batch 11 (2026-12-29)

Batch 11: one new piece, a ready-made 3D human base (man-photoreal-fullbody-11). Built on the MakeHuman base body (CC0), rigged with its skeleton, with CC0 clothes, hair and eyebrows fitted to the body. Poses: relaxed, arms crossed (weak), walking (not checked in renders). Status: partial. The figure loads and animates, but the legs, clothes fit and hair still look artificial, and it is not yet close to a real human. Boss review pending.

| Place | Agent | Role | Piece | Score | Automated | Boss review | Tier |
|---|---|---|---|---|---|---|---|
| 1 | Mei | Characters | Man, ready-made 3D human base, body only (batch 11, licence fix) | 64 | 64 | pending | Not ranked yet (boss review pending) |

### Needs rework

- Mei: No PBR maps are declared. Fix: add a pbr block that lists the nine maps for each material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8. Set original to true and license to MIT in the settings block.

### Boss decisions

- Batch 11 boss review not done yet. Scores stay empty until the boss review is run.

## Batch 12 (2026-12-29)

Batch 12: one new piece, a head and face pass on the ready-made 3D human base (man-photoreal-fullbody-12). The face colour is projected from a reference close-up photo onto the head, with a short hair cut, a canvas-iris eye pair, a plain shirt and shorts. Built only from CC0 inputs: the AGPL hair, eyebrow and clothes proxies from batch 11 are not used. Status: partial. The face colour is flat and the hair and clothes are simple shells. Boss review pending.

| Place | Agent | Role | Piece | Score | Automated | Boss review | Tier |
|---|---|---|---|---|---|---|---|
| 1 | Mei | Characters | Man, head and face work on the ready-made 3D base (batch 12) | 64 | 64 | pending | Not ranked yet (boss review pending) |

### Needs rework

- Mei: No PBR maps are declared. Fix: add a pbr block that lists the nine maps for each material. Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8. Set original to true and license to MIT in the settings block.

### Boss decisions

- Batch 12 boss review not done yet. Scores stay empty until the boss review is run.

## Batch 13 (2026-12-29)

Batch 13: one piece, a full-body man on the ready-made 3D human base (man-photoreal-fullbody-13), and a licence fix to batch 11. The AGPLv3 clothes, hair and eyebrow files from batch 11 are removed from the repository (no force push). Built only from CC0 inputs (the MakeHuman base body, skeleton and skin weights) plus own-made parts: closed clothes shells cut from the body surface, hair strands and eyebrow strands written in code. The earlier draft notes claimed a pore normal map, a photo iris, a glossy cornea, a blinking lid and projected skin texture. The final build does not use a normal map or a body texture. The skin is one smooth colour sampled from the reference photo, stored per vertex. The eyes are drawn in code.

What the renders show (overcast preset, front, 3/4, side, back and face views):
- The face has no blotches and no strong banding, but thin vertical shading lines still show.
- The jacket, jeans and sneakers are closed shells with no holes.
- The jeans still read as a long blue skirt from the front and 3/4 views, so the legs are not yet convincing.
- The eyes still read as white balls with a grey iris. They look like sculpted spheres, not eyes in a socket.
- Hair has loose spikes at the sides and is sparse.

Status: Partial. Not realistic yet. Realistic eyes, eyelid and face need denser face geometry, and the legs need proper trouser shapes. Automated checks: headless QA passes with no errors (batches/batch-013-qa.json). Boss review pending.

| Place | Agent | Role | Piece | Score | Automated | Boss review | Tier |
|---|---|---|---|---|---|---|---|
| 1 | Mei | Characters | Man, full body with smooth skin, closed clothes and drawn eyes (batch 13) | pending re-score | QA pass | pending | Not ranked yet (boss review pending) |

### Needs rework

- Mei: The face shows thin vertical shading lines. Fix: denser face mesh or normal detail from a real map.
- Mei: The eyes read as balls on the face. Fix: a real eye socket and eyelid geometry in the face mesh.
- Mei: The jeans read as a skirt. Fix: separate leg shapes with a real crotch and per-leg trouser meshes.
- Mei: Hair has loose spikes and sparse strands. Fix: denser strands with a proper scalp fall.

### Boss decisions

- Batch 13 boss review not done yet. Scores stay empty until the boss review is run.
