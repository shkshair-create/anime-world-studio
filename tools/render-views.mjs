// Takes extra pictures of one piece from chosen camera positions (front, three-quarter, side, close-ups).
// Serves docs/ on localhost, opens the piece in the viewer in headless Chromium, then moves the camera
// with the viewer's setCamera hook and saves one PNG per view.
// Usage: node tools/render-views.mjs <piece-id> <views.json> <out-dir> [preset] [width] [height] [params-json]
// views.json is an object: { "front": { "pos": [x, y, z], "target": [x, y, z] }, ... }
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const docs = join(root, 'docs');
const [pieceId, viewsPath, outDir, presetArg = 'golden-hour', wArg = '1280', hArg = '720', paramsArg = ''] = process.argv.slice(2);
if (!pieceId || !viewsPath || !outDir) {
  console.error('Usage: node tools/render-views.mjs <piece-id> <views.json> <out-dir> [preset] [width] [height] [params-json]');
  process.exit(1);
}
const views = JSON.parse(readFileSync(viewsPath, 'utf8'));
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
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'],
  defaultViewport: { width: Number(wArg), height: Number(hArg) },
});

mkdirSync(outDir, { recursive: true });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.message || e).slice(0, 200)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
await page.goto(`${base}/viewer.html?piece=${pieceId}&clean=1&qa=1`, { waitUntil: 'load', timeout: 60000 });
await page.waitForFunction(() => window.__qa && window.__qa.ready, { timeout: 120000, polling: 250 });
if (paramsArg) {
  // Optional JSON of settings to merge (for example {"pose":"pockets","expression":"smile"}), applied like the Apply button.
  await page.evaluate((json) => {
    const ta = document.getElementById('params');
    const cur = JSON.parse(ta.value || '{}');
    Object.assign(cur, JSON.parse(json));
    ta.value = JSON.stringify(cur);
    document.getElementById('apply').click();
  }, paramsArg);
  await new Promise((r) => setTimeout(r, 2500));
}
if (presetArg !== 'golden-hour') {
  await page.evaluate((n) => window.__qa.setPreset(n), presetArg);
}
const written = [];
for (const [name, v] of Object.entries(views)) {
  await page.evaluate((pos, target) => window.__qa.setCamera(pos, target), v.pos, v.target);
  await new Promise((r) => setTimeout(r, 900));
  const file = join(outDir, `${pieceId}-${presetArg}-${name}.png`);
  await page.screenshot({ path: file });
  written.push(file);
}
await browser.close();
server.close();
console.log(written.join('\n'));
if (errors.length) console.log('errors:', errors.join(' | '));
else console.log('errors: 0');
