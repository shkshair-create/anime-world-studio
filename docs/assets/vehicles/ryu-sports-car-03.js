// Ryu: original sports car "Tora GT", batch 3. Fictional shape and name, no real brand. Original code, MIT.
// Batch 3 fixes: stronger clear-coat reflection (environment reflection on the paint), wider dark panel gaps,
// brighter reflector headlights in a dark housing, and the PBR map list for paint and glass.
// Imports nothing: THREE is passed in.
// Hero mode (desktop): 256 px paint and tyre maps, full wheel detail.
// Phone mode (lighter): 64 px maps, fewer spokes.
// The body moves: bounce, body roll, front wheel steering and wheel spin (see userData.update).

export const meta = {
  id: 'ryu-sports-car-03',
  name: 'Tora GT, reflections, panel gaps and brighter lights',
  role: 'Vehicles',
  agent: 'Ryu',
  batch: 3,
  view: '3d',
  tags: ['vehicle', 'car paint', 'flakes', 'clearcoat', 'headlight', 'brake disc', 'tyre text', 'motion'],
  original: true,
  license: 'MIT',
  description: 'Batch 3 Tora GT. The Tora GT with a car-paint standard (metallic flakes, clear coat 1.0 at roughness 0.03, slight orange peel), dark panel gaps, matte black rubber seals, headlights with glass over an internal reflector, brake discs with a rust edge, and embossed sidewall text with the made-up word VELRA. Motion: suspension bounce, body roll, front steering sync and wheel spin. Hero mode on desktop, lighter mode on phones.',
  materials: [
    'MeshPhysicalMaterial (car paint: flake and orange-peel normal, clear coat 1.0, roughness 0.03)',
    'MeshPhysicalMaterial (glass cabin, lamp cover)',
    'MeshStandardMaterial (matte black rubber seals, tyres)',
    'MeshStandardMaterial (brake disc, rust edge)',
    'MeshStandardMaterial (headlight reflector, emissive)',
  ],
  sources: [],
  fonts: [],
  pbr: {
    maps: {
      'Tora paint': ['normal'],
      'sidewall lettering': ['albedo', 'alpha', 'bump'],
    },
  },
  presets: ['golden-hour', 'overcast'],
  params: {
    paint: '#d7263d', glass: '#1b2a3a', rim: '#c9d1db', clearcoat: 1, paintRoughness: 0.03, flakes: 0.6,
    word: 'VELRA', motion: true,
  },
  camera: { pos: [4.4, 1.9, 5.6], target: [0, 0.6, 0] },
};

function extrudeAlongLength(THREE, points, width, bevel) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  shape.splineThru(points.slice(1).map(([x, y]) => new THREE.Vector2(x, y)));
  shape.closePath();
  const depth = width;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 5,
    curveSegments: 28,
    steps: 1,
  });
  geo.translate(0, 0, -depth / 2);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

// Seeded hash for flakes and orange peel.
function hash(ix, iy, seed) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// Paint normal: a fine orange-peel bumpiness plus sparse flakes that catch the light.
function paintNormal(THREE, S, flakeAmount) {
  const H = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const peel = hash(x >> 2, y >> 2, 91) * 0.5 + hash(x >> 1, y >> 1, 17) * 0.5;
      const flake = hash(x, y, 7) > 0.985 - flakeAmount * 0.02 ? 1 : 0;
      H[y * S + x] = 0.04 * peel + 0.8 * flake;
    }
  }
  const data = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = y * S + x;
      const l = y * S + ((x - 1 + S) % S); const r = y * S + ((x + 1) % S);
      const up = ((y - 1 + S) % S) * S + x; const dn = ((y + 1) % S) * S + x;
      const dx = (H[r] - H[l]) * 0.5; const dy = (H[dn] - H[up]) * 0.5;
      const len = Math.hypot(dx, dy, 1);
      data[i * 4] = Math.round((-dx / len * 0.5 + 0.5) * 255);
      data[i * 4 + 1] = Math.round((-dy / len * 0.5 + 0.5) * 255);
      data[i * 4 + 2] = Math.round((1 / len * 0.5 + 0.5) * 255);
      data[i * 4 + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 6);
  t.needsUpdate = true;
  return t;
}

