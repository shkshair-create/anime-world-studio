// Aki: anime full-body character, batch 5 (a revision of batch 4). Original code, MIT. Imports nothing: THREE is passed in.
// Cel (toon) shading uses a 3-step gradient texture. Every solid part has an inverted-hull outline (back faces pushed
// out along the normal). Eyes are layered canvas irises on flat cards: iris gradient, fibres, pupil, two highlights,
// a shadow under the upper lid and a thick upper lash line. Blinking uses lid cards that close over the eyes.
// Hair is ribbon clumps with vertex colours from root to tip and a highlight band; a fringe covers the forehead;
// the ponytail sways on its own joint. The pleated skirt is displaced on the CPU each frame so it sways.
// Rig: root (weight shift) -> chest (breathing) -> head (look-at, pony joint), shoulders -> elbows -> wrists -> fingers.
// Poses: stand, wave. Expressions: calm, happy (squinted eyes, open smile). Idle: breathing, blinking, hair and skirt sway.
// Maps really built: the 3-step toon ramp, the iris canvas (albedo) map. No normal or PBR maps are declared for the cloth.
// Hero mode (desktop): finer grids, 256 px eye canvas, 14 hair clumps. Phone mode: coarser grids and fewer clumps.

export const meta = {
  id: 'aki-anime-fullbody-05',
  name: 'Aki, anime full-body character (revision 5)',
  role: 'Characters',
  agent: 'Kaito',
  batch: 5,
  view: '3d',
  tags: ['character', 'anime', 'toon', 'outline', 'eyes', 'hair', 'cloth', 'rig', 'poses', 'expressions'],
  original: true,
  license: 'MIT',
  description: 'Aki is an original anime-style character, about 1.7 units tall, with a large head, layered blue eyes with two highlights and an upper lash line, and a fringe with a ponytail that sways. She wears a navy blazer open over a white shirt, a red ribbon tie and a pleated skirt that sways, with tights and white boots. Cel shading with a 3-step ramp and a clean outline on every solid part. Two poses (stand, wave) and two expressions (calm, happy) can be switched in the settings. She breathes, blinks, sways her hair and skirt, and turns her head toward a look-at point. Hero mode on desktop, lighter mode on phones.',
  materials: [
    'MeshToonMaterial (3-step ramp: skin, shirt, blazer, tights, skirt, boots, hair ribbons, ribbon tie, lips)',
    'MeshBasicMaterial with an iris canvas map (eyes, alpha cut-out)',
    'ShaderMaterial (inverted-hull outline on solid parts)',
  ],
  sources: [],
  fonts: [],
  pbr: {
    maps: {
      iris: ['albedo'],
    },
  },
  presets: ['golden-hour', 'neon-night', 'overcast'],
  params: {
    mode: 'hero', skin: '#f6d2b8', hair: '#2a2f5a', hairTip: '#6478c4', hairHi: '#a9b8ff',
    jacket: '#3d5aa8', shirt: '#eef2f8', skirt: '#262a3d', tights: '#2d2b44', shoes: '#f2f2f2',
    ribbon: '#d64560', lips: '#d9707a', eyeA: '#2f6fb0', eyeB: '#8fe0d6', seed: 4,
    pose: 'stand', expression: 'calm', heroClumps: 14, phoneClumps: 7, lookAt: [0.5, 1.5, 2.6],
  },
  camera: { pos: [1.5, 1.2, 3.6], target: [0, 0.92, 0] },
};

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Three-step ramp for cel shading: shadow, mid, light.
function rampTexture(THREE) {
  const data = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(data, 3, 1);
  t.minFilter = THREE.NearestFilter;
  t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

// Inverted hull: back faces pushed out along their normals, drawn in a flat colour.
function outlineMat(THREE, width, color) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uWidth: { value: width }, uColor: { value: new THREE.Color(color) } },
    vertexShader: 'uniform float uWidth; void main() { vec3 p = position + normal * uWidth; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'uniform vec3 uColor; void main() { gl_FragColor = vec4(uColor, 1.0); }',
    side: THREE.BackSide,
  });
  m.userData.outline = true;
  return m;
}

