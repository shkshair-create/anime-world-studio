// Browser check for one batch. Serves docs/ on localhost, opens each piece in the viewer
// in headless Chromium, records errors and stats, and saves preview pictures.
// Usage: node tools/qa-browser.mjs [NNN]   (default: the newest batch in batches/)
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { pathToFileURL } from 'node:url';
import { readdirSync } from 'node:fs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const docs = join(root, 'docs');
const newest = readdirSync(join(root, 'batches')).filter((f) => /^batch-\d{3}\.json$/.test(f)).map((f) => f.slice(6, 9)).sort().pop();
const batchNo = String(process.argv[2] || newest).padStart(3, '0');
const batch = JSON.parse(readFileSync(join(root, 'batches', `batch-${batchNo}.json`), 'utf8'));
const CHROME = process.env.CHROME_PATH || '/usr/bin/chromium';
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.wav': 'audio/wav', '.txt': 'text/plain', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
};

const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  let p = normalize(decodeURIComponent(url.pathname)).replace(/^[/\\]+/, '');
  if (p === '' || p.endsWith('/')) p += 'index.html';
  const file = join(docs, p);
  if (!file.startsWith(docs) || !existsSync(file) || statSync(file).isDirectory()) {
    res.writeHead(404); res.end('not found'); return;
  }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
  defaultViewport: { width: 1280, height: 720 },
});

const previewDir = join(docs, 'previews');
mkdirSync(previewDir, { recursive: true });
const results = { batch: batch.batch, browser: 'headless Chromium', pieces: {} };

for (const item of batch.pieces) {
  const id = item.id;
  const r = { errors: [], ready: false, previewBytes: 0, presetShots: [], stats: null, ms: 0 };
  const t0 = Date.now();
  const page = await browser.newPage();
  page.on('pageerror', (e) => r.errors.push('page error: ' + String(e.message || e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') r.errors.push('console: ' + m.text().slice(0, 300)); });
  page.on('requestfailed', (q) => r.errors.push('request failed: ' + new URL(q.url()).pathname));
  try {
    await page.goto(`${base}/viewer.html?piece=${id}&clean=1&qa=1`, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => window.__qa && window.__qa.ready, { timeout: 120000, polling: 250 });
    r.ready = true;
    await new Promise((res) => setTimeout(res, 800));
    r.stats = await page.evaluate(() => ({ ...window.__qa.stats, pieceId: window.__qa.pieceId, qaErrors: window.__qa.errors }));
    if (r.stats && Array.isArray(r.stats.qaErrors)) r.errors.push(...r.stats.qaErrors);
    const shot = join(previewDir, `${id}.png`);
    await page.screenshot({ path: shot });
    r.previewBytes = statSync(shot).size;
    const mod = await import(pathToFileURL(join(docs, item.entry)).href);
    const presets = Array.isArray(mod.meta.presets) && mod.meta.presets.length >= 2 ? mod.meta.presets : [];
    if (presets.length) {
      for (const name of presets) {
        await page.evaluate((n) => window.__qa.setPreset(n), name);
        await new Promise((res) => setTimeout(res, 1200));
        const f = join(previewDir, `${id}-${name}.png`);
        await page.screenshot({ path: f });
        r.presetShots.push({ name, bytes: statSync(f).size });
      }
    }
  } catch (err) {
    r.errors.push('did not finish: ' + String(err.message || err).slice(0, 200));
  }
  r.ms = Date.now() - t0;
  await page.close();
  results.pieces[id] = r;
  console.log(`${id}: ready=${r.ready} errors=${r.errors.length} preview=${r.previewBytes}B ${r.ms}ms`);
}

await browser.close();
server.close();
writeFileSync(join(root, 'batches', `batch-${batchNo}-qa.json`), JSON.stringify(results, null, 2) + '\n');
