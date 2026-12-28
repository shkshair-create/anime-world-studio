// Scores each piece out of 100: 70 automated points plus a 30-point boss review.
// Reads batches/batch-NNN.json and batches/batch-NNN-qa.json, writes ranking.json and BATCHES.md.
// Usage: node tools/score.mjs [NNN]
//   NNN is the batch the leaderboard shows (default: the newest batch with a QA file).
//   Every batch with a QA file is scored on each run, so the history never loses earlier batches
//   and always uses the current rules.
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const docs = join(root, 'docs');
const forbidden = JSON.parse(readFileSync(join(root, 'tools', 'forbidden-terms.json'), 'utf8')).terms;
const TIERS = ['Legend Leader', 'Elite', 'Pro', 'Rising', 'Apprentice', 'Trainee', 'Rework Desk'];
const REQUIRED = ['id', 'name', 'role', 'agent', 'batch', 'view', 'license', 'original', 'description'];
// The nine maps every PBR material must declare (PBR spec, Mei section).
const SPEC_MAPS = ['albedo', 'roughness', 'normal', 'bump', 'ao', 'cavity', 'edgeWear', 'dustMask', 'fingerprints'];
const GLASS_METAL = /glass|metal|chrome|steel|paint|lacquer|brass|gold|silver/i;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const URL_RE = /https?:\/\//i;

function wavInfo(path) {
  const b = readFileSync(path);
  const ok = b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WAVE';
  if (!ok) return { valid: false };
  const channels = b.readUInt16LE(22);
  const rate = b.readUInt32LE(24);
  const bits = b.readUInt16LE(34);
  const dataBytes = b.readUInt32LE(40);
  const seconds = dataBytes / (channels * (bits / 8) * rate);
  return { valid: channels === 1 && bits === 16 && rate === 22050, channels, rate, bits, seconds };
}

// PBR checks from the spec. Points: core material 2, surface detail 2, maps declared 2,
// normal strength 0.8 declared 1, glass and metal fingerprints 1, two light presets 2.
function pbrChecks(m) {
  const pbr = m.pbr || {};
  const maps = pbr.maps || {};
  const names = Object.keys(maps);
  const mapsFull = names.length > 0 && names.every((n) => SPEC_MAPS.every((k) => (maps[n] || []).includes(k)));
  const mapsPartial = names.length > 0 && !mapsFull;
  const shiny = names.filter((n) => GLASS_METAL.test(n));
  const fingerprintsOk = shiny.length > 0 && shiny.every((n) => (maps[n] || []).includes('fingerprints'));
  const normalOk = pbr.normalStrength === 0.8;
  const presetsOk = Array.isArray(m.presets) && m.presets.length >= 2;
  return { names, mapsFull, mapsPartial, fingerprintsOk, shinyCount: shiny.length, normalOk, presetsOk };
}