// Iris card: white eye shape, iris gradient, fibres, pupil, upper shadow, two highlights, upper lash line.
function eyeTexture(THREE, colA, colB, W, H) {
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d');
  const rand = rng(31);
  const cx = W / 2;
  const cy = H * 0.56;
  const rx = W * 0.46;
  const ry = H * 0.46;
  g.save();
  g.beginPath();
  g.ellipse(cx, cy, rx, ry, 0, 0, TAU);
  g.clip();
  g.fillStyle = '#fbfbff';
  g.fillRect(0, 0, W, H);
  const ir = W * 0.4;
  const grd = g.createRadialGradient(cx, cy - ir * 0.3, ir * 0.1, cx, cy, ir);
  grd.addColorStop(0, colB);
  grd.addColorStop(0.55, colA);
  grd.addColorStop(1, '#14204a');
  g.fillStyle = grd;
  g.beginPath();
  g.arc(cx, cy, ir, 0, TAU);
  g.fill();
  for (let i = 0; i < 60; i++) {
    const a = rand() * TAU;
    g.strokeStyle = rand() < 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(10,20,60,0.22)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * ir * 0.3, cy + Math.sin(a) * ir * 0.3);
    g.lineTo(cx + Math.cos(a + 0.05) * ir * 0.95, cy + Math.sin(a + 0.05) * ir * 0.95);
    g.stroke();
  }
  g.fillStyle = '#0a0d1f';
  g.beginPath();
  g.ellipse(cx, cy + ir * 0.02, ir * 0.36, ir * 0.42, 0, 0, TAU);
  g.fill();
  g.fillStyle = 'rgba(10,12,30,0.42)';
  g.beginPath();
  g.ellipse(cx, cy - ry * 0.95, rx * 1.1, ry * 0.42, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.ellipse(cx + ir * 0.34, cy - ir * 0.34, ir * 0.26, ir * 0.3, 0, 0, TAU);
  g.fill();
  g.beginPath();
  g.arc(cx - ir * 0.38, cy + ir * 0.4, ir * 0.12, 0, TAU);
  g.fill();
  g.restore();
  g.strokeStyle = '#0b0b14';
  g.lineCap = 'round';
  g.lineWidth = H * 0.075;
  g.beginPath();
  g.ellipse(cx, cy, rx * 0.99, ry * 0.99, 0, Math.PI * 1.1, Math.PI * 1.9);
  g.stroke();
  g.lineWidth = H * 0.02;
  g.strokeStyle = 'rgba(20,20,40,0.7)';
  g.beginPath();
  g.ellipse(cx, cy, rx * 0.99, ry * 0.99, 0, Math.PI * 0.12, Math.PI * 0.88);
  g.stroke();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Ribbons: each item is a tapered band along a path with a root-to-tip colour and a highlight band near hlT.
function ribbonsGeometry(THREE, list) {
  const P = [];
  const C = [];
  const I = [];
  let base = 0;
  const T = new THREE.Vector3();
  const B = new THREE.Vector3();
  const Z = new THREE.Vector3(0, 0, 1);
  for (const s of list) {
    const n = s.pts.length;
    for (let i = 0; i < n; i++) {
      const a = s.pts[Math.max(0, i - 1)];
      const b = s.pts[Math.min(n - 1, i + 1)];
      T.subVectors(b, a).normalize();
      B.crossVectors(T, Z);
      if (B.lengthSq() < 1e-6) B.set(1, 0, 0);
      B.normalize();
      const t = i / (n - 1);
      const w = s.w0 + (s.w1 - s.w0) * t;
      const p = s.pts[i];
      P.push(p.x + B.x * w, p.y + B.y * w, p.z + B.z * w, p.x - B.x * w, p.y - B.y * w, p.z - B.z * w);
      const c = s.c0.clone().lerp(s.c1, t);
      c.lerp(s.hl, Math.exp(-Math.pow((t - s.hlT) / 0.12, 2)) * 0.6);
      C.push(c.r, c.g, c.b, c.r, c.g, c.b);
    }
    for (let i = 0; i < n - 1; i++) {
      const a = base + 2 * i;
      I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    base += 2 * n;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}

export function build(THREE, params = {}) {
  const P = { ...meta.params, ...params };
  const phone = P.mode === 'phone' || (typeof globalThis.matchMedia === 'function' && globalThis.matchMedia('(max-width: 700px), (pointer: coarse)').matches);
  const rand = rng(P.seed);
  const seg = phone ? 0.6 : 1;
  const ramp = rampTexture(THREE);
  const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...extra });
  const OUT = outlineMat(THREE, phone ? 0.006 : 0.0042, '#1a1830');

  const mSkin = toon(P.skin);
  const mShirt = toon(P.shirt);
  const mBlazer = toon(P.jacket);
  const mTights = toon(P.tights);
  const mSkirt = toon(P.skirt);
  const mShoe = toon(P.shoes);
  const mRibbon = toon(P.ribbon);
  const mLip = toon(P.lips);
  const mHairBase = toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide });
  const mBrow = toon(P.hair);
  const mDark = toon('#5a1f2a');
  const mBlush = new THREE.MeshBasicMaterial({ color: '#ff8fa0', transparent: true, opacity: 0.35, depthWrite: false });
  const mEye = new THREE.MeshBasicMaterial({
    map: eyeTexture(THREE, P.eyeA, P.eyeB, phone ? 128 : 256, phone ? 150 : 300),
    transparent: true, alphaTest: 0.1, side: THREE.DoubleSide,
  });
  const eyeTexL = mEye.map.clone();
  eyeTexL.repeat.x = -1;
  eyeTexL.offset.x = 1;
  eyeTexL.needsUpdate = true;
  const mEyeL = new THREE.MeshBasicMaterial({ map: eyeTexL, transparent: true, alphaTest: 0.1, side: THREE.DoubleSide });
  mEye.name = 'eye';
  mEyeL.name = 'eye left';
  mSkin.name = 'skin';

  const HY = 1.3; // head pivot height (root space)
  const meshes = [];
  const add = (parent, geo, mat, pos = [0, 0, 0], rot = null, scl = null, outline = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(pos[0], pos[1], pos[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    if (scl) m.scale.set(scl[0], scl[1], scl[2]);
    m.castShadow = true;
    parent.add(m);
    meshes.push(m);
    if (outline) {
      const o = new THREE.Mesh(geo, OUT);
      o.position.copy(m.position);
      o.rotation.copy(m.rotation);
      o.scale.copy(m.scale);
      parent.add(o);
    }
    return m;
  };
  const group = (parent, pos) => {
    const g = new THREE.Group();
    g.position.set(pos[0], pos[1], pos[2]);
    parent.add(g);
    return g;
  };

  const grp = new THREE.Group();
  grp.name = meta.id;
  grp.userData.label = phone
    ? 'Mode: phone (lighter). Fewer hair clumps and coarser shapes.'
    : 'Mode: hero (desktop). Finer shapes, 256 px eye maps and 14 hair clumps.';

  const root = group(grp, [0, 0, 0]);

  // Legs: hip joint, thigh, knee, shin, boot shaft and foot.
  const skirtGeo = new THREE.CylinderGeometry(0.15, 0.22, 0.33, Math.round(56 * seg), Math.round(8 * seg), true);
  const skirtBase = Float32Array.from(skirtGeo.attributes.position.array);
  const skirt = add(root, skirtGeo, mSkirt, [0, 0.825, 0], null, null, true);
  for (const s of [1, -1]) {
    const lg = group(root, [s * 0.085, 0.92, 0]);
    add(lg, new THREE.CapsuleGeometry(0.06, 0.26, 4, 12), mTights, [0, -0.19, 0]);
    const kn = group(lg, [0, -0.38, 0]);
    add(kn, new THREE.CapsuleGeometry(0.05, 0.32, 4, 12), mTights, [0, -0.21, 0]);
    add(kn, new THREE.CylinderGeometry(0.058, 0.052, 0.22, 16), mShoe, [0, -0.28, 0]);
    add(kn, new THREE.SphereGeometry(0.058, 16, 12), mShoe, [0, -0.45, 0.035], null, [1, 0.8, 2.1]);
  }

  // Torso: lathe profile from hips to neck, flattened front to back. Shirt under a blazer that is open at the front.
  const torsoPts = [
    [0.14, -0.04], [0.15, 0.0], [0.12, 0.07], [0.115, 0.11], [0.14, 0.19], [0.16, 0.23],
    [0.15, 0.29], [0.1, 0.34], [0.05, 0.37], [0.0, 0.375],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const chest = group(root, [0, 1.0, 0]);
  add(chest, new THREE.LatheGeometry(torsoPts, Math.round(40 * seg)), mShirt, [0, 0, 0], null, [1, 1, 0.72]);
  const blazerPts = torsoPts.filter((p) => p.y >= 0.0 && p.y <= 0.34).map((p) => new THREE.Vector2(p.x + 0.014, p.y));
  add(chest, new THREE.LatheGeometry(blazerPts, Math.round(40 * seg), 0.45, Math.PI * 2 - 0.9), mBlazer, [0, 0, 0], null, [1, 1, 0.74]);
  add(chest, new THREE.CylinderGeometry(0.052, 0.058, 0.16, 16), mSkin, [0, 0.3, 0]);
  // Red ribbon tie at the collar: a knot, two tails and a short bow.
  add(chest, new THREE.SphereGeometry(0.014, 12, 10), mRibbon, [0, 0.27, 0.118], null, [1, 0.9, 0.7]);
  add(chest, new THREE.BoxGeometry(0.026, 0.02, 0.008), mRibbon, [-0.018, 0.27, 0.12], [0, 0, 0.5]);
  add(chest, new THREE.BoxGeometry(0.026, 0.02, 0.008), mRibbon, [0.018, 0.27, 0.12], [0, 0, -0.5]);
  add(chest, new THREE.ConeGeometry(0.018, 0.08, 10), mRibbon, [0, 0.19, 0.122], [Math.PI, 0, 0]);

  // Arms: shoulder, elbow, wrist, five fingers (thumb is the outer one).
  const arms = [];
  for (const s of [1, -1]) {
    const sh = group(chest, [s * 0.18, 0.3, 0]);
    add(sh, new THREE.CapsuleGeometry(0.046, 0.13, 4, 12), mBlazer, [0, -0.12, 0]);
    const el = group(sh, [0, -0.25, 0]);
    add(el, new THREE.CapsuleGeometry(0.04, 0.12, 4, 12), mBlazer, [0, -0.12, 0]);
    const wr = group(el, [0, -0.25, 0]);
    add(wr, new THREE.TorusGeometry(0.038, 0.006, 8, 20), mShirt, [0, 0.0, 0], [Math.PI / 2, 0, 0]);
    add(wr, new THREE.SphereGeometry(0.04, 14, 12), mSkin, [0, -0.04, 0], null, [1, 1.2, 0.55]);
    const fingers = [-0.03, -0.015, 0, 0.015, 0.03];
    fingers.forEach((x, f) => {
      const fg = group(wr, [x, -0.075, 0]);
      fg.rotation.z = -0.1 * x * 6;
      add(fg, new THREE.CapsuleGeometry(0.0105, 0.02, 3, 8), mSkin, [0, -0.018, 0]);
      const k2 = group(fg, [0, -0.036, 0]);
      k2.rotation.x = 0.1 + 0.03 * f;
      add(k2, new THREE.CapsuleGeometry(0.0095, 0.016, 3, 8), mSkin, [0, -0.014, 0]);
    });
    const th = group(wr, [s * -0.04, -0.045, 0.012]);
    th.rotation.z = s * -0.7;
    add(th, new THREE.CapsuleGeometry(0.0115, 0.018, 3, 8), mSkin, [0, -0.012, 0]);
    arms.push({ sh, el, wr, s });
  }

  // Head: pivot at the neck top. Skin, eyes, lids, brows, mouth, blush, fringe, side locks, hair cap and ponytail.
  const headG = group(chest, [0, HY - 1.0, 0]);
  const H = (x, y, z) => [x, y - HY, z];
  add(headG, new THREE.SphereGeometry(0.19, Math.round(40 * seg), Math.round(28 * seg)), mSkin, H(0, 1.47, 0), null, [1, 1.04, 0.94]);
  for (const s of [1, -1]) add(headG, new THREE.SphereGeometry(0.036, 12, 10), mSkin, H(s * 0.19, 1.45, 0), null, [0.5, 1, 0.8], false);

  // Hair cap: the back of the skull, open at the front (the face shows), with a highlight band across the crown.
  const capGeo = new THREE.SphereGeometry(0.205, Math.round(40 * seg), Math.round(24 * seg), 2.42, Math.PI * 2 - 1.7, 0, 1.65);
  const cn = capGeo.attributes.normal;
  const cc = new Float32Array(capGeo.attributes.position.count * 3);
  const hairC = new THREE.Color(P.hair);
  const hairHi = new THREE.Color(P.hairHi);
  const hairTip = new THREE.Color(P.hairTip);
  for (let i = 0; i < capGeo.attributes.position.count; i++) {
    const ny = cn.getY(i);
    const c = hairC.clone().lerp(hairTip, clamp((0.5 - ny) * 0.8, 0, 0.5));
    c.lerp(hairHi, Math.exp(-Math.pow((ny - 0.62) / 0.14, 2)) * 0.6);
    cc[i * 3] = c.r;
    cc[i * 3 + 1] = c.g;
    cc[i * 3 + 2] = c.b;
  }
  capGeo.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
  add(headG, capGeo, mHairBase, [0, 0.175, -0.01], null, [1, 1.03, 0.98]);

  // Fringe (bangs) and side locks as ribbons.
  const clumps = [];
  const nBangs = phone ? 5 : 8;
  for (let i = 0; i < nBangs; i++) {
    const x = -0.14 + (0.28 * i) / (nBangs - 1) + (rand() - 0.5) * 0.01;
    const zr = Math.abs(x) < 0.07 ? 0.13 : 0.1;
    const len = 0.05 + rand() * 0.012;
    const p0 = H(x, 1.635, zr);
    const p1 = H(x * 1.02, 1.6, zr + 0.035);
    const p2 = H(x * 1.04, 1.5 + len * 0.3, zr + 0.06);
    clumps.push({
      pts: [new THREE.Vector3(...p0), new THREE.Vector3(...p1), new THREE.Vector3(...p2)],
      w0: 0.03, w1: 0.012, c0: hairC, c1: hairTip, hl: hairHi, hlT: 0.35,
    });
  }
  for (const s of [1, -1]) {
    for (let k = 0; k < (phone ? 2 : 3); k++) {
      const z = 0.07 + k * 0.025;
      const p0 = H(s * 0.155, 1.56, z);
      const p1 = H(s * 0.178, 1.44, z + 0.006);
      const p2 = H(s * 0.19, 1.27 + rand() * 0.04, z + 0.012);
      clumps.push({
        pts: [new THREE.Vector3(...p0), new THREE.Vector3(...p1), new THREE.Vector3(...p2)],
        w0: 0.034, w1: 0.012, c0: hairC, c1: hairTip, hl: hairHi, hlT: 0.4,
      });
    }
  }
  const clumpMesh = new THREE.Mesh(ribbonsGeometry(THREE, clumps), mHairBase);
  clumpMesh.castShadow = true;
  headG.add(clumpMesh);
  headG.add(new THREE.Mesh(ribbonsGeometry(THREE, clumps), OUT));
  meshes.push(clumpMesh);

  // Ponytail: a joint at the back of the head, ribbons falling down the back, a red tie. Sways on its own.
  const pony = group(headG, [0, 0.2, -0.2]);
  const ponyPieces = [];
  const nPony = phone ? 4 : 7;
  for (let i = 0; i < nPony; i++) {
    const dx = (i / (nPony - 1) - 0.5) * 0.04;
    const pts = [
      new THREE.Vector3(dx * 0.4, 0, 0),
      new THREE.Vector3(dx * 0.9, -0.14, -0.03),
      new THREE.Vector3(dx * 1.2, -0.28, -0.05 - 0.004 * i),
      new THREE.Vector3(dx * 1.4, -0.36, -0.06 - 0.005 * i),
    ];
    ponyPieces.push({ pts, w0: 0.026, w1: 0.008, c0: hairC, c1: hairTip, hl: hairHi, hlT: 0.3 });
  }
  const ponyMesh = new THREE.Mesh(ribbonsGeometry(THREE, ponyPieces), mHairBase);
  pony.add(ponyMesh, new THREE.Mesh(ponyMesh.geometry, OUT));
  meshes.push(ponyMesh);
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.006, 8, 18), mRibbon);
  tie.rotation.x = Math.PI / 2;
  tie.position.set(0, -0.01, 0);
  pony.add(tie);

  // Eyes: iris cards with the canvas map; squint for the happy expression.
  const eyes = [];
  const lids = [];
  for (const s of [1, -1]) {
    const ex = s * 0.068;
    const ey = 0.16;
    const ez = 0.178;
    const eyeM = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.13), s > 0 ? mEye : mEyeL);
    eyeM.position.set(ex, ey, ez);
    eyeM.rotation.y = -ex * 1.2;
    headG.add(eyeM);
    eyes.push(eyeM);
    const lidGeo = new THREE.PlaneGeometry(0.12, 0.136).translate(0, -0.068, 0);
    const lid = new THREE.Mesh(lidGeo, mSkin);
    lid.position.set(ex, ey + 0.068, ez + 0.002);
    lid.rotation.y = -ex * 1.2;
    lid.scale.y = 0.02;
    headG.add(lid);
    lids.push(lid);
    // Brow: a thin tapered arc.
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      pts.push(new THREE.Vector3(s * (0.035 + 0.06 * t), 0.262 + 0.012 * Math.sin(Math.PI * t), 0.18));
    }
    headG.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.0055, 6, false), mBrow));
  }

  // Mouth: a calm line, or an open smile for the happy expression. Nose: a small tick. Blush on the cheeks.
  const mouthCalm = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.018, 0.09, 0.18), new THREE.Vector3(0, 0.085, 0.183), new THREE.Vector3(0.018, 0.09, 0.18)]), 8, 0.0035, 6, false),
    mLip,
  );
  const mouthHappy = new THREE.Group();
  mouthHappy.add(new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.03, 0.1, 0.174), new THREE.Vector3(0, 0.07, 0.182), new THREE.Vector3(0.03, 0.1, 0.174)]), 10, 0.004, 6, false),
    mLip,
  ));
  const mouthOpen = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 8), mDark);
  mouthOpen.position.set(0, 0.086, 0.178);
  mouthOpen.scale.set(1.1, 0.6, 0.5);
  mouthHappy.add(mouthOpen);
  headG.add(mouthCalm, mouthHappy);
  const nose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.13, 0.19), new THREE.Vector3(0.005, 0.11, 0.19)]), 4, 0.0034, 6, false), toon('#d99a80'));
  headG.add(nose);
  for (const s of [1, -1]) {
    const bl = new THREE.Mesh(new THREE.CircleGeometry(0.024, 20), mBlush);
    bl.position.set(s * 0.105, 0.11, 0.168);
    bl.scale.set(1, 0.6, 1);
    bl.rotation.y = -s * 0.5;
    headG.add(bl);
  }
  mouthHappy.visible = P.expression === 'happy';
  mouthCalm.visible = P.expression !== 'happy';

  // Look-at: a point in front of the figure; the head turns a little toward it.
  const look = P.lookAt || meta.params.lookAt;
  const pose = P.pose === 'wave' ? 'wave' : 'stand';
  const squint = P.expression === 'happy' ? 0.5 : 1;
  for (const e of eyes) e.scale.y = squint;

  // Skirt update: pleat ripple around the hem plus a sway that grows toward the hem.
  const skirtPos = skirt.geometry.attributes.position;
  const updateSkirt = (t) => {
    for (let i = 0; i < skirtPos.count; i++) {
      const bx = skirtBase[i * 3];
      const by = skirtBase[i * 3 + 1];
      const bz = skirtBase[i * 3 + 2];
      const f = (by + 0.165) / 0.33;
      const wb = clamp(1 - f, 0, 1);
      const ang = Math.atan2(bx, bz);
      const pleat = 1 + 0.035 * Math.sin(ang * 20) * wb;
      skirtPos.setXYZ(
        i,
        bx * pleat + 0.02 * Math.sin(t * 1.7 + by * 6) * wb * wb,
        by,
        bz * pleat,
      );
    }
    skirtPos.needsUpdate = true;
    skirt.geometry.computeVertexNormals();
  };
  updateSkirt(0);

  grp.userData.update = (t) => {
    const breath = Math.sin(t * 1.8);
    chest.scale.set(1, 1 + 0.008 * breath, 1 + 0.004 * breath);
    root.rotation.z = 0.01 * Math.sin(t * 0.6);
    root.position.x = 0.01 * Math.sin(t * 0.6);
    const tx = look[0] + 0.2 * Math.sin(t * 0.31);
    const tz = look[2];
    const yaw = clamp(Math.atan2(tx, tz), -0.5, 0.5);
    headG.rotation.y = yaw;
    headG.rotation.x = 0.03 * Math.sin(t * 0.7);
    const bp = t % 3.4;
    const blink = bp < 0.14 ? Math.sin((Math.PI * bp) / 0.14) : 0;
    for (const l of lids) l.scale.y = (0.02 + 0.98 * blink) * (P.expression === 'happy' ? 0.6 : 1);
    pony.rotation.z = 0.12 * Math.sin(t * 2.1) + 0.04 * Math.sin(t * 3.9);
    pony.rotation.x = 0.05 * Math.sin(t * 1.6);
    updateSkirt(t);
    for (const a of arms) {
      const sway = 0.02 * Math.sin(t * 1.1 + a.s);
      if (pose === 'wave' && a.s === -1) {
        a.sh.rotation.z = -2.6 + 0.04 * Math.sin(t * 1.4);
        a.el.rotation.x = -1.2;
        a.wr.rotation.z = 0.35 * Math.sin(t * 5.5);
      } else {
        a.sh.rotation.z = a.s * (0.08 + sway);
        a.el.rotation.x = -0.1;
        a.wr.rotation.z = 0;
      }
    }
  };
  grp.userData.eyes = eyes;
  grp.userData.meshes = meshes;
  grp.userData.pony = pony;
  return grp;
}
