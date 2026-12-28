// Mei: PBR material library, batch 3. Each material is generated in code as nine maps:
// albedo, roughness, normal, bump, AO, cavity, edge wear, dust mask and fingerprints.
// Original code, MIT. Imports nothing: THREE is passed in.
// Hero mode (desktop): 256 px maps and fine spheres. Phone mode: 128 px maps and coarser spheres.
// Batch 3 fixes: fingerprints are thin, clear swirl lines on glass and metal (not blobs), and the albedo shows
// them a little. New reusable exports: createSkinMaterial, createFabricMaterial, createCarPaintMaterial.

export const SPEC_MAPS = ['albedo', 'roughness', 'normal', 'bump', 'ao', 'cavity', 'edgeWear', 'dustMask', 'fingerprints'];
const ALL = SPEC_MAPS.slice();

export const meta = {
  id: 'mei-material-library-03',
  name: 'PBR material library: clear fingerprints and reusable skin, fabric and paint',
  role: 'Materials',
  agent: 'Mei',
  batch: 3,
  view: '3d',
  tags: ['pbr', 'materials', 'skin', 'fabric', 'car paint', 'glass', 'metal', 'maps'],
  original: true,
  license: 'MIT',
  description: 'Eight surfaces on one stage: brushed steel, glass, car paint, fabric, skin, rubber, painted metal and chrome. Every surface is built from nine generated maps (albedo, roughness, normal at strength 0.8, bump, AO, cavity, edge wear, dust and fingerprints). Shown under two original light presets. Hero mode on desktop, lighter mode on phones.',
  materials: [
    'MeshPhysicalMaterial (brushed steel, anisotropy)',
    'MeshPhysicalMaterial (glass, transmission, fingerprints)',
    'MeshPhysicalMaterial (car paint, clear coat 1.0, roughness 0.03)',
    'MeshPhysicalMaterial (fabric, roughness 0.8, sheen, weave)',
    'MeshPhysicalMaterial (skin, IOR 1.4, sheen approximation)',
    'MeshStandardMaterial (rubber)',
    'MeshPhysicalMaterial (painted metal, dust, edge wear)',
    'MeshStandardMaterial (chrome, fingerprints)',
  ],
  sources: [],
  fonts: [],
  presets: ['golden-hour', 'overcast'],
  params: { mode: 'hero' },
  camera: { pos: [0, 2.9, 7.4], target: [0, 0.9, 0] },
  pbr: {
    normalStrength: 0.8,
    maps: {
      'brushed steel': ALL,
      glass: ALL,
      'car paint': ALL,
      fabric: ALL,
      skin: ALL,
      rubber: ALL,
      'painted metal': ALL,
      chrome: ALL,
    },
  },
};