function scorePiece(item, mod, qa) {
  const m = mod.meta;
  const src = readFileSync(join(docs, item.entry), 'utf8');
  const notes = [];
  const parts = {};
  const isAudio = m.view === 'audio';

  // 1. Loads (20)
  const importOk = REQUIRED.every((k) => m[k] !== undefined);
  let loads = importOk ? 10 : 0;
  if (!importOk) notes.push('The piece is missing required fields in its settings block. Fix: add the missing fields listed in the team rules.');
  const browserErrors = qa ? qa.errors.length : 0;
  if (qa && qa.ready && browserErrors === 0) loads += 10;
  else if (qa && qa.ready) { loads += 5; notes.push(`The viewer reported ${browserErrors} error(s) when opening the piece. Fix: open the piece in the viewer, read the first error and fix it.`); }
  else notes.push('The viewer did not finish loading the piece. Fix: check the piece opens in the viewer within 60 seconds.');
  parts.loads = loads;

  // 2. Preview picture (15)
  const pv = qa ? qa.previewBytes : 0;
  const preview = pv >= 30000 ? 15 : pv > 0 ? 7 : 0;
  if (preview < 15) notes.push('The preview picture is missing or too plain. Fix: make sure the piece is in view and lit when the viewer opens.');
  parts.preview = preview;

  // 3. Size budget (15)
  const modBytes = statSync(join(docs, item.entry)).size;
  let assetBytes = modBytes;
  if (isAudio) assetBytes = m.audio.reduce((s, a) => s + statSync(join(docs, a.file)).size, modBytes);
  const tris = qa && qa.stats ? qa.stats.triangles || 0 : 0;
  let size = 0;
  if (modBytes <= 80 * 1024) size += 5; else notes.push('The code file is over 80 KB. Fix: split it or simplify repeated shapes.');
  if (isAudio || tris <= 250000) size += 5; else notes.push('The model has too many triangles (over 250,000). Fix: lower the segment counts.');
  if (assetBytes <= 2 * 1024 * 1024) size += 5; else notes.push('The files are over 2 MB in total. Fix: shorten the sound or reduce detail.');
  parts.size = size;

  // 4. PBR (10) for 3D pieces, sound quality (10) for audio pieces
  let pbr = 0;
  if (isAudio) {
    const infos = m.audio.map((a) => wavInfo(join(docs, a.file)));
    if (infos.every((i) => i.valid)) pbr += 6; else notes.push('A sound file is not the expected format (mono, 16-bit, 22050 Hz). Fix: run the sound build again.');
    const loops = m.audio.map((a, i) => ({ a, i })).filter(({ a }) => a.file.includes('loop'));
    if (loops.length && loops.every(({ i }) => Math.abs(infos[i].seconds - 20) < 0.05)) pbr += 4;
    else notes.push('The loop is not 20 seconds long. Fix: check the loop length in the sound build.');
  } else {
    const mats = qa && qa.stats ? qa.stats.materials : [];
    const feats = qa && qa.stats ? qa.stats.features : [];
    const core = mats.some((x) => /Standard|Physical|Toon/.test(x)) || (mats.includes('ShaderMaterial') && feats.includes('additive'));
    if (core) pbr += 2; else notes.push('No physically based or toon material was found. Fix: use a Standard, Physical or Toon material.');
    if (feats.some((f) => f !== 'shader' && f !== 'additive') || (feats.includes('additive') && core)) pbr += 2;
    else notes.push('Few surface features were found. Fix: add a clear-coat, gradient, emissive or similar detail.');
    const c = pbrChecks(m);
    if (c.mapsFull) pbr += 2;
    else if (c.mapsPartial) { pbr += 1; notes.push('Some materials do not declare all nine PBR maps. Fix: list albedo, roughness, normal, bump, AO, cavity, edge wear, dust mask and fingerprints for every material.'); }
    else notes.push('No PBR maps are declared. Fix: add a pbr block that lists the nine maps for each material.');
    if (c.normalOk) pbr += 1; else notes.push('Normal strength is not declared as 0.8. Fix: set pbr.normalStrength to 0.8.');
    if (c.fingerprintsOk) pbr += 1;
    else if (c.shinyCount > 0) notes.push('Glass or metal materials are missing fingerprints. Fix: add a fingerprints map to each glass and metal material.');
    if (c.presetsOk) pbr += 2; else notes.push('Fewer than two light presets. Fix: list at least two presets in the settings block so the piece shows under two lights.');
  }
  parts.pbr = pbr;

  // 5. Original-asset checklist (10): five checks, 2 points each
  const checks = [];
  checks.push(m.original === true && m.license === 'MIT');
  const textForScan = src + (typeof mod.titleCard === 'function' ? mod.titleCard({}) : '');
  checks.push(!URL_RE.test(textForScan));
  const lower = (src + ' ' + m.name + ' ' + m.description).toLowerCase();
  checks.push(!forbidden.some((t) => new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(lower)));
  checks.push(!EMAIL.test(src));
  const fontsOk = !m.fonts || m.fonts.length === 0 || m.fonts.every((f) => /OFL/i.test(f.license || ''));
  checks.push(fontsOk);
  const fixes = [
    'Set original to true and license to MIT in the settings block.',
    'Remove web addresses from the source. Use plain shapes or local data instead.',
    'Rename the piece or its parts. A name or term from the forbidden list was found.',
    'Remove the email-like text from the source.',
    'Use only open-licence (OFL) fonts, or no fonts.',
  ];
  let orig = 0;
  checks.forEach((ok, i) => { if (ok) orig += 2; else notes.push(fixes[i]); });
  parts.originality = orig;

  const auto = loads + preview + size + pbr + orig;
  const bossScore = item.bossReview && typeof item.bossReview.score === 'number' ? item.bossReview.score : null;
  parts.boss = bossScore == null ? 0 : Math.max(0, Math.min(30, bossScore));
  return { auto, boss: parts.boss, bossPending: bossScore == null, parts, notes, triangles: tris, moduleBytes: modBytes, assetBytes, previewBytes: pv };
}

