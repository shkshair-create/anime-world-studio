// Yuki props, batch 4: katana, backpack, full-face motorbike helmet, vending machine. Original code, MIT.
// Imports nothing: THREE is passed in. Built from lofts, lathes, extrusions and small boxes.
// Declared maps are only the ones built here: a weave normal (backpack fabric), a wrap normal (katana cord)
// and a smudge roughness map on the vending machine display glass.
// Hero mode (desktop) uses more segments and 128 px maps. Phone mode (lighter) uses fewer.

export const meta = {
  id: 'yuki-props-04',
  name: 'Yuki props: katana, backpack, helmet and vending machine',
  role: 'Environment',
  agent: 'Yuki',
  batch: 4,
  view: '3d',
  tags: ['props', 'katana', 'backpack', 'motorbike helmet', 'vending machine', 'objects'],
  original: true,
  license: 'MIT',
  description: 'Four original props on a plain floor. A katana on two wooden cradles, with a curved extruded blade, a guard, a handle wrapped in a diamond cord pattern and a pommel. A dark green backpack with a front pocket, a zip, a top handle and side webbing. A matte full-face motorbike helmet with a tinted visor, a chin bar and vents. A vending machine with a glass display window, four rows of cans, a lit top sign and a selection panel with an emissive screen. Hero mode on desktop, lighter mode on phones. No bicycle in this batch.',
  materials: [
    'MeshStandardMaterial (katana blade, guard, cord-wrapped handle, wood cradles)',
    'MeshStandardMaterial (backpack fabric with weave normal, webbing, zip)',
    'MeshPhysicalMaterial (helmet shell with clear coat, tinted visor)',
    'MeshPhysicalMaterial (vending display glass with smudge map, cabinet, emissive sign and screen)',
  ],
  sources: [],
  fonts: [],
  pbr: {
    normalStrength: 0.8,
    maps: {
      'backpack fabric': ['normal'],
      'wrap cord': ['normal'],
      'display glass': ['fingerprints'],
    },
  },
  presets: ['golden-hour', 'neon-night'],
  params: { mode: 'hero', seed: 11 },
  camera: { pos: [0.5, 1.5, 3.8], target: [0.35, 0.75, 0.1] },
};

const TAU = Math.PI * 2;