// Seeded value noise on a tileable lattice, so every map tiles without a seam.
function hash(ix, iy, seed) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function vnoise(x, y, p, seed) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const x0 = ((xi % p) + p) % p;
  const y0 = ((yi % p) + p) % p;
  const x1 = (x0 + 1) % p;
  const y1 = (y0 + 1) % p;
  const a = hash(x0, y0, seed);
  const b = hash(x1, y0, seed);
  const c = hash(x0, y1, seed);
  const d = hash(x1, y1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

// u, v in [0, 1). freq is the lattice count per tile, so the noise repeats exactly at the edges.
function fbm(u, v, freq, seed, octaves) {
  let s = 0;
  let amp = 0.5;
  let tot = 0;
  for (let o = 0; o < octaves; o++) {
    const p = freq * (1 << o);
    s += amp * vnoise(u * p, v * p, p, seed + o * 13);
    tot += amp;
    amp *= 0.5;
  }
  return s / tot;
}

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// Builds the nine maps for one surface. o: { size, seed, freq, rgb:[r,g,b] 0..1, rough, normalK,
// pattern ('weave' or 'noise'), fingerprints (0..1), cavity (0..1), edgeWear (0..1), dust (0..1) }.
function buildMaps(THREE, o) {
  const S = o.size;
  const N = S * S;
  const H = new Float32Array(N);
  const FINE = new Float32Array(N);
  const CAV = new Float32Array(N);
  const DUST = new Float32Array(N);
  const FP = new Float32Array(N);
  const EDGE = new Float32Array(N);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = y * S + x;
      const u = x / S;
      const v = y / S;
      const big = fbm(u, v, o.freq, o.seed, 3);
      const fine = fbm(u, v, o.freq * 8, o.seed + 5, 2);
      FINE[i] = fine;
      if (o.pattern === 'weave') {
        const wx = Math.sin(2 * Math.PI * o.freq * 2 * u);
        const wy = Math.sin(2 * Math.PI * o.freq * 2 * v);
        H[i] = 0.5 + 0.22 * wx * wy + 0.06 * fine;
      } else {
        H[i] = 0.65 * big + 0.35 * fine;
      }
      CAV[i] = clamp01((0.55 - big) * 3);
      // Dust gathers on the upper part of each surface (the sphere's top is v near 1).
      DUST[i] = smooth(0.55, 1.0, v) * (0.65 + 0.35 * fine) * o.dust;
      // Fingerprints: thin swirl lines. A wavy phase from noise, then a narrow ridge, so they read as prints.
      const wave = Math.sin((u * 7 + fbm(u, v, 3, o.seed + 21, 2) * 6) * Math.PI * 2);
      const ridge = Math.pow(1 - Math.abs(wave), 10);
      FP[i] = ridge * (0.45 + 0.55 * fbm(u, v, 4, o.seed + 9, 2)) * o.fingerprints;
    }
  }
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = y * S + x;
      const l = y * S + ((x - 1 + S) % S);
      const r = y * S + ((x + 1) % S);
      const up = ((y - 1 + S) % S) * S + x;
      const dn = ((y + 1) % S) * S + x;
      const lap = H[l] + H[r] + H[up] + H[dn] - 4 * H[i];
      EDGE[i] = clamp01(Math.abs(lap) * 6) * o.edgeWear;
    }
  }

  const make = (fill, colour) => {
    const data = new Uint8Array(N * 4);
    for (let i = 0; i < N; i++) {
      const c = fill(i);
      const b = Array.isArray(c) ? c : [c, c, c];
      data[i * 4] = Math.round(clamp01(b[0]) * 255);
      data[i * 4 + 1] = Math.round(clamp01(b[1]) * 255);
      data[i * 4 + 2] = Math.round(clamp01(b[2]) * 255);
      data[i * 4 + 3] = 255;
    }
    const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    if (colour) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };

  const [r0, g0, b0] = o.rgb;
  const normalData = (i) => {
    const x = i % S;
    const y = (i - x) / S;
    const l = y * S + ((x - 1 + S) % S);
    const r = y * S + ((x + 1) % S);
    const up = ((y - 1 + S) % S) * S + x;
    const dn = ((y + 1) % S) * S + x;
    const dx = (H[r] - H[l]) * 0.5 * o.normalK;
    const dy = (H[dn] - H[up]) * 0.5 * o.normalK;
    const len = Math.hypot(dx, dy, 1);
    return [(-dx / len) * 0.5 + 0.5, (-dy / len) * 0.5 + 0.5, (1 / len) * 0.5 + 0.5];
  };

  const roughVal = (i) => clamp01(o.rough + (FINE[i] - 0.5) * 0.12 + DUST[i] * 0.2 + FP[i] * 0.25 - EDGE[i] * 0.2);
  const shade = (i) => 0.9 + 0.2 * H[i];
  const maps = {
    albedo: make((i) => {
      const s = shade(i) * (1 - 0.35 * CAV[i]);
      let r = r0 * s;
      let g = g0 * s;
      let b = b0 * s;
      const d = DUST[i] * 0.35;
      r = r * (1 - d) + 0.72 * d; g = g * (1 - d) + 0.66 * d; b = b * (1 - d) + 0.55 * d;
      const e = EDGE[i] * 0.5;
      r += e * 0.25; g += e * 0.25; b += e * 0.28;
      const f = FP[i] * 0.1;
      return [r + f, g + f, b + f];
    }, true),
    roughness: make((i) => roughVal(i), false),
    normal: make((i) => normalData(i), false),
    bump: make((i) => H[i], false),
    ao: make((i) => 1 - 0.5 * CAV[i], false),
    cavity: make((i) => CAV[i], false),
    edgeWear: make((i) => EDGE[i], false),
    dustMask: make((i) => DUST[i], false),
    fingerprints: make((i) => FP[i], false),
  };
  return maps;
}

