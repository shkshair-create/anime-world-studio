// Builds the data files the website reads: docs/data/catalog.json, team.json, ranking.json, batches.json.
// Reads each piece's own meta, so the site always matches the code.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const docs = join(root, 'docs');
const dataDir = join(docs, 'data');
mkdirSync(dataDir, { recursive: true });

const batchFiles = readdirSync(join(root, 'batches'))
  .filter((f) => /^batch-\d+\.json$/.test(f))
  .sort();

const batches = [];
const pieces = [];
for (const f of batchFiles) {
  const batch = JSON.parse(readFileSync(join(root, 'batches', f), 'utf8'));
  batches.push({
    batch: batch.batch,
    date: batch.date,
    summary: batch.summary || '',
    pieces: batch.pieces.map((p) => p.id),
    bossDecisions: batch.bossDecisions || [],
  });
  for (const p of batch.pieces) {
    const mod = await import(pathToFileURL(join(docs, p.entry)).href);
    const m = mod.meta;
    const previewRel = `previews/${m.id}.png`;
    pieces.push({
      id: m.id,
      name: m.name,
      role: m.role,
      agent: m.agent,
      batch: batch.batch,
      view: m.view,
      entry: p.entry,
      description: m.description,
      tags: m.tags || [],
      preview: existsSync(join(docs, previewRel)) ? previewRel : null,
      presets: m.presets ? (m.presets.map ? m.presets : []) : [],
    });
  }
}

writeFileSync(join(dataDir, 'catalog.json'), JSON.stringify({ pieces, batches: batches.map((b) => ({ batch: b.batch, date: b.date, summary: b.summary, pieces: b.pieces })) }, null, 2) + '\n');
writeFileSync(join(dataDir, 'batches.json'), JSON.stringify(batches, null, 2) + '\n');
copyFileSync(join(root, 'team.json'), join(dataDir, 'team.json'));
if (existsSync(join(root, 'ranking.json'))) copyFileSync(join(root, 'ranking.json'), join(dataDir, 'ranking.json'));
console.log(`catalog: ${pieces.length} pieces from ${batches.length} batch(es)`);
