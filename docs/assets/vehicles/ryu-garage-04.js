// Ryu garage: Tora GT (upgraded sports car) and Nami City (new hatchback), batch 4. Original code, MIT.
// Imports nothing: THREE is passed in. Both bodies are lofted superellipse sections along the length.
// The greenhouse is a glass shell with a paint roof band on top; the interior (seats, dash, wheel) sits inside it.
// Wheels: lathe tyres with tread grooves, an open five-spoke rim, a drilled brake disc, a red caliper and a hub.
// Panel gaps are dark tubes on the body side. Headlights and taillights are lens-shaped extrusions.
// Hero mode (desktop) uses 40 body stations and 48 segments per ring. Phone mode uses fewer.
// Declared maps are only the ones built here: a paint flake normal (body colour) and a smudge map on the glass.

export const meta = {
  id: 'ryu-garage-04',
  name: 'Ryu garage: Tora GT upgrade and Nami City hatch',
  role: 'Vehicles',
  agent: 'Ryu',
  batch: 4,
  view: '3d',
  tags: ['vehicle', 'sports car', 'hatchback', 'wheels', 'brake disc', 'glass', 'interior', 'panel gaps', 'lights'],
  original: true,
  license: 'MIT',
  description: 'Two original cars in one garage. The Tora GT is a low sports coupe in red with a smooth lofted body, a glass cabin with a paint roof band, seats and a steering wheel inside, panel gap lines, lens headlights and taillights, a front grille, side mirrors, and wheels with tread, rims, drilled brake discs and red calipers. The Nami City is a teal hatchback with a taller greenhouse, rear glass, a rear bench and the same wheel and light parts. Set the show parameter to tora, nami or both. Hero mode on desktop, lighter mode on phones.',
  materials: [
    'MeshPhysicalMaterial (body colour, clear coat, paint flake normal map)',
    'MeshPhysicalMaterial (window glass, transparent, smudge map on roughness)',
    'MeshPhysicalMaterial (headlight lens and taillight lens, emissive)',
    'MeshStandardMaterial (tyre rubber, alloy rim, brake disc, caliper, seat leather, dash, grille, panel gap, garage floor)',
  ],
  sources: [],
  fonts: [],
  pbr: {
    normalStrength: 0.8,
    maps: {
      'body colour': ['normal'],
      'window glass': ['fingerprints'],
    },
  },
  presets: ['golden-hour', 'overcast'],
  params: { mode: 'hero', show: 'both', toraPaint: '#c8202c', namiPaint: '#2f8f86', seed: 9 },
  camera: { pos: [3.4, 1.6, 6.4], target: [0, 0.5, 0] },
};

const TAU = Math.PI * 2;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth interpolation through [t, value] control points (t ascending).
function table(points, t) {
  if (t <= points[0][0]) return points[0][1];
  for (let i = 0; i < points.length - 1; i++) {
    const [t0, v0] = points[i];
    const [t1, v1] = points[i + 1];
    if (t <= t1) {
      const u = (t - t0) / (t1 - t0);
      const s = u * u * (3 - 2 * u);
      return v0 + (v1 - v0) * s;
    }
  }
  return points[points.length - 1][1];
}

// Lofted superellipse: rings of { z, hw, yc, hh } around an arc. The winding gives outward normals.
function loft(THREE, rings, seg, a0, a1, n) {
  const pos = [];
  for (const r of rings) {
    for (let j = 0; j <= seg; j++) {
      const th = a0 + (a1 - a0) * (j / seg);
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

// Paint flakes: a fine noise height field turned into a normal map.
function flakeNormal(THREE, S, seed) {
  const r = rng(seed);
  const G = 64;
  const grid = new Float32Array(G * G);
  for (let i = 0; i < grid.length; i++) grid[i] = r();
  const H = new Float32Array(S * S);
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      H[j * S + i] = grid[((j * G / S) | 0) * G + ((i * G / S) | 0)] * 0.6;
    }
  }
  const N = new Uint8ClampedArray(S * S * 4);
  const hAt = (i, j) => H[((j + S) % S) * S + ((i + S) % S)];
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const dx = (hAt(i - 1, j) - hAt(i + 1, j)) * 2.0;
      const dy = (hAt(i, j - 1) - hAt(i, j + 1)) * 2.0;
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
  t.needsUpdate = true;
  return t;
}

// Fingerprint smudges on the glass: swirled bands in the green channel (used as a roughness multiplier).
function smudgeMap(THREE, S, seed) {
  const r = rng(seed);
  const D = new Uint8ClampedArray(S * S * 4);
  const cx = r();
  const cy = r();
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const u = i / S;
      const v = j / S;
      const dx = u - cx;
      const dy = v - cy;
      const ang = Math.atan2(dy, dx);
      const rad = Math.hypot(dx, dy);
      const swirl = Math.sin(rad * 140 + ang * 3) * 0.5 + 0.5;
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

// Lens shape for headlights and taillights, extruded with a small bevel.
function lensGeometry(THREE, w, h) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.quadraticCurveTo(0, h, w / 2, 0);
  s.quadraticCurveTo(0, -h * 0.5, -w / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 3, curveSegments: 16 });
  return g;
}