// Turns one surface into a material: the maps are generated, the physical settings are the surface's own.
export function createSurface(THREE, o, phys = {}) {
  const maps = buildMaps(THREE, o);
  const mat = new THREE.MeshPhysicalMaterial({
    map: maps.albedo,
    roughnessMap: maps.roughness,
    normalMap: maps.normal,
    normalScale: new THREE.Vector2(0.8, 0.8),
    aoMap: maps.ao,
    aoMapIntensity: 0.6,
    roughness: 1.0,
    color: 0xffffff,
    ...phys,
  });
  mat.userData.maps = Object.keys(maps);
  mat.userData.textures = maps;
  return mat;
}

// Reusable materials for other pieces. Each takes THREE and a size (128 or 256) and returns a material.
export function createCarPaint(THREE, size = 256, rgb = [0.84, 0.15, 0.24]) {
  return createSurface(THREE, { size, seed: 41, freq: 4, rgb, rough: 0.4, normalK: 3.0, pattern: 'noise', fingerprints: 0, cavity: 0.2, edgeWear: 0, dust: 0 },
    { metalness: 0.35, clearcoat: 1.0, clearcoatRoughness: 0.03, specularIntensity: 1 });
}
export function createFabric(THREE, size = 256, rgb = [0.23, 0.31, 0.55]) {
  return createSurface(THREE, { size, seed: 17, freq: 16, rgb, rough: 0.8, normalK: 2.0, pattern: 'weave', fingerprints: 0, cavity: 0.3, edgeWear: 0.2, dust: 0.2 },
    { metalness: 0, sheen: 0.8, sheenRoughness: 0.6, sheenColor: new THREE.Color(0x9fb4e0) });
}
export function createSkin(THREE, size = 256, rgb = [0.95, 0.78, 0.65]) {
  return createSurface(THREE, { size, seed: 29, freq: 8, rgb, rough: 0.5, normalK: 1.2, pattern: 'noise', fingerprints: 0, cavity: 0.15, edgeWear: 0, dust: 0 },
    { metalness: 0, ior: 1.4, specularIntensity: 0.5, sheen: 0.35, sheenColor: new THREE.Color(0xff8a6a), sheenRoughness: 0.5 });
}

// Reusable materials, batch 3. Each takes THREE and an options object and returns a material with its nine maps
// in userData.textures. Tune the colour and size; the physical settings are fixed per surface type.
export function createSkinMaterial(THREE, { size = 256, rgb = [0.95, 0.78, 0.65], seed = 29 } = {}) {
  return createSurface(THREE, { size, seed, freq: 8, rgb, rough: 0.5, normalK: 1.2, pattern: 'noise', fingerprints: 0, cavity: 0.15, edgeWear: 0, dust: 0 },
    { metalness: 0, ior: 1.4, specularIntensity: 0.3, sheen: 0.2, sheenColor: new THREE.Color(0xffb08a), sheenRoughness: 0.5 });
}
export function createFabricMaterial(THREE, { size = 256, rgb = [0.23, 0.31, 0.55], seed = 17 } = {}) {
  return createSurface(THREE, { size, seed, freq: 16, rgb, rough: 0.8, normalK: 2.0, pattern: 'weave', fingerprints: 0, cavity: 0.3, edgeWear: 0.2, dust: 0.2 },
    { metalness: 0, sheen: 0.8, sheenRoughness: 0.6, sheenColor: new THREE.Color(0x9fb4e0) });
}
export function createCarPaintMaterial(THREE, { size = 256, rgb = [0.84, 0.15, 0.24], seed = 41 } = {}) {
  return createSurface(THREE, { size, seed, freq: 4, rgb, rough: 0.4, normalK: 3.0, pattern: 'noise', fingerprints: 0.3, cavity: 0.2, edgeWear: 0, dust: 0 },
    { metalness: 0.35, clearcoat: 1.0, clearcoatRoughness: 0.03, specularIntensity: 1 });
}

