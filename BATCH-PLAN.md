# Batch plan: adding seven new pieces

This is the repeatable recipe for one studio run. Each run adds seven new pieces, one per agent, then ranks them. It is meant to be run unchanged by a scheduled task, and should take about 30 to 40 minutes.

Replace `NNN` with the next batch number (002, 003, ...) and `N` with the same number without zeros (2, 3, ...).

## Rules that never change

- Only original work. No copyrighted characters, no real people, no trademarked car shapes or logos, no copied music or fonts. Fonts must be OFL or none.
- No emails, tokens, passwords or personal data in any file.
- Each asset is an ES module in `docs/assets/<role>/<name>.js`. It imports nothing; THREE is passed in.
- Never force-push. Never touch the Signal Desk or Kinetic Pack projects.
- Boss review scores are never invented. Leave `bossReview.score` as `null` until the boss has given a score.

## Steps

1. Read `BATCHES.md`, `ranking.json` and `batches/batch-001.json` so you know the current batch number and the seven roles.

2. Make seven pieces, one per agent, using this table:

   | Agent | Folder | Typical output |
   |---|---|---|
   | Kaito | `docs/assets/characters/` | character model |
   | Ryu | `docs/assets/vehicles/` | vehicle model |
   | Hana | `docs/assets/vfx/` | particles or effects |
   | Sora | `docs/assets/lighting/` | light presets or camera set |
   | Mei | `docs/assets/materials/` | material test set |
   | Daichi | `docs/assets/sound/` | WAV effects (run `npm run audio` after editing `tools/make-audio.mjs`) |
   | Yuki | `docs/assets/environment/` | scene, props or graphic |

   Each module exports `meta` (id, name, role, agent, batch, view, tags, original: true, license: 'MIT', description, materials, sources, fonts, params, camera) and `build(THREE, params)`. Audio modules use `view: 'audio'` and list their WAV files in `meta.audio`. A module may also export `titleCard(params)` returning an SVG string, with no `http` text and no `xmlns` attribute.

   Keep each module under 80 KB, each piece under 250,000 triangles, and total assets under 2 MB. Do not write URLs in source code. Check `tools/forbidden-terms.json` before naming anything.

3. Create `batches/batch-NNN.json` with this shape (copy `batch-001.json` and change it):

   ```json
   {
     "batch": N,
     "date": "YYYY-MM-DD",
     "summary": "One line about this batch.",
     "pieces": [
       { "id": "...", "agent": "Kaito", "role": "Characters", "entry": "assets/characters/....js", "bossReview": { "score": null, "notes": "" } }
     ],
     "bossDecisions": []
   }
   ```

   Use the same seven agents in the same order every batch.

4. Build the site data and the previews:

   ```
   npm run audio            (only if Daichi changed the sound tools)
   node tools/build-site.mjs
   node tools/qa-browser.mjs NNN
   ```

   The QA step opens each piece in a headless browser, waits for it to load, records errors and saves a preview PNG under `docs/previews/`. Every piece must show `errors: 0`. If a piece fails, fix it or mark it in the notes; do not hide the failure.

5. Score the batch:

   ```
   node tools/score.mjs NNN
   ```

   This writes `ranking.json` and updates `BATCHES.md`. Until every boss review score is entered, the tier reads "Not ranked yet (boss review pending)" and equal scores share a place.

6. Re-run the site build so `docs/data/` matches the new ranking:

   ```
   node tools/build-site.mjs
   ```

7. Check the result before publishing:
   - Open `docs/index.html` and confirm the leaderboard reads "Batch N" and has seven rows.
   - Open one new piece in `docs/viewer.html?piece=<id>` and confirm it renders.
   - Re-read `BATCHES.md` and `ranking.json`.

8. Publish. Stage files by name (never `git add -A` without checking), check the staged list for secrets, then commit and push to `main`:

   ```
   git add <named paths>
   git diff --cached --stat
   git commit -m "Batch N: seven new pieces and ranking"
   git push origin main
   ```

   GitHub Pages already serves `main` from `/docs`, so no further setup is needed.

9. Write the member message only once the push has succeeded. Give the live link, the repo link, the seven agents with roles, the current top three (or say that boss review is pending), and one honest line about what is still rough. Do not use tool names or jargon.

## Boss review

The boss scores each piece out of 30 by editing `bossReview.score` and `bossReview.notes` in `batches/batch-NNN.json`, then running steps 5 and 6 again. Anything below the top of the leaderboard gets a "needs rework" note with concrete fixes. Notes are written kindly and never insult the work or the agent.