// Tyre: a lathe profile with tread grooves, turned so its axis runs along z.
function tyreGeometry(THREE, R, seg) {
  const k = R / 0.345;
  const prof = [
    [0.2 * k, -0.085], [0.245 * k, -0.1], [0.3 * k, -0.1], [0.33 * k, -0.095], [0.345 * k, -0.08],
    [0.35 * k, 0], [0.345 * k, 0.08], [0.33 * k, 0.095], [0.3 * k, 0.1], [0.245 * k, 0.1], [0.2 * k, 0.085],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(prof, seg);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.3 * k) {
      const th = Math.atan2(z, x);
      const band = Math.max(0, 1 - Math.abs(y) / 0.07);
      const d = 0.006 * k * Math.sin(th * 36) * band + 0.002 * k * Math.sin(th * 90 + y * 40) * band;
      const f = (r + d) / r;
      p.setX(i, x * f);
      p.setZ(i, z * f);
    }
  }
  g.rotateX(Math.PI / 2);
  g.computeVertexNormals();
  return g;
}

export function build(THREE, params = {}) {
  const P = { ...meta.params, ...params };
  const phone = P.mode === 'phone' || (typeof globalThis.matchMedia === 'function' && globalThis.matchMedia('(max-width: 700px), (pointer: coarse)').matches);
  const seg = phone ? 32 : 56;
  const stations = phone ? 26 : 44;
  const mapS = phone ? 64 : 256;

  const root = new THREE.Group();
  root.name = meta.id;
  root.userData.label = phone
    ? 'Mode: phone (lighter). Fewer rings and a 64 px paint map.'
    : 'Mode: hero (desktop). 256 px paint and glass maps, 56 segments per ring.';

  // Shared materials.
  const flake = flakeNormal(THREE, mapS, P.seed + 1);
  const smudge = smudgeMap(THREE, mapS, P.seed + 2);
  const mTyre = new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.82, side: THREE.DoubleSide });
  mTyre.name = 'tyre rubber';
  const mRim = new THREE.MeshStandardMaterial({ color: '#b9bec6', roughness: 0.32, metalness: 0.7, side: THREE.DoubleSide });
  mRim.name = 'alloy rim';
  const mDisc = new THREE.MeshStandardMaterial({ color: '#7d828a', roughness: 0.45, metalness: 0.5 });
  mDisc.name = 'brake disc';
  const mCaliper = new THREE.MeshStandardMaterial({ color: '#c81e1e', roughness: 0.4 });
  mCaliper.name = 'caliper';
  const mHub = new THREE.MeshStandardMaterial({ color: '#2a2d33', roughness: 0.5 });
  mHub.name = 'hub';
  const mLeather = new THREE.MeshStandardMaterial({ color: '#1b1b20', roughness: 0.55 });
  mLeather.name = 'seat leather';
  const mDash = new THREE.MeshStandardMaterial({ color: '#17181c', roughness: 0.62 });
  mDash.name = 'dash';
  const mGrille = new THREE.MeshStandardMaterial({ color: '#0b0b0d', roughness: 0.7 });
  mGrille.name = 'grille';
  const mGap = new THREE.MeshStandardMaterial({ color: '#0a0a0c', roughness: 0.9 });
  mGap.name = 'panel gap';
  const mHeadLens = new THREE.MeshPhysicalMaterial({ color: '#eef4ff', emissive: '#fff4d6', emissiveIntensity: 0.9, roughness: 0.08, clearcoat: 1 });
  mHeadLens.name = 'headlight lens';
  const mTailLens = new THREE.MeshPhysicalMaterial({ color: '#8f0d15', emissive: '#ff2430', emissiveIntensity: 0.55, roughness: 0.1, clearcoat: 1 });
  mTailLens.name = 'taillight lens';
  const mFloor = new THREE.MeshStandardMaterial({ color: '#2a2d33', roughness: 0.6 });
  mFloor.name = 'garage floor';

  const addM = (geom, mat, parent, o = {}) => {
    const m = new THREE.Mesh(geom, mat);
    if (o.pos) m.position.set(o.pos[0], o.pos[1], o.pos[2]);
    if (o.rot) m.rotation.set(o.rot[0], o.rot[1], o.rot[2]);
    if (o.scale) m.scale.set(o.scale[0], o.scale[1], o.scale[2]);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // Wheel: tyre, open five-spoke rim, drilled brake disc, red caliper and hub. The spin group turns with time.
  const buildWheel = (R, side, spin) => {
    const wheel = new THREE.Group();
    wheel.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    const sp = new THREE.Group();
    wheel.add(sp);
    spin.push(sp);
    addM(tyreGeometry(THREE, R, seg), mTyre, sp);
    const k = R / 0.345;
    const lip = new THREE.LatheGeometry([
      new THREE.Vector2(0.19 * k, 0.0), new THREE.Vector2(0.23 * k, 0.0), new THREE.Vector2(0.24 * k, 0.04),
      new THREE.Vector2(0.23 * k, 0.07), new THREE.Vector2(0.19 * k, 0.07),
    ], seg);
    lip.rotateX(Math.PI / 2);
    addM(lip, mRim, sp, { pos: [0, 0, 0] });
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * TAU + 0.3;
      addM(new THREE.BoxGeometry(0.13 * k, 0.05 * k, 0.03), mRim, sp, { pos: [Math.cos(a) * 0.145 * k, Math.sin(a) * 0.145 * k, 0.06], rot: [0, 0, a] });
    }
    const sh = new THREE.Shape();
    sh.absarc(0, 0, 0.19 * k, 0, TAU, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.09 * k, 0, TAU, true);
    sh.holes.push(hole);
    for (let h = 0; h < 6; h++) {
      const a = (h / 6) * TAU;
      const hp = new THREE.Path();
      hp.absarc(Math.cos(a) * 0.14 * k, Math.sin(a) * 0.14 * k, 0.014 * k, 0, TAU, true);
      sh.holes.push(hp);
    }
    const disc = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false, curveSegments: phone ? 24 : 48 });
    addM(disc, mDisc, sp, { pos: [0, 0, -0.02] });
    // The caliper is fixed to the hub, so it sits on the wheel group, not the spinning group.
    addM(new THREE.BoxGeometry(0.1 * k, 0.055 * k, 0.07), mCaliper, wheel, { pos: [Math.cos(0.7 * Math.PI) * 0.165 * k, Math.sin(0.7 * Math.PI) * 0.165 * k, 0.03] });
    addM(new THREE.CylinderGeometry(0.06 * k, 0.06 * k, 0.05, phone ? 16 : 28), mHub, sp, { pos: [0, 0, 0.045], rot: [Math.PI / 2, 0, 0] });
    return wheel;
  };

  // Shared car builder from a configuration.
  const buildCar = (cfg, x0, spin, label) => {
    const car = new THREE.Group();
    car.name = cfg.name;
    car.position.x = x0;
    root.add(car);
    const zOf = (t) => -cfg.L / 2 + cfg.L * t;
    const hwBody = (t) => cfg.W * Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.42);
    const topOf = (t) => table(cfg.top, t);

    const paint = new THREE.MeshPhysicalMaterial({
      color: cfg.paint,
      roughness: 0.3,
      metalness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      normalMap: flake,
      normalScale: new THREE.Vector2(0.8, 0.8),
    });
    paint.name = 'body colour';
    const glass = new THREE.MeshPhysicalMaterial({
      color: '#0d1620',
      transparent: true,
      opacity: 0.32,
      roughness: 0.12,
      roughnessMap: smudge,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    glass.name = 'window glass';

    // Body: one loft from rear to front, bottom at cfg.bottom, top from the profile.
    const bodyRings = [];
    for (let i = 0; i <= stations; i++) {
      const t = i / stations;
      const top = topOf(t);
      bodyRings.push({ z: zOf(t), hw: hwBody(t), yc: (top + cfg.bottom) / 2, hh: (top - cfg.bottom) / 2 });
    }
    addM(loft(THREE, bodyRings, seg, 0, TAU, 2.8), paint, car);

    // Greenhouse: glass shell over the cabin, with a paint roof band above it.
    const gh = [];
    const M = phone ? 14 : 20;
    for (let i = 0; i <= M; i++) {
      const u = i / M;
      const t = cfg.cab.t0 + (cfg.cab.t1 - cfg.cab.t0) * u;
      const hw = cfg.W * cfg.cab.wf * Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.5);
      const roof = table(cfg.cab.roof, u);
      gh.push({ z: zOf(t), hw, yc: (roof + cfg.cab.base) / 2, hh: (roof - cfg.cab.base) / 2 });
    }
    addM(loft(THREE, gh, seg, 0, TAU, 2.8), glass, car, { ol: 0 });
    const ghRoof = gh.map((r) => ({ z: r.z, hw: r.hw + 0.009, yc: r.yc, hh: r.hh + 0.009 }));
    addM(loft(THREE, ghRoof, seg, 0.25 * Math.PI, 0.75 * Math.PI, 2.8), paint, car);

    // Interior inside the greenhouse: seats, dash, steering wheel, rear bench (hatch only).
    for (const z of cfg.seatZ) {
      for (const s of [-1, 1]) {
        addM(new THREE.BoxGeometry(0.38, 0.1, 0.42), mLeather, car, { pos: [s * 0.3, cfg.cab.base + 0.06, z] });
        addM(new THREE.BoxGeometry(0.38, 0.5, 0.1), mLeather, car, { pos: [s * 0.3, cfg.cab.base + 0.33, z - 0.22], rot: [-0.2, 0, 0] });
      }
    }
    if (cfg.rearBench) {
      addM(new THREE.BoxGeometry(0.98, 0.42, 0.14), mLeather, car, { pos: [0, cfg.cab.base + 0.2, cfg.rearBench] });
    }
    addM(new THREE.BoxGeometry(cfg.dashW, 0.14, 0.24), mDash, car, { pos: [0, cfg.cab.base + 0.18, cfg.dashZ] });
    const wheelRing = addM(new THREE.TorusGeometry(0.17, 0.018, 12, phone ? 20 : 36), mLeather, car, { pos: [-0.3, cfg.cab.base + 0.26, cfg.dashZ - 0.25], rot: [-0.6, 0, 0] });
    void wheelRing;

    // Panel gaps: door lines and sill line along the body side.
    const sideX = (t, yf) => {
      const hw = hwBody(t);
      const s = Math.abs(2 * yf - 1);
      return hw * Math.pow(Math.max(0, 1 - Math.pow(s, 2.8)), 1 / 2.8) + 0.002;
    };
    const yAt = (t, yf) => cfg.bottom + (topOf(t) - cfg.bottom) * yf;
    const tube = (pts) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.0028, 4, false);
    for (const s of [-1, 1]) {
      const doorA = [];
      for (let k = 0; k <= 12; k++) {
        const yf = 0.12 + (0.78 * k) / 12;
        doorA.push(new THREE.Vector3(s * sideX(cfg.doorT, yf), yAt(cfg.doorT, yf), zOf(cfg.doorT)));
      }
      car.add(new THREE.Mesh(tube(doorA), mGap));
      const sill = [];
      for (let k = 0; k <= 10; k++) {
        const t = cfg.sill[0] + ((cfg.sill[1] - cfg.sill[0]) * k) / 10;
        sill.push(new THREE.Vector3(s * sideX(t, 0.2), yAt(t, 0.2), zOf(t)));
      }
      car.add(new THREE.Mesh(tube(sill), mGap));
      const seam = [];
      for (let k = 0; k <= 8; k++) {
        const t = cfg.doorT + 0.22 + (0.1 * k) / 8;
        seam.push(new THREE.Vector3(s * sideX(t, 0.6), yAt(t, 0.6), zOf(t)));
      }
      car.add(new THREE.Mesh(tube(seam), mGap));
    }

    // Lights and grille sit on the curved nose and tail. tAtX gives the body t where its half-width equals x.
    const tAtX = (x, front) => {
      const sN = Math.pow(Math.min(1, x / cfg.W), 1 / 0.42);
      const a = Math.asin(sN) / Math.PI;
      return front ? 1 - a : a;
    };
    const zNose = (x) => zOf(tAtX(x, true));
    const zTail = (x) => zOf(tAtX(x, false));
    for (const s of [-1, 1]) {
      const xl = s * cfg.lampX;
      addM(lensGeometry(THREE, 0.16, 0.075), mHeadLens, car, { pos: [xl, yAt(tAtX(cfg.lampX, true), 0.55), zNose(cfg.lampX) + 0.004], rot: [0, s * 0.18, 0] });
      addM(lensGeometry(THREE, 0.14, 0.065), mTailLens, car, { pos: [xl, yAt(tAtX(cfg.lampX, false), 0.6), zTail(cfg.lampX) - 0.004], rot: [0, Math.PI - s * 0.18, 0] });
    }
    // Grille: a dark intake with slats on the nose, centred on x = 0.
    const gz = zNose(0.0001) + 0.004;
    addM(new THREE.BoxGeometry(cfg.grilleW, cfg.grilleH, 0.02), mGrille, car, { pos: [0, yAt(tAtX(0.0001, true), 0.2), gz] });
    for (let k = 0; k < cfg.slats; k++) {
      const yy = yAt(tAtX(0.0001, true), 0.2) - cfg.grilleH / 2 + ((k + 0.5) * cfg.grilleH) / cfg.slats;
      addM(new THREE.BoxGeometry(cfg.grilleW * 0.92, 0.006, 0.024), paint, car, { pos: [0, yy, gz + 0.004] });
    }
    // Side mirrors on the door at the windscreen base.
    for (const s of [-1, 1]) {
      const tm = cfg.mirrorT;
      addM(new THREE.CapsuleGeometry(0.03, 0.07, 6, 14), paint, car, {
        pos: [s * (hwBody(tm) + 0.06), yAt(tm, 0.84), zOf(tm)],
        rot: [0, 0, Math.PI / 2],
        scale: [1, 1, 0.8],
      });
    }

    // Wheels at the axles, each with a spin group.
    for (const az of [cfg.wb / 2, -cfg.wb / 2]) {
      for (const s of [-1, 1]) {
        // Dark wheel well behind each wheel so the wheel reads as sitting in an arch.
        const well = new THREE.Mesh(new THREE.CircleGeometry(cfg.wheelR + 0.07, phone ? 16 : 32), mGap);
        well.position.set(s * (hwBody(0.5 + az / cfg.L) + 0.004), cfg.wheelR, az);
        well.rotation.y = s * (Math.PI / 2);
        car.add(well);
        const w = buildWheel(cfg.wheelR, s, spin);
        w.position.set(s * cfg.track, cfg.wheelR, az);
        car.add(w);
      }
    }
    car.userData.label = label;
    return car;
  };

  const TORA = {
    name: 'tora-gt-04', L: 4.2, W: 0.92, bottom: 0.2,
    top: [[0, 0.72], [0.12, 0.78], [0.3, 0.76], [0.6, 0.72], [0.8, 0.6], [0.92, 0.52], [1, 0.48]],
    cab: { t0: 0.3, t1: 0.68, base: 0.72, wf: 0.8, roof: [[0, 0.9], [0.5, 1.08], [1, 0.92]] },
    paint: P.toraPaint, wb: 2.45, track: 0.7, wheelR: 0.34,
    seatZ: [0.05], dashZ: 0.55, dashW: 0.9, rearBench: null,
    noseT: 0.94, tailT: 0.05, doorT: 0.5, sill: [0.34, 0.66], mirrorT: 0.6,
    grilleW: 0.34, grilleH: 0.07, slats: 5, lampX: 0.24,
  };
  const NAMI = {
    name: 'nami-city-04', L: 3.8, W: 0.84, bottom: 0.24,
    top: [[0, 0.86], [0.15, 0.9], [0.5, 0.92], [0.85, 0.9], [1, 0.82]],
    cab: { t0: 0.14, t1: 0.94, base: 0.9, wf: 0.92, roof: [[0, 1.34], [0.5, 1.44], [1, 1.36]] },
    paint: P.namiPaint, wb: 2.3, track: 0.66, wheelR: 0.33,
    seatZ: [0.1], dashZ: 0.6, dashW: 1.0, rearBench: -0.7,
    noseT: 0.95, tailT: 0.03, doorT: 0.46, sill: [0.22, 0.7], mirrorT: 0.62,
    grilleW: 0.4, grilleH: 0.2, slats: 4, lampX: 0.23,
  };

  const spin = [];
  const show = P.show;
  if (show !== 'nami') root.add(buildCar(TORA, show === 'both' ? -1.85 : 0, spin, 'Tora GT (sports coupe)'));
  if (show !== 'tora') root.add(buildCar(NAMI, show === 'both' ? 1.85 : 0, spin, 'Nami City (hatchback)'));

  // Garage floor.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), mFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // Idle: wheels turn slowly and the cars sit on a faint suspension bob.
  const rand = rng(P.seed);
  void rand;
  root.userData.update = (t) => {
    for (const s of spin) s.rotation.z = -t * 0.4;
    root.position.y = 0.002 * Math.sin(t * 1.1);
  };

  return root;
}
