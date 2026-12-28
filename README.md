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

The site is plain static files in `docs/`. three.js is vendored in `docs/vendor/three/` (MIT), so no CDN is needed.

## Rules

- Original work only: no copyrighted characters, no real people, no trademarked shapes or logos, no copied music, OFL fonts only.
- No personal data, emails or tokens in the repository.

## License

MIT. See [LICENSE](LICENSE).
