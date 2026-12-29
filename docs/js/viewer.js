// Piece viewer: loads one asset module, builds it, applies a lighting preset.
// Original code, MIT.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import * as sora from '../assets/lighting/sora-lighting-presets-03.js';

const $ = (id) => document.getElementById(id);
const query = new URLSearchParams(location.search);
const qaMode = query.get('qa') === '1';
if (query.get('clean') === '1') document.body.classList.add('clean');

const wrap = $('wrap');
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 500);
camera.position.set(4, 2.4, 6);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.target.set(0, 1, 0);
controls.autoRotate = !qaMode && $('spin').checked;
controls.autoRotateSpeed = 0.8;

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.5, 0.82);
composer.addPass(bloom);
composer.addPass(new OutputPass());
let bloomOn = $('bloom').checked;

function resize() {
  const w = wrap.clientWidth || 1;
  const h = wrap.clientHeight || 1;
  renderer.setSize(w, h, false);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

const qa = (window.__qa = {
  ready: false,
  frames: 0,
  pieceId: null,
  stats: {},
  errors: [],
  setPreset: null,
});
window.addEventListener('error', (e) => qa.errors.push(String(e.message)));
window.addEventListener('unhandledrejection', (e) => qa.errors.push(String(e.reason && e.reason.message || e.reason)));

const state = { catalog: null, item: null, mod: null, group: null, params: {}, preset: 'golden-hour', loaded: false };

function setStatus(text) {
  $('status').textContent = text;
}

function disposeTree(obj) {
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const list = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of list) if (m && m.dispose) m.dispose();
  });
}

function computeStats(root) {
  let triangles = 0;
  const materials = new Set();
  const features = new Set();
  root.traverse((o) => {
    if (!o.isMesh && !o.isPoints) return;
    if (o.isMesh) {
      const g = o.geometry;
      const count = g.index ? g.index.count : g.attributes.position.count;
      triangles += Math.floor(count / 3);
    }
    const list = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of list) {
      if (!m) continue;
      if (m.userData && m.userData.outline) { features.add('outline'); continue; }
      materials.add(m.type);
      if (m.clearcoat > 0) features.add('clearcoat');
      if (m.transmission > 0) features.add('transmission');
      if (m.sheen > 0) features.add('sheen');
      if (m.anisotropy > 0) features.add('anisotropy');
      if (m.emissive && m.emissive.getHex() !== 0 && (m.emissiveIntensity || 0) > 0) features.add('emissive');
      if (m.gradientMap) features.add('gradientMap');
      if (m.blending === THREE.AdditiveBlending) features.add('additive');
      if (m.isShaderMaterial) features.add('shader');
    }
  });
  return { triangles, materials: [...materials], features: [...features] };
}

function applyLighting() {
  // Optional numbers in the settings block (0 to 1) override the preset defaults.
  const p = state.params || {};
  const r = sora.applyPreset(THREE, scene, state.preset, {
    renderer,
    Reflector,
    softness: typeof p.shadowSoftness === 'number' ? p.shadowSoftness : undefined,
    floorBlur: typeof p.floorBlur === 'number' ? p.floorBlur : undefined,
    floorReflect: typeof p.floorReflect === 'number' ? p.floorReflect : undefined,
  });
  renderer.toneMappingExposure = r.exposure;
  bloom.strength = r.bloom;
}

function buildPiece() {
  const meta = state.mod.meta;
  if (state.group) {
    scene.remove(state.group);
    disposeTree(state.group);
    state.group = null;
  }
  try {
    const group = state.mod.build(THREE, state.params);
    group.traverse((o) => {
      if (!o.isMesh) return;
      const isOutline = o.material && o.material.userData && o.material.userData.outline;
      o.castShadow = !isOutline;
      o.receiveShadow = !isOutline;
    });
    scene.add(group);
    state.group = group;
    qa.stats = computeStats(group);
    const lines = [
      `Triangles: ${qa.stats.triangles.toLocaleString('en-GB')}`,
      `Surfaces: ${qa.stats.materials.join(', ') || 'none'}`,
      `Effects: ${qa.stats.features.join(', ') || 'none'}`,
      ...(group.userData.label ? [group.userData.label] : []),
      `Original work, MIT licence. Made by ${meta.agent}.`,
    ];
    $('info').replaceChildren(...lines.map((t) => {
      const p = document.createElement('div');
      p.textContent = t;
      return p;
    }));
    $('perr').textContent = '';
  } catch (err) {
    qa.errors.push('build failed');
    $('perr').textContent = 'This piece could not be built with these settings. Use Reset to go back.';
  }
}