export function createMaterials(THREE, size = 256) {
  return {
    'brushed steel': createSurface(THREE, { size, seed: 5, freq: 2, rgb: [0.78, 0.8, 0.84], rough: 0.35, normalK: 2.0, pattern: 'noise', fingerprints: 1, cavity: 0.2, edgeWear: 0.3, dust: 0 },
      { metalness: 1, anisotropy: 0.6 }),
    glass: createSurface(THREE, { size, seed: 11, freq: 2, rgb: [0.9, 0.96, 1.0], rough: 0.05, normalK: 0.4, pattern: 'noise', fingerprints: 1, cavity: 0, edgeWear: 0, dust: 0 },
      { metalness: 0, transmission: 1, thickness: 0.5, ior: 1.5, roughness: 1 }),
    'car paint': createCarPaint(THREE, size),
    fabric: createFabric(THREE, size),
    skin: createSkin(THREE, size),
    rubber: createSurface(THREE, { size, seed: 23, freq: 4, rgb: [0.1, 0.11, 0.13], rough: 0.9, normalK: 1.0, pattern: 'noise', fingerprints: 0, cavity: 0.3, edgeWear: 0.4, dust: 0.3 },
      { metalness: 0 }),
    'painted metal': createSurface(THREE, { size, seed: 37, freq: 3, rgb: [0.43, 0.48, 0.55], rough: 0.5, normalK: 1.6, pattern: 'noise', fingerprints: 0.6, cavity: 0.4, edgeWear: 0.8, dust: 0.9 },
      { metalness: 0.2 }),
    chrome: createSurface(THREE, { size, seed: 53, freq: 2, rgb: [0.96, 0.96, 0.98], rough: 0.05, normalK: 0.3, pattern: 'noise', fingerprints: 1, cavity: 0.1, edgeWear: 0.2, dust: 0 },
      { metalness: 1, roughness: 1 }),
  };
}

export function build(THREE, params = {}) {
  const P = { ...meta.params, ...params };
  const hasWindow = typeof globalThis.matchMedia === 'function';
  const phone = P.mode === 'phone' || (hasWindow && globalThis.matchMedia('(max-width: 700px)').matches);
  const size = phone ? 128 : 256;
  const seg = phone ? [32, 20] : [64, 40];
  const g = new THREE.Group();
  g.name = 'mei-material-library-02';
  g.userData.label = phone
    ? 'Mode: phone (lighter). Maps 128 px, coarser spheres.'
    : 'Mode: hero (desktop). Maps 256 px, fine spheres.';

  const mats = createMaterials(THREE, size);
  const order = ['brushed steel', 'glass', 'car paint', 'fabric', 'skin', 'rubber', 'painted metal', 'chrome'];
  order.forEach((name, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.5, seg[0], seg[1]), mats[name]);
    s.position.set(-2.25 + col * 1.5, 1.85 - row * 1.35, 0);
    s.name = name;
    s.castShadow = true;
    s.receiveShadow = true;
    g.add(s);
  });

  // A dark stand under each surface row so the glass reads against something.
  const bar = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.08, 1.2), new THREE.MeshStandardMaterial({ color: 0x1c1d26, roughness: 0.6 }));
  bar.position.set(0, -0.06, 0);
  g.add(bar);
  return g;
}

// Settings used in the title card text.
export function titleCard() {
  return '<svg viewBox="0 0 400 120"><rect width="400" height="120" fill="#14151d"/><text x="20" y="48" fill="#ffd6e4" font-size="22" font-family="sans-serif">PBR material library</text><text x="20" y="80" fill="#c9cfe0" font-size="14" font-family="sans-serif">Nine maps per surface. Normal strength 0.8.</text></svg>';
}
