# Anime World Studio

Original 3D anime assets, sound and lighting made by a seven-agent studio team, scored in public batch by batch.

- Live site: https://shkshair-create.github.io/anime-world-studio/
- Team and roles: [TEAM.md](TEAM.md)
- Scores and batch notes: [BATCHES.md](BATCHES.md)
- How a new batch is added: [BATCH-PLAN.md](BATCH-PLAN.md)

## Run it locally

```
npm install
npm run audio           # rebuilds the sound files (tools/make-audio.mjs)
npm run site            # rebuilds the site data (tools/build-site.mjs)
npm run qa -- 002       # opens each piece of batch 002 in a headless browser and saves previews
npm run score -- 002    # writes ranking.json and BATCHES.md, leaderboard shows batch 002
npm run build           # sound files and site data together
```

The batch number is an argument. `qa` needs `batches/batch-NNN.json`. `score` needs the matching `batches/batch-NNN-qa.json` written by `qa`. Without an argument, the newest batch is used.

Batch 2 notes:

- Each piece is labelled hero mode (desktop) or lighter mode (phone). Hero mode uses larger maps and more strands or petals.
- The automated score checks PBR: maps declared per material, normal strength 0.8, glass and metal fingerprints, and two or more light presets. Batch 1 pieces were scored again under these checks, so some lost automated points. Their boss scores are unchanged.
- Batch 2 sound: the engine loop, the layered whoosh and the ambience loop are added to the sound files (22050 Hz, mono, 16-bit, peak at -1 dBFS).
- Boss review fields are left empty for Hyv to fill in.

Batch 3 notes (added by hand; `npm run score -- 003` rewrites BATCHES.md and ranking.json, so check them after a run):

- Seven new pieces, one per agent, each built from the batch 2 boss fix list. Earlier pieces stay in the gallery.
- Each piece is labelled hero mode (desktop) or lighter mode (phone). The phone mode has not been checked on a real phone.
- PBR map lists are declared only for materials whose maps the piece actually builds in code. Some maps are declared but not painted yet; see `batch3-report.md` for the honest status.
- Sound: three new original sounds are added (tyre screech, door close, a 20-second wind loop). The batch 2 sounds stay as they were. All files are 22050 Hz, mono, 16-bit, peaked at -1 dBFS. Checked by file analysis, not by ear.
- The viewer's shared lighting module moved to the batch 3 version, so batch 1 and 2 pieces were re-checked in the browser after the change.
- Boss review fields are left empty for Hyv to fill in.

## Batch 4 notes

- Scope: characters, cars and objects only. Sora (lighting), Hana (VFX) and Daichi (sound) are skipped in this batch, so batch 3 versions of those pieces stay as they are.
- New pieces: Aki (anime full body, Kaito), Tomas Hale (realistic full body, Mei), Ryu garage with the Tora GT and the Nami City hatch (Ryu), and Yuki props (katana, backpack, helmet, vending machine).
- Renders were checked in headless Chromium from the default camera only. The characters are first-pass, basic shapes; see the batch 4 summary in BATCHES.md.
- The batch 4 boss review is empty (score null) until Hyv fills it in. Batch 1 to 3 scores are unchanged.
- Run the batch 4 checks with `npm run qa -- 004` and `npm run score -- 004`.

The site is plain static files in `docs/`. three.js is vendored in `docs/vendor/three/` (MIT), so no CDN is needed.

## Rules

- Original work only: no copyrighted characters, no real people, no trademarked shapes or logos, no copied music, OFL fonts only.
- No personal data, emails or tokens in the repository.

## License

MIT. See [LICENSE](LICENSE).