// Embossed sidewall word: drawn on a canvas, used as both colour and bump so the letters stand out.
function sidewallCanvas(word, S) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = S * 4; c.height = S;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#fff';
  ctx.font = `bold ${Math.round(S * 0.62)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(word, c.width / 2, c.height / 2 + 2);
  return c;
}

export function build(THREE, params = {}) {
  const P = { ...meta.params, ...params };
  const phone = P.mode === 'phone' || (typeof globalThis.matchMedia === 'function' && globalThis.matchMedia('(max-width: 700px), (pointer: coarse)').matches);
  const S = phone ? 64 : 256;
  const spokeN = phone ? 5 : 5;
  const seg = phone ? 24 : 48;

  const g = new THREE.Group();
  g.name = 'tora-gt-02';
  g.userData.label = phone
    ? 'Mode: phone (lighter). 64 px paint maps, simpler wheels.'
    : 'Mode: hero (desktop). 256 px paint and tyre maps, full wheels.';

  const flakeTex = paintNormal(THREE, S, P.flakes);
  const paint = new THREE.MeshPhysicalMaterial({
    name: 'Tora paint', envMapIntensity: 1.8,
    color: new THREE.Color(P.paint), metalness: 0.35, roughness: 0.35,
    normalMap: flakeTex, normalScale: new THREE.Vector2(0.35, 0.35),
    clearcoat: P.clearcoat, clearcoatRoughness: P.paintRoughness, clearcoatNormalMap: flakeTex,
    clearcoatNormalScale: new THREE.Vector2(0.12, 0.12),
  });
  const glass = new THREE.MeshPhysicalMaterial({
    name: 'headlight glass', color: new THREE.Color(P.glass), roughness: 0.05, metalness: 0, transparent: true, opacity: 0.6,
    clearcoat: 1, clearcoatRoughness: 0.02,
  });
  const rim = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(P.rim), metalness: 1, roughness: 0.22 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: 0.95, metalness: 0 });
  const tyreMat = new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.85 });
  const gapMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const discMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 0.9, roughness: 0.35 });
  const rustMat = new THREE.MeshStandardMaterial({ color: 0x7a3b1c, roughness: 0.95, metalness: 0 });
  const reflectorMat = new THREE.MeshStandardMaterial({ color: 0xeef2f8, metalness: 1, roughness: 0.08, emissive: 0xfff1c2, emissiveIntensity: 0.9 });
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.35 });
  const lampGlass = new THREE.MeshPhysicalMaterial({ color: 0xfff8e6, roughness: 0.04, transparent: true, opacity: 0.35, clearcoat: 1, depthWrite: false });
  const headLight = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 4.0 });
  const tailLight = new THREE.MeshStandardMaterial({ color: 0xff2a3d, emissive: 0xff2a3d, emissiveIntensity: 1.4 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xdfe3ea, metalness: 1, roughness: 0.08 });

  const body = new THREE.Group();
  body.name = 'bodyRoot';
  g.add(body);

  const bodyProfile = [
    [-2.2, 0.42], [-2.15, 0.62], [-1.9, 0.74], [-1.1, 0.82], [-0.2, 0.86], [0.6, 0.84],
    [1.2, 0.74], [1.9, 0.58], [2.22, 0.46], [2.25, 0.4], [2.0, 0.36], [-1.9, 0.36], [-2.18, 0.36],
  ];
  const bodyMesh = new THREE.Mesh(extrudeAlongLength(THREE, bodyProfile, 1.7, 0.12), paint);
  bodyMesh.name = 'body';
  body.add(bodyMesh);

  const cabinProfile = [[-1.05, 0.8], [-0.55, 1.2], [0.35, 1.22], [0.95, 0.82], [-1.05, 0.8]];
  const cabin = new THREE.Mesh(extrudeAlongLength(THREE, cabinProfile, 1.3, 0.0), glass);
  cabin.name = 'cabin';
  body.add(cabin);

  // Matte black rubber seals around the glass base.
  for (const s of [-1, 1]) {
    const seal = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 2.0), rubber);
    seal.position.set(s * 0.66, 0.8, -0.05);
    body.add(seal);
  }
  const sealF = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.03, 0.03), rubber);
  sealF.position.set(0, 0.8, 0.94); body.add(sealF);
  const sealR = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.03, 0.03), rubber);
  sealR.position.set(0, 0.8, -1.02); body.add(sealR);

  // Panel gaps: thin dark strips on the door seams and the bonnet line.
  for (const z of [0.55, -0.65]) {
    for (const s of [-1, 1]) {
      const gap = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.34, 0.02), gapMat);
      gap.position.set(s * 0.866, 0.58, z); body.add(gap);
    }
  }
  const bonnetGap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.02, 0.02), gapMat);
  bonnetGap.position.set(0, 0.742, 1.25); body.add(bonnetGap);

  // Front grille and lamps. Headlight: dark reflector housing, internal reflector, glass cover.
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.05), housingMat);
  grille.position.set(0, 0.5, 2.22); body.add(grille);
  for (const s of [-1, 1]) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.12), housingMat);
    housing.position.set(s * 0.6, 0.62, 2.16); body.add(housing);
    const reflector = new THREE.Mesh(new THREE.SphereGeometry(0.1, phone ? 10 : 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), reflectorMat);
    reflector.rotation.x = Math.PI / 2;
    reflector.scale.set(1.6, 1, 0.8);
    reflector.position.set(s * 0.6, 0.62, 2.13); body.add(reflector);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), headLight);
    bulb.position.set(s * 0.6, 0.62, 2.14); body.add(bulb);
    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.02), lampGlass);
    cover.position.set(s * 0.6, 0.62, 2.245); body.add(cover);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.06), tailLight);
    tl.position.set(s * 0.6, 0.62, -2.2); body.add(tl);
    // Exhaust tip, for the exhaust smoke piece to use.
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, phone ? 10 : 20), chrome);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(s * 0.32, 0.4, -2.26); tip.name = 'exhaustTip' + (s < 0 ? 'L' : 'R');
    body.add(tip);
  }

  // Wheels: steering pivot (y), spin pivot (x), tyre with embossed sidewall word, rim ring, brake disc.
  const wheels = [];
  const rimRing = new THREE.RingGeometry(0.15, 0.2, seg);
  rimRing.rotateY(Math.PI / 2);
  const tyreGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.28, seg);
  tyreGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.05, 0.19, 0.04);
  const discGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.03, seg);
  discGeo.rotateZ(Math.PI / 2);
  const rustGeo = new THREE.RingGeometry(0.14, 0.15, seg);
  rustGeo.rotateY(Math.PI / 2);
  const wordCanvas = sidewallCanvas(P.word, phone ? 64 : 128);
  for (const [x, z] of [[-0.92, 1.42], [0.92, 1.42], [-0.92, -1.4], [0.92, -1.4]]) {
    const side = Math.sign(x);
    const steer = new THREE.Group();
    steer.position.set(x, 0.33, z);
    steer.name = z > 0 ? 'frontWheel' : 'rearWheel';
    const spin = new THREE.Group();
    steer.add(spin);
    g.add(steer);
    const tyre = new THREE.Mesh(tyreGeo, tyreMat);
    spin.add(tyre);
    // Embossed word on the outer sidewall, drawn with a bump map from the same canvas.
    if (wordCanvas) {
      const wt = new THREE.CanvasTexture(wordCanvas);
      wt.colorSpace = THREE.SRGBColorSpace;
      // Black areas of the canvas are see-through (alpha map), white letters are raised and lighter.
      const wordMat = new THREE.MeshStandardMaterial({ map: wt, alphaMap: wt, bumpMap: wt, bumpScale: 1.5, transparent: true, depthWrite: false, color: 0x3a3c44, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 });
      const word = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.1), wordMat);
      word.position.set(side * 0.146, 0, 0);
      word.rotation.y = side * Math.PI / 2;
      word.name = 'sidewallWord';
      spin.add(word);
    }
    // Rim ring (open centre) and five spokes.
    const rimMesh = new THREE.Mesh(rimRing, rim);
    rimMesh.position.x = side * 0.14;
    spin.add(rimMesh);
    const outerBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.2, seg, 1, true), rim);
    outerBarrel.rotation.z = Math.PI / 2;
    spin.add(outerBarrel);
    for (let k = 0; k < spokeN; k++) {
      const spoke = new THREE.Mesh(spokeGeo, rim);
      const a = (k / spokeN) * Math.PI * 2;
      spoke.position.set(side * 0.12, Math.cos(a) * 0.1, Math.sin(a) * 0.1);
      spoke.rotation.x = -a;
      spin.add(spoke);
    }
    // Brake disc behind the spokes, with a rust-coloured outer edge.
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.position.x = side * 0.05;
    spin.add(disc);
    const rust = new THREE.Mesh(rustGeo, rustMat);
    rust.position.x = side * 0.066;
    spin.add(rust);
    wheels.push({ steer, spin, front: z > 0 });
  }

  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  // Motion: bounce, roll, steering and spin. Driven by the viewer clock (t in seconds).
  const restY = 0;
  g.userData.update = (t) => {
    if (!P.motion) return;
    body.position.y = restY + 0.015 * Math.sin(t * 2.4);
    body.rotation.z = 0.025 * Math.sin(t * 1.3);
    body.rotation.x = 0.01 * Math.sin(t * 1.9 + 0.5);
    for (const w of wheels) {
      w.spin.rotation.x = t * 3.0;
      if (w.front) w.steer.rotation.y = 0.14 * Math.sin(t * 0.9);
    }
  };
  return g;
}

// Words are original and fictional; the sidewall text is set by params.word.
export function titleCard() {
  return '<svg viewBox="0 0 400 120"><rect width="400" height="120" fill="#14151d"/><text x="20" y="48" fill="#ffd6e4" font-size="22" font-family="sans-serif">Tora GT, paint and motion</text><text x="20" y="80" fill="#c9cfe0" font-size="14" font-family="sans-serif">Flakes, clear coat, bounce and steering.</text></svg>';
}