// Batch numbers that have a QA file, oldest first.
const qaBatches = readdirSync(join(root, 'batches'))
  .filter((f) => /^batch-\d{3}-qa\.json$/.test(f))
  .map((f) => f.slice(6, 9))
  .sort();
if (!qaBatches.length) throw new Error('No batch has a QA file yet. Run the QA step first.');
const batchArg = process.argv[2] ? String(process.argv[2]).padStart(3, '0') : null;
if (batchArg && !qaBatches.includes(batchArg)) throw new Error(`Batch ${batchArg} has no QA file. Run the QA step for it first.`);
const leaderNo = batchArg || qaBatches[qaBatches.length - 1];

const history = [];
const batchTexts = [];
for (const no of qaBatches) {
  const batch = JSON.parse(readFileSync(join(root, 'batches', `batch-${no}.json`), 'utf8'));
  const qa = JSON.parse(readFileSync(join(root, 'batches', `batch-${no}-qa.json`), 'utf8'));
  const rows = [];
  for (const item of batch.pieces) {
    const mod = await import(pathToFileURL(join(docs, item.entry)).href);
    const res = scorePiece(item, mod, qa.pieces[mod.meta.id]);
    rows.push({ agent: item.agent, role: item.role, pieceId: mod.meta.id, pieceName: mod.meta.name, ...res, score: res.auto + res.boss });
  }
  rows.sort((a, b) => b.score - a.score || b.auto - a.auto || a.agent.localeCompare(b.agent));
  // Places and tiers are only set once every boss review is in. Until then, equal scores share a place.
  const allReviewed = rows.every((r) => !r.bossPending);
  let place = 0; let prev = null;
  rows.forEach((r, i) => {
    if (r.score !== prev) { place = i + 1; prev = r.score; }
    r.rank = allReviewed ? i + 1 : place;
    r.tier = allReviewed ? TIERS[Math.min(i, TIERS.length - 1)] : 'Not ranked yet (boss review pending)';
  });
  history.push({ batch: batch.batch, date: batch.date, entries: rows.map(({ rank, agent, role, pieceId, pieceName, score, auto, boss, bossPending, parts, notes, tier }) => ({ rank, agent, role, pieceId, pieceName, score, auto, boss, bossPending, parts, notes, tier })) });
  batchTexts.push({ batch, rows });
}

const leader = history.find((h) => h.batch === Number(leaderNo));
const ranking = {
  updated: new Date().toISOString().slice(0, 10),
  scale: '70 automated points plus 30 boss review points',
  latestBatch: leader.batch,
  entries: leader.entries.map((e) => ({ ...e })),
  history,
};
writeFileSync(join(root, 'ranking.json'), JSON.stringify(ranking, null, 2) + '\n');

// BATCHES.md: every batch, who did what, scores, boss decisions
const lines = ['# Batches', '', 'Each batch is seven pieces, one per agent. Scores are out of 100: 70 automated, 30 boss review.', ''];
for (const { batch, rows } of batchTexts) {
  lines.push(`## Batch ${batch.batch} (${batch.date})`, '', batch.summary || '', '');
  lines.push('| Place | Agent | Role | Piece | Score | Automated | Boss review | Tier |', '|---|---|---|---|---|---|---|---|');
  for (const r of rows) {
    lines.push(`| ${r.rank} | ${r.agent} | ${r.role} | ${r.pieceName} | ${r.score} | ${r.auto} | ${r.bossPending ? 'pending' : r.boss} | ${r.tier} |`);
  }
  lines.push('');
  const rework = rows.filter((r) => r.notes.length);
  if (rework.length) {
    lines.push('### Needs rework', '');
    for (const r of rework) lines.push(`- ${r.agent}: ${r.notes.join(' ')}`);
    lines.push('');
  }
  lines.push('### Boss decisions', '');
  if (batch.bossDecisions && batch.bossDecisions.length) for (const d of batch.bossDecisions) lines.push(`- ${d}`);
  else lines.push('- None recorded yet.');
  lines.push('');
}
writeFileSync(join(root, 'BATCHES.md'), lines.join('\n'));
for (const { batch, rows } of batchTexts) {
  for (const r of rows) console.log(`batch ${batch.batch} ${r.rank}. ${r.agent} ${r.pieceId} ${r.score} (auto ${r.auto}) ${r.tier}`);
}
console.log(`leaderboard shows batch ${leaderNo}`);