function parseWav(buf) {
  const dv = new DataView(buf);
  let off = 12;
  let fmt = null;
  let data = null;
  while (off + 8 <= dv.byteLength) {
    const id = String.fromCharCode(...new Uint8Array(buf, off, 4));
    const size = dv.getUint32(off + 4, true);
    if (id === 'fmt ') {
      fmt = { channels: dv.getUint16(off + 10, true), rate: dv.getUint32(off + 12, true), bits: dv.getUint16(off + 22, true) };
    }
    if (id === 'data') {
      data = { off: off + 8, size };
      break;
    }
    off += 8 + size + (size & 1);
  }
  if (!fmt || !data || fmt.bits !== 16) throw new Error('unsupported wav');
  const n = Math.floor(data.size / 2 / fmt.channels);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = dv.getInt16(data.off + i * 2 * fmt.channels, true) / 32768;
  return { samples: out, rate: fmt.rate, seconds: n / fmt.rate };
}

function drawWave(cv, wav) {
  const ctx = cv.getContext('2d');
  const w = cv.width;
  const h = cv.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#ff6a8a';
  const step = wav.samples.length / w;
  for (let x = 0; x < w; x++) {
    let peak = 0;
    const start = Math.floor(x * step);
    const end = Math.min(wav.samples.length, Math.floor((x + 1) * step) + 1);
    for (let i = start; i < end; i++) peak = Math.max(peak, Math.abs(wav.samples[i]));
    const bar = Math.max(1, peak * (h / 2));
    ctx.fillRect(x, h / 2 - bar, 1, bar * 2);
  }
}

async function showAudio(meta) {
  const box = $('audio');
  box.hidden = false;
  box.replaceChildren();
  for (const a of meta.audio || []) {
    const row = document.createElement('div');
    row.className = 'sfx';
    const title = document.createElement('strong');
    title.textContent = a.title;
    const note = document.createElement('span');
    note.textContent = a.note;
    const cv = document.createElement('canvas');
    cv.width = 600;
    cv.height = 88;
    const au = document.createElement('audio');
    au.controls = true;
    au.preload = 'none';
    au.src = new URL('../' + a.file, import.meta.url).href;
    row.append(title, note, cv, au);
    box.append(row);
    try {
      const buf = await (await fetch(au.src)).arrayBuffer();
      const wav = parseWav(buf);
      drawWave(cv, wav);
      note.textContent = `${a.note} Length ${wav.seconds.toFixed(1)} s.`;
    } catch (err) {
      note.textContent = `${a.note} (waveform not available)`;
      qa.errors.push('wave ' + a.file);
    }
  }
}

async function loadPiece(id) {
  const item = state.catalog.pieces.find((p) => p.id === id) || state.catalog.pieces[0];
  state.item = item;
  qa.pieceId = item.id;
  qa.frames = 0;
  qa.ready = false;
  state.loaded = false;
  setStatus('Loading piece...');
  const mod = await import(new URL('../' + item.entry, import.meta.url).href);
  // Optional: pieces that load binary files or textures await them here, before build().
  if (typeof mod.preload === 'function') await mod.preload(THREE);
  state.mod = mod;
  const meta = mod.meta;
  state.params = JSON.parse(JSON.stringify(meta.params || {}));
  $('title').textContent = meta.name;
  $('sub').textContent = `${meta.role} by ${meta.agent} - batch ${meta.batch}`;
  document.title = `${meta.name} - Anime World Studio`;
  $('params').value = JSON.stringify(state.params, null, 2);
  fillHeadViews(meta);
  if (meta.camera) {
    camera.position.fromArray(meta.camera.pos);
    controls.target.fromArray(meta.camera.target);
    controls.update();
  }
  if (meta.view === 'audio') {
    $('preset').disabled = true;
    $('params').disabled = true;
    await showAudio(meta);
    setStatus('Sound pack: press play on any clip');
    qa.stats = { triangles: 0, materials: [], features: [] };
  } else {
    applyLighting();
    buildPiece();
    setStatus('');
  }
  $('title-btn').hidden = typeof mod.titleCard !== 'function';
  state.loaded = true;
}

