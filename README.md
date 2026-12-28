# Anime World Studio

Original 3D anime assets, sound and lighting made by a seven-agent studio team, scored in public batch by batch.

- Live site: https://shkshair-create.github.io/anime-world-studio/
- Team and roles: [TEAM.md](TEAM.md)
- Scores and batch notes: [BATCHES.md](BATCHES.md)
- How a new batch is added: [BATCH-PLAN.md](BATCH-PLAN.md)

## Run it locally

```
npm install
npm run build      # sound files and site data
npm run qa         # opens each piece in a headless browser and saves previews
npm run score      # writes ranking.json and BATCHES.md
```

The site is plain static files in `docs/`. three.js is vendored in `docs/vendor/three/` (MIT), so no CDN is needed.

## Rules

- Original work only: no copyrighted characters, no real people, no trademarked shapes or logos, no copied music, OFL fonts only.
- No personal data, emails or tokens in the repository.

## License

MIT. See [LICENSE](LICENSE).