// Superellipse loft: rings of { z, hw, yc, hh } stacked along z. The winding gives outward normals.
function loft(THREE, rings, seg, n) {
  const pos = [];
  for (const r of rings) {
    for (let j = 0; j <= seg; j++) {
      const th = (TAU * j) / seg;
      const c = Math.cos(th);
      const s = Math.sin(th);
      pos.push(
        r.hw * Math.sign(c) * Math.pow(Math.abs(c), 2 / n),
        r.yc + r.hh * Math.sign(s) * Math.pow(Math.abs(s), 2 / n),
        r.z,
      );
    }
  }
  const idx = [];
  const row = seg + 1;
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < seg; j++) {
      const a = i * row + j;
      const b = (i + 1) * row + j;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Height field to normal map. fn(u, v) returns a height for u, v in [0, 1). Tiles seamlessly.
function heightNormal(THREE, S, fn, rx, ry, strength) {
  const h = new Float32Array(S * S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) h[j * S + i] = fn(i / S, j / S);
  const N = new Uint8ClampedArray(S * S * 4);
  const at = (i, j) => h[((j + S) % S) * S + ((i + S) % S)];
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const dx = (at(i - 1, j) - at(i + 1, j)) * strength;
      const dy = (at(i, j - 1) - at(i, j + 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const k = (j * S + i) * 4;
      N[k] = ((dx / len) * 0.5 + 0.5) * 255;
      N[k + 1] = ((dy / len) * 0.5 + 0.5) * 255;
      N[k + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      N[k + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(N, S, S);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  return t;
}

// Smudge map for the display glass: swirled fingerprint bands in the green channel (a roughness multiplier).
function smudgeMap(THREE, S, seed) {
  const D = new Uint8ClampedArray(S * S * 4);
  const cx = ((seed * 0.618) % 1);
  const cy = ((seed * 0.382) % 1);
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const dx = i / S - cx;
      const dy = j / S - cy;
      const ang = Math.atan2(dy, dx);
      const rad = Math.hypot(dx, dy);
      const swirl = Math.sin(rad * 120 + ang * 3) * 0.5 + 0.5;
      const g = 0.6 + 0.4 * swirl * Math.exp(-rad * 2.2);
      const k = (j * S + i) * 4;
      D[k] = 255;
      D[k + 1] = Math.round(g * 255);
      D[k + 2] = 255;
      D[k + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(D, S, S);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

// Rounded rectangle path (used for the cabinet outline and the display window hole).
function roundRect(s, x0, y0, w, h, r) {
  s.moveTo(x0 + r, y0);
  s.lineTo(x0 + w - r, y0);
  s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r);
  s.lineTo(x0 + w, y0 + h - r);
  s.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
  s.lineTo(x0 + r, y0 + h);
  s.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r);
  s.lineTo(x0, y0 + r);
  s.quadraticCurveTo(x0, y0, x0 + r, y0);
  return s;
}

export function build(THREE, params = {}) {
  const P = { ...meta.params, ...params };
  const phone = P.mode === 'phone' || (typeof globalThis.matchMedia === 'function' && globalThis.matchMedia('(max-width: 700px), (pointer: coarse)').matches);
  const seg = phone ? 18 : 40;
  const S = phone ? 64 : 128;

  const root = new THREE.Group();
  root.name = meta.id;
  root.userData.label = phone
    ? 'Mode: phone (lighter). Fewer segments and 64 px maps.'
    : 'Mode: hero (desktop). 128 px weave and wrap maps, 40 segments.';

  const add = (parent, geom, mat, pos = [0, 0, 0], rot = [0, 0, 0]) => {
    const m = new THREE.Mesh(geom, mat);
    m.position.set(pos[0], pos[1], pos[2]);
    m.rotation.set(rot[0], rot[1], rot[2]);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // Maps.
  const weave = heightNormal(THREE, S, (u, v) => 0.5 + 0.25 * Math.sin(TAU * 24 * u) + 0.25 * Math.sin(TAU * 24 * v), 2, 2, 8);
  const wrap = heightNormal(THREE, S, (u, v) => 0.5 + 0.25 * (Math.sin(TAU * 3 * (u + v)) + Math.sin(TAU * 3 * (u - v))), 3, 14, 8);
  const smudge = smudgeMap(THREE, S, P.seed);

  // Materials. Names are the ones the batch checks use.
  const mBlade = new THREE.MeshStandardMaterial({ color: '#d7dade', roughness: 0.22, metalness: 0.9 });
  mBlade.name = 'blade';
  const mTsuba = new THREE.MeshStandardMaterial({ color: '#2a2a2e', roughness: 0.5, metalness: 0.2 });
  mTsuba.name = 'tsuba';
  const mWrap = new THREE.MeshStandardMaterial({ color: '#1d3f6e', roughness: 0.6, normalMap: wrap, normalScale: new THREE.Vector2(0.8, 0.8) });
  mWrap.name = 'wrap cord';
  const mWood = new THREE.MeshStandardMaterial({ color: '#6b4a2c', roughness: 0.7 });
  mWood.name = 'wood';
  const mFabric = new THREE.MeshStandardMaterial({ color: '#2d4a3e', roughness: 0.85, normalMap: weave, normalScale: new THREE.Vector2(0.8, 0.8) });
  mFabric.name = 'backpack fabric';
  const mWebbing = new THREE.MeshStandardMaterial({ color: '#1d1f22', roughness: 0.8 });
  mWebbing.name = 'webbing';
  const mZip = new THREE.MeshStandardMaterial({ color: '#9aa0a6', roughness: 0.4, metalness: 0.6 });
  mZip.name = 'zip';
  const mShell = new THREE.MeshPhysicalMaterial({ color: '#1f2a3a', roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.1, side: THREE.DoubleSide });
  mShell.name = 'helmet shell';
  const mVisor = new THREE.MeshPhysicalMaterial({ color: '#0e1418', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
  mVisor.name = 'visor';
  const mPlinth = new THREE.MeshStandardMaterial({ color: '#2b2e33', roughness: 0.7 });
  mPlinth.name = 'plinth';
  const mCabinet = new THREE.MeshStandardMaterial({ color: '#e4e7eb', roughness: 0.45 });
  mCabinet.name = 'cabinet';
  const mDark = new THREE.MeshStandardMaterial({ color: '#1b1f26', roughness: 0.6 });
  mDark.name = 'panel';
  const mBack = new THREE.MeshStandardMaterial({ color: '#22262e', roughness: 0.8 });
  mBack.name = 'back panel';
  const mShelf = new THREE.MeshStandardMaterial({ color: '#c8ccd2', roughness: 0.6 });
  mShelf.name = 'shelf';
  const mGlass = new THREE.MeshPhysicalMaterial({ color: '#c9e3ef', roughness: 0.08, roughnessMap: smudge, clearcoat: 1, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false });
  mGlass.name = 'display glass';
  const mLight = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff3cf', emissiveIntensity: 0.9 });
  mLight.name = 'interior light';
  const mSign = new THREE.MeshStandardMaterial({ color: '#ffb347', emissive: '#ffb347', emissiveIntensity: 0.6 });
  mSign.name = 'top sign';
  const mScreen = new THREE.MeshStandardMaterial({ color: '#7fe7ff', emissive: '#7fe7ff', emissiveIntensity: 0.9 });
  mScreen.name = 'screen';
  const mButton = new THREE.MeshStandardMaterial({ color: '#e8e8e8', roughness: 0.4 });
  mButton.name = 'button';
  const canColours = ['#d9493f', '#2f7fbf', '#f2b531', '#5aa55b'];
  const mCans = canColours.map((c, i) => {
    const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.3 });
    m.name = ['can red', 'can blue', 'can yellow', 'can green'][i];
    return m;
  });
  const mFloor = new THREE.MeshStandardMaterial({ color: '#8a8f96', roughness: 0.9 });
  mFloor.name = 'floor';

  // Floor.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), mFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // Katana. Built along +x with the blade in its own plane, then laid flat in a wrapper.
  const katanaWrap = new THREE.Group();
  katanaWrap.position.set(-0.3, 0.21, 0.6);
  katanaWrap.rotation.y = -0.35;
  root.add(katanaWrap);
  const katana = new THREE.Group();
  katana.rotation.x = -Math.PI / 2;
  katanaWrap.add(katana);

  const L = 0.72;
  const N = phone ? 18 : 36;
  const sag = (t) => 0.03 * t * t;
  const tipK = (t) => 1 - Math.pow(t, 6);
  const top = (t) => sag(t) + 0.03 * (1 - 0.35 * t) * tipK(t);
  const bot = (t) => sag(t) - 0.004 * tipK(t) - 0.0005;
  const bs = new THREE.Shape();
  bs.moveTo(0, bot(0));
  for (let k = 1; k <= N; k++) {
    const t = k / N;
    bs.lineTo(L * t, bot(t));
  }
  for (let k = N; k >= 0; k--) {
    const t = k / N;
    bs.lineTo(L * t, top(t));
  }
  bs.closePath();
  const bladeG = new THREE.ExtrudeGeometry(bs, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.0012, bevelSegments: 2, curveSegments: 4 });
  bladeG.translate(0, 0, -0.002);
  add(katana, bladeG, mBlade, [0, 0.014, 0]);

  // Guard: a round plate with a slot for the tang, perpendicular to the blade.
  const ts = new THREE.Shape();
  ts.absellipse(0, 0, 0.04, 0.04, 0, TAU, false, 0);
  const slot = new THREE.Path();
  slot.moveTo(-0.0065, -0.02);
  slot.lineTo(0.0065, -0.02);
  slot.lineTo(0.0065, 0.02);
  slot.lineTo(-0.0065, 0.02);
  slot.closePath();
  ts.holes.push(slot);
  const tsubaG = new THREE.ExtrudeGeometry(ts, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0015, bevelSegments: 2, curveSegments: phone ? 16 : 32 });
  tsubaG.translate(0, 0, -0.003);
  add(katana, tsubaG, mTsuba, [-0.004, 0.014, 0], [0, Math.PI / 2, 0]);

  // Handle: a tapered cylinder with the diamond cord pattern, and a pommel.
  const handleG = new THREE.CylinderGeometry(0.0135, 0.0145, 0.255, phone ? 16 : 28, 1);
  add(katana, handleG, mWrap, [-0.1325, 0.014, 0], [0, 0, Math.PI / 2]);
  add(katana, new THREE.SphereGeometry(0.016, 16, 12), mTsuba, [-0.268, 0.014, 0]).scale.set(1, 0.9, 0.9);

  // Wooden cradles under the handle and the blade.
  for (const x of [-0.42, 0.25]) {
    add(root, new THREE.BoxGeometry(0.08, 0.19, 0.14), mWood, [x, 0.095, 0.6]);
  }

  // Backpack: a superellipse body stacked along z, a front pocket, a zip, a top handle and side webbing.
  const bagRings = [];
  const M = phone ? 14 : 22;
  for (let i = 0; i <= M; i++) {
    const t = i / M;
    const f = Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.3);
    bagRings.push({ z: -0.12 + 0.24 * t, hw: 0.17 * f + 0.001, yc: 0, hh: 0.24 * f + 0.001 });
  }
  const bag = new THREE.Group();
  bag.position.set(0.0, 0.24, 0.2);
  root.add(bag);
  add(bag, loft(THREE, bagRings, seg, 3.4), mFabric);

  const pocketRings = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const f = Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.3);
    pocketRings.push({ z: 0.1 + 0.1 * t, hw: 0.12 * f + 0.001, yc: -0.07, hh: 0.12 * f + 0.001 });
  }
  add(bag, loft(THREE, pocketRings, seg, 3.4), mFabric);

  const zipPts = [];
  for (let k = 0; k <= 8; k++) zipPts.push(new THREE.Vector3(-0.11 + (0.22 * k) / 8, 0.05, 0.2));
  add(bag, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(zipPts), 24, 0.003, 4, false), mZip);

  add(bag, new THREE.TorusGeometry(0.05, 0.009, 8, phone ? 12 : 20, Math.PI), mWebbing, [0, 0.24, 0]);

  for (const s of [-1, 1]) {
    const pts = [
      new THREE.Vector3(0.15 * s, 0.24, 0.1),
      new THREE.Vector3(0.185 * s, 0.0, 0.06),
      new THREE.Vector3(0.18 * s, -0.2, 0.02),
    ];
    add(bag, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.009, 6, false), mWebbing);
  }

  // Motorbike full-face helmet: a lathe shell (points bottom to top), a chin bar, a tinted visor arc and vents.
  const helmet = new THREE.Group();
  helmet.position.set(0.45, 0.22, 0.25);
  helmet.scale.set(0.95, 1.0, 1.08);
  root.add(helmet);
  const shellPts = [
    [0.0, -0.18], [0.09, -0.17], [0.13, -0.13], [0.152, -0.07], [0.158, 0.0],
    [0.15, 0.07], [0.125, 0.13], [0.07, 0.16], [0.0, 0.165],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  add(helmet, new THREE.LatheGeometry(shellPts, seg), mShell);
  const visorPts = [
    [0.161, -0.03], [0.163, -0.01], [0.166, 0.03], [0.161, 0.075],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  add(helmet, new THREE.LatheGeometry(visorPts, seg, -0.75, 1.5), mVisor);
  add(helmet, new THREE.SphereGeometry(0.1, phone ? 14 : 24, phone ? 10 : 16), mShell, [0, -0.095, 0.085]).scale.set(1.15, 0.85, 1.0);
  for (const x of [-0.03, 0, 0.03]) {
    add(helmet, new THREE.BoxGeometry(0.03, 0.012, 0.01), mDark, [x, -0.07, 0.18]);
  }
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.04, phone ? 20 : 40), mPlinth);
  plinth.position.set(0.45, 0.02, 0.25);
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  root.add(plinth);

  // Vending machine: a cabinet extruded from a rounded outline with a window hole in the front.
  // Cans sit on four shelves inside the hole; the display glass covers it.
  const vend = new THREE.Group();
  vend.position.set(1.25, 0, -0.35);
  vend.rotation.y = -0.15;
  root.add(vend);
  const cab = new THREE.Shape();
  roundRect(cab, -0.4, 0, 0.8, 1.85, 0.05);
  const win = new THREE.Path();
  roundRect(win, -0.3, 0.35, 0.42, 1.3, 0.02);
  cab.holes.push(win);
  const cabG = new THREE.ExtrudeGeometry(cab, { depth: 0.75, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: phone ? 4 : 8 });
  cabG.translate(0, 0, -0.375);
  add(vend, cabG, mCabinet);
  add(vend, new THREE.BoxGeometry(0.42, 1.3, 0.02), mBack, [-0.09, 1.0, -0.33]);
  for (let k = 0; k < 4; k++) {
    const y = 0.42 + k * 0.3;
    add(vend, new THREE.BoxGeometry(0.42, 0.015, 0.6), mShelf, [-0.09, y, 0.0]);
    for (let j = 0; j < 5; j++) {
      for (let row = 0; row < 2; row++) {
        if ((j * 3 + k * 5 + row) % 7 === 0) continue;
        const can = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.11, phone ? 10 : 16), mCans[(j + k + row) % 4]);
        can.position.set(-0.25 + j * 0.085, y + 0.07, row === 0 ? -0.12 : 0.08);
        can.castShadow = true;
        vend.add(can);
      }
    }
  }
  add(vend, new THREE.BoxGeometry(0.4, 0.02, 0.5), mLight, [-0.09, 1.62, 0.0]);
  add(vend, new THREE.PlaneGeometry(0.42, 1.3), mGlass, [-0.09, 1.0, 0.37]);
  add(vend, new THREE.BoxGeometry(0.7, 0.12, 0.02), mSign, [0, 1.76, 0.39]);
  add(vend, new THREE.BoxGeometry(0.16, 1.3, 0.02), mDark, [0.26, 1.0, 0.395]);
  for (let c = 0; c < 3; c++) {
    for (let r = 0; r < 4; r++) {
      add(vend, new THREE.CylinderGeometry(0.014, 0.014, 0.012, phone ? 8 : 14), mButton, [0.21 + c * 0.05, 0.85 - r * 0.07, 0.41], [Math.PI / 2, 0, 0]);
    }
  }
  const screen = add(vend, new THREE.BoxGeometry(0.12, 0.06, 0.01), mScreen, [0.26, 1.55, 0.41]);
  add(vend, new THREE.BoxGeometry(0.03, 0.01, 0.01), mDark, [0.26, 1.42, 0.41]);
  add(vend, new THREE.BoxGeometry(0.14, 0.12, 0.02), mDark, [0.26, 0.22, 0.4]);
  add(vend, new THREE.BoxGeometry(0.82, 0.04, 0.77), mDark, [0, 0.02, 0]);

  root.userData.update = (t) => {
    mScreen.emissiveIntensity = 0.9 + 0.1 * Math.sin(t * 3);
    screen.visible = true;
  };

  return root;
}