$('preset').addEventListener('change', () => {
  state.preset = $('preset').value;
  if (state.item) applyLighting();
});
// Close-up list: one entry per head view the piece declares in meta.headViews.
function fillHeadViews(meta) {
  const sel = $('headview');
  const views = meta.headViews || {};
  sel.innerHTML = '<option value="">Whole figure</option>';
  for (const [key, v] of Object.entries(views)) {
    const o = document.createElement('option');
    o.value = key;
    o.textContent = v.label || key;
    sel.appendChild(o);
  }
  $('headview-label').hidden = Object.keys(views).length === 0;
  sel.value = '';
}
$('headview').addEventListener('change', () => {
  const key = $('headview').value;
  const meta = state.mod && state.mod.meta;
  if (!meta) return;
  const view = key ? (meta.headViews || {})[key] : meta.camera;
  if (!view) return;
  camera.position.fromArray(view.pos);
  controls.target.fromArray(view.target);
  controls.autoRotate = !key && $('spin').checked && !qaMode;
  controls.update();
});
$('spin').addEventListener('change', () => { controls.autoRotate = $('spin').checked && !qaMode; });
$('bloom').addEventListener('change', () => { bloomOn = $('bloom').checked; });

$('apply').addEventListener('click', () => {
  let parsed;
  try {
    parsed = JSON.parse($('params').value);
  } catch (err) {
    $('perr').textContent = 'The settings are not valid JSON. Check commas and quotes.';
    return;
  }
  state.params = Object.assign(JSON.parse(JSON.stringify(state.mod.meta.params || {})), parsed);
  applyLighting();
  buildPiece();
});

$('reset').addEventListener('click', () => {
  state.params = JSON.parse(JSON.stringify(state.mod.meta.params || {}));
  $('params').value = JSON.stringify(state.params, null, 2);
  applyLighting();
  buildPiece();
});

$('shot').addEventListener('click', () => {
  if (bloomOn) composer.render(); else renderer.render(scene, camera);
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = `${state.item.id}-${state.preset}.png`;
  a.click();
});

$('title-btn').addEventListener('click', () => {
  if (!state.mod || typeof state.mod.titleCard !== 'function') return;
  $('tc-svg').innerHTML = state.mod.titleCard(state.params);
  $('titlecard').hidden = false;
});
$('tc-close').addEventListener('click', () => { $('titlecard').hidden = true; });

qa.setPreset = (name) => {
  $('preset').value = name;
  state.preset = name;
  applyLighting();
  qa.frames = 0;
};

// Used by tools/render-views.mjs to take close-up and side pictures of a piece.
qa.setCamera = (pos, target) => {
  camera.position.fromArray(pos);
  controls.target.fromArray(target);
  controls.update();
  qa.frames = 0;
};

const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  const t = qaMode ? 1.7 : clock.getElapsedTime();
  controls.update();
  if (state.group && state.group.userData.update) state.group.userData.update(t);
  if (bloomOn) composer.render(); else renderer.render(scene, camera);
  qa.frames++;
  if (state.loaded && qa.frames >= 6) qa.ready = true;
}

resize();
frame();
(async () => {
  state.catalog = await (await fetch('data/catalog.json', { cache: 'no-cache' })).json();
  await loadPiece(query.get('piece') || state.catalog.pieces[0].id);
  resize();
})().catch((err) => {
  setStatus('This piece could not load. Try the studio page and open it again.');
  qa.errors.push(String(err && err.message || err));
});
