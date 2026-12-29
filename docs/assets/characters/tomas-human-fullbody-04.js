// Tomas Hale: realistic full-body character, batch 4. Original code, MIT. Imports nothing: THREE is passed in.
// Skin: MeshPhysicalMaterial with a canvas albedo map (blotches and redness) and a canvas normal map built
// from a height field (pores and fine lines), normalScale 0.8. Eyes: sclera and a canvas iris with fibres.
// Shirt and trousers: cloth with fold displacement and a woven normal map. Short hair: noisy scalp cap plus
// dark strand ribbons. Rig: hips, chest (breathing), head (turn), arms (relaxed sway), eyes (blink).
// Hero mode (desktop): 512 px skin maps, 160 hair strands. Phone mode: 128 px maps, 60 strands.

export const meta = {
  id: 'tomas-human-fullbody-04',
  name: 'Tomas Hale, realistic full-body character',
  role: 'Characters',
  agent: 'Mei',
  batch: 4,
  view: '3d',
  tags: ['character', 'realistic', 'human', 'full body', 'rig', 'skin', 'cloth', 'hair', 'eyes', 'hands'],
  original: true,
  license: 'MIT',
  description: 'Tomas Hale is an original realistic adult figure about 1.8 units tall, standing in an idle pose. He has a head with brow ridge, nose, lips, chin and jaw, a real-looking iris with fibres, short hair made of strands, a neck, a shirt with folds and a watch, trousers, leather shoes with laces, and arms with five-finger hands. The skin uses a canvas albedo map and a pore normal map at normal strength 0.8. Idle motion: breathing, blinking, a slight head turn and arm sway. Hero mode on desktop, lighter mode on phones.',
  materials: [
    'MeshPhysicalMaterial (skin, albedo and pore normal map canvas, sheen, normal strength 0.8)',
    'MeshPhysicalMaterial (sclera, slight clear coat)',
    'MeshPhysicalMaterial (iris, canvas albedo map)',
    'MeshStandardMaterial (cloth shirt, woven normal map, fold displacement)',
    'MeshStandardMaterial (denim trousers, shoe leather, hair strands, trim)',
  ],
  sources: [],
  fonts: [],
  pbr: {
    normalStrength: 0.8,
    maps: {
      skin: ['albedo', 'normal'],
      iris: ['albedo'],
      shirt: ['normal'],
    },
  },
  presets: ['golden-hour', 'overcast'],
  params: {
    mode: 'hero', skin: '#c99a7a', hair: '#3b2a20', shirt: '#6c7b6a', trousers: '#2f3a4d', shoes: '#4a2e1d',
    eyes: '#5b4a2e', seed: 7, heroHair: 160, phoneHair: 60,
  },
  camera: { pos: [1.7, 1.3, 4.6], target: [0, 0.95, 0] },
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

// Seamless value noise on the unit square (wraps at 1.0).
function makeNoise(seed, G = 16) {
  const r = rng(seed);
  const grid = new Float32Array(G * G);
  for (let i = 0; i < grid.length; i++) grid[i] = r();
  const at = (i, j) => grid[((j % G + G) % G) * G + ((i % G + G) % G)];
  return (x, y) => {
    x -= Math.floor(x);
    y -= Math.floor(y);
    const gx = x * G;
    const gy = y * G;
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const fx = gx - x0;
    const fy = gy - y0;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = at(x0, y0);
    const b = at(x0 + 1, y0);
    const c = at(x0, y0 + 1);
    const d = at(x0 + 1, y0 + 1);
    const top = a + (b - a) * sx;
    const bot = c + (d - c) * sx;
    return top + (bot - top) * sy;
  };
}

// Pores and fine lines: a height field from three octaves of noise, turned into a tangent-space normal map.
function skinTextures(THREE, S, seed, base) {
  const n = makeNoise(seed, 16);
  const n2 = makeNoise(seed + 5, 32);
  const H = new Float32Array(S * S);
  const A = new Uint8ClampedArray(S * S * 4);
  // Texture is tagged sRGB, so store the hex channels as sRGB (not linear) values.
  const base3 = { r: parseInt(base.slice(1, 3), 16) / 255, g: parseInt(base.slice(3, 5), 16) / 255, b: parseInt(base.slice(5, 7), 16) / 255 };
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const u = i / S;
      const v = j / S;
      const blotch = n(u * 2, v * 2) * 0.6 + n(u * 6, v * 6) * 0.3 + n2(u * 14, v * 14) * 0.1;
      const pore = n2(u * 48, v * 48) * 0.6 + n2(u * 96, v * 96) * 0.4;
      H[j * S + i] = pore * 0.7 + blotch * 0.3;
      const k = (j * S + i) * 4;
      const tint = (blotch - 0.5) * 0.12;
      A[k] = Math.min(255, (base3.r + tint + 0.03 * (n2(u * 40, v * 40) - 0.5)) * 255);
      A[k + 1] = Math.min(255, (base3.g + tint * 0.7) * 255);
      A[k + 2] = Math.min(255, (base3.b + tint * 0.5) * 255);
      A[k + 3] = 255;
    }
  }
  const alb = new THREE.DataTexture(A, S, S);
  alb.colorSpace = THREE.SRGBColorSpace;
  alb.wrapS = alb.wrapT = THREE.RepeatWrapping;
  alb.needsUpdate = true;

  const N = new Uint8ClampedArray(S * S * 4);
  const hAt = (i, j) => H[((j + S) % S) * S + ((i + S) % S)];
  const strength = 3.0;
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const dx = (hAt(i - 1, j) - hAt(i + 1, j)) * strength;
      const dy = (hAt(i, j - 1) - hAt(i, j + 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const k = (j * S + i) * 4;
      N[k] = ((dx / len) * 0.5 + 0.5) * 255;
      N[k + 1] = ((dy / len) * 0.5 + 0.5) * 255;
      N[k + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      N[k + 3] = 255;
    }
  }
  const nrm = new THREE.DataTexture(N, S, S);
  nrm.wrapS = nrm.wrapT = THREE.RepeatWrapping;
  nrm.needsUpdate = true;
  return { alb, nrm };
}

// Woven normal map for cloth: a simple over-under pattern.
function weaveNormal(THREE, S, tiles) {
  const N = new Uint8ClampedArray(S * S * 4);
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const u = (i / S) * tiles * TAU;
      const v = (j / S) * tiles * TAU;
      const dx = Math.cos(u) * Math.sin(v * 0.5) * 0.5;
      const dy = Math.sin(v) * Math.cos(u * 0.5) * 0.5;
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

// Iris: dark limbal ring, a coloured ring, radial fibres, a collarette, and a dark pupil.
function irisCanvas(THREE, col, S) {
  const cv = document.createElement('canvas');
  cv.width = S;
  cv.height = S;
  const g = cv.getContext('2d');
  const c = S / 2;
  const rand = rng(11);
  g.fillStyle = '#e8e2d8';
  g.fillRect(0, 0, S, S);
  const grad = g.createRadialGradient(c, c, S * 0.1, c, c, c);
  grad.addColorStop(0, col);
  grad.addColorStop(0.6, col);
  grad.addColorStop(0.92, '#2a2118');
  grad.addColorStop(1, '#0d0a08');
  g.fillStyle = grad;
  g.beginPath(); g.arc(c, c, c - 1, 0, TAU); g.fill();
  for (let i = 0; i < 180; i++) {
    const a = rand() * TAU;
    const r0 = S * (0.14 + rand() * 0.05);
    const r1 = S * (0.3 + rand() * 0.15);
    g.strokeStyle = rand() < 0.5 ? 'rgba(255,240,210,0.16)' : 'rgba(20,12,4,0.18)';
    g.lineWidth = 1 + rand();
    g.beginPath();
    g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
    g.lineTo(c + Math.cos(a + 0.03) * r1, c + Math.sin(a + 0.03) * r1);
    g.stroke();
  }
  g.strokeStyle = 'rgba(30,20,10,0.35)';
  g.lineWidth = S / 64;
  g.beginPath(); g.arc(c, c, S * 0.27, 0, TAU); g.stroke();
  g.fillStyle = '#060504';
  g.beginPath(); g.arc(c, c, S * 0.12, 0, TAU); g.fill();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Bend the head sphere into a skull with a jaw and chin and a flatter back.
function headGeometry(THREE, R) {
  const g = new THREE.SphereGeometry(R, 56, 40);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i);
    let y = p.getY(i);
    let z = p.getZ(i);
    const yn = y / R;
    if (yn < 0) {
      const s = Math.min(1, -yn);
      x *= 1 - 0.22 * Math.pow(s, 1.4);
      z *= 1 - 0.12 * s;
    }
    if (yn > 0.2 && z > 0) z *= 1 + 0.03 * yn;
    if (z < 0 && yn > 0) z *= 0.92;
    x *= 0.92;
    y *= 1.12;
    z *= 1.0;
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

// Cloth folds: radial waves around the body, stronger lower down.
function fold(geom, amp, freq, weight) {
  const p = geom.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const a = Math.atan2(z, x);
    const k = 1 + amp * weight(y) * Math.sin(a * freq + y * 9);
    p.setX(i, x * k);
    p.setZ(i, z * k);
  }
  p.needsUpdate = true;
  geom.computeVertexNormals();
}

// Strand ribbon from a root along a path, tapering to the tip, with root and tip colours.
function strandGeometry(THREE, strands) {
  const pos = [];
  const col = [];
  const idx = [];
  let base = 0;
  const T = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  for (const s of strands) {
    const n = s.pts.length;
    for (let i = 0; i < n; i++) {
      const a = s.pts[Math.max(0, i - 1)];
      const b = s.pts[Math.min(n - 1, i + 1)];
      T.subVectors(b, a).normalize();
      N.crossVectors(T, up);
      if (N.lengthSq() < 1e-6) N.set(1, 0, 0);
      B.crossVectors(T, N).normalize();
      const t = i / (n - 1);
      const w = s.w0 * (1 - 0.85 * t);
      const p = s.pts[i];
      const ox = B.x * w * 0.5;
      const oy = B.y * w * 0.5;
      const oz = B.z * w * 0.5;
      pos.push(p.x + ox, p.y + oy, p.z + oz, p.x - ox, p.y - oy, p.z - oz);
      const c = s.c0.clone().lerp(s.c1, t);
      col.push(c.r, c.g, c.b, c.r, c.g, c.b);
    }
    for (let i = 0; i < n - 1; i++) {
      const a = base + i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    base += n * 2;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function build(THREE, params = {}) {
  const P = { ...meta.params, ...params };
  const phone = P.mode === 'phone' || (typeof globalThis.matchMedia === 'function' && globalThis.matchMedia('(max-width: 700px), (pointer: coarse)').matches);
  const S = phone ? 128 : 512;
  const rand = rng(P.seed);

  const grp = new THREE.Group();
  grp.name = meta.id;
  grp.userData.label = phone
    ? 'Mode: phone (lighter). 128 px skin maps and 60 hair strands.'
    : 'Mode: hero (desktop). 512 px skin maps and 160 hair strands.';

  const skin = skinTextures(THREE, S, P.seed + 3, P.skin);
  const mSkin = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: skin.alb,
    normalMap: skin.nrm,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.52,
    sheen: 0.25,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color('#ffd7bf'),
    specularIntensity: 0.45,
  });
  mSkin.name = 'skin';
  const mWhite = new THREE.MeshPhysicalMaterial({ color: '#efe9e2', roughness: 0.22, clearcoat: 0.6, clearcoatRoughness: 0.15 });
  mWhite.name = 'sclera';
  const mIris = new THREE.MeshPhysicalMaterial({
    map: irisCanvas(THREE, P.eyes, phone ? 128 : 256),
    roughness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });
  mIris.name = 'iris';

  const weaveTex = weaveNormal(THREE, phone ? 64 : 128, 24);
  const mShirt = new THREE.MeshStandardMaterial({
    color: P.shirt,
    roughness: 0.86,
    normalMap: weaveTex,
    normalScale: new THREE.Vector2(0.8, 0.8),
  });
  mShirt.name = 'shirt';
  const mTrousers = new THREE.MeshStandardMaterial({ color: P.trousers, roughness: 0.78 });
  mTrousers.name = 'denim';
  const mShoe = new THREE.MeshStandardMaterial({ color: P.shoes, roughness: 0.42 });
  mShoe.name = 'leather';
  const mSole = new THREE.MeshStandardMaterial({ color: '#2d2a27', roughness: 0.8 });
  mSole.name = 'sole';
  const mHair = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.6, side: THREE.DoubleSide });
  mHair.name = 'hair';
  const mHairCap = new THREE.MeshStandardMaterial({ color: P.hair, roughness: 0.7 });
  mHairCap.name = 'hair cap';
  const mLip = new THREE.MeshPhysicalMaterial({ color: '#a86a5e', roughness: 0.38, clearcoat: 0.3 });
  mLip.name = 'lips';
  const mTrim = new THREE.MeshStandardMaterial({ color: '#23262b', roughness: 0.5 });
  mTrim.name = 'trim';
  const mBelt = new THREE.MeshStandardMaterial({ color: '#1c1410', roughness: 0.55 });
  mBelt.name = 'belt';

  const add = (geom, mat, parent, o = {}) => {
    const m = new THREE.Mesh(geom, mat);
    if (o.pos) m.position.set(o.pos[0], o.pos[1], o.pos[2]);
    if (o.rot) m.rotation.set(o.rot[0], o.rot[1], o.rot[2]);
    if (o.scale) m.scale.set(o.scale[0], o.scale[1], o.scale[2]);
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  const joint = (parent, pos, rot) => {
    const g = new THREE.Group();
    g.position.set(pos[0], pos[1], pos[2]);
    if (rot) g.rotation.set(rot[0], rot[1], rot[2]);
    parent.add(g);
    return g;
  };

  // Rig: hips (root) -> chest (waist pivot, breathing) -> head pivot; arms from the chest.
  const hips = joint(grp, [0, 0.97, 0]);
  const chest = joint(hips, [0, 0.08, 0]);

  // Trousers: pelvis lathe with a belt.
  const pelvis = new THREE.LatheGeometry([
    new THREE.Vector2(0.001, -0.1), new THREE.Vector2(0.11, -0.085), new THREE.Vector2(0.13, -0.02),
    new THREE.Vector2(0.125, 0.04), new THREE.Vector2(0.115, 0.08),
  ], 40);
  pelvis.scale(1, 1, 0.66);
  fold(pelvis, 0.012, 5, () => 1);
  add(pelvis, mTrousers, hips);
  add(new THREE.TorusGeometry(0.118, 0.007, 8, 40), mBelt, hips, { pos: [0, 0.08, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.66] });

  // Legs: hip -> knee -> ankle, denim capsules and leather shoes with laces and soles.
  for (const s of [1, -1]) {
    const hip = joint(hips, [0.09 * s, -0.02, 0]);
    add(new THREE.CapsuleGeometry(0.078, 0.33, 10, 18), mTrousers, hip, { pos: [0, -0.24, 0] });
    const knee = joint(hip, [0, -0.48, 0]);
    add(new THREE.CapsuleGeometry(0.055, 0.34, 10, 18), mTrousers, knee, { pos: [0, -0.225, 0] });
    const ankle = joint(knee, [0, -0.46, 0]);
    add(new THREE.SphereGeometry(0.052, 22, 16), mSkin, ankle, { pos: [0, -0.01, 0], scale: [0.86, 0.5, 0.9] });
    add(new THREE.SphereGeometry(0.058, 24, 16), mShoe, ankle, { pos: [0, -0.04, 0.045], scale: [0.95, 0.82, 1.9] });
    add(new THREE.BoxGeometry(0.11, 0.022, 0.24), mSole, ankle, { pos: [0, -0.095, 0.05] });
    for (let k = 0; k < 3; k++) {
      add(new THREE.TorusGeometry(0.03, 0.0025, 4, 10), mTrim, ankle, { pos: [0, -0.02, 0.07 + k * 0.02], rot: [0.9, 0, 0], scale: [1, 1, 0.3] });
    }
  }

  // Torso: shirt lathe with a waist, folds, and a collar.
  const torsoProfile = [
    [0.1, -0.06], [0.112, 0.02], [0.118, 0.12], [0.13, 0.24], [0.158, 0.36],
    [0.17, 0.46], [0.165, 0.52], [0.14, 0.56], [0.09, 0.6], [0.05, 0.62],
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoProfile.map(([r, y]) => new THREE.Vector2(r * 1.02, y)), 40);
  torsoGeo.scale(1, 1, 0.64);
  fold(torsoGeo, 0.018, 6, (y) => (y < 0.2 ? 1 : 0.45));
  add(torsoGeo, mShirt, chest);
  const collar = new THREE.TorusGeometry(0.052, 0.008, 8, 28);
  add(collar, mShirt, chest, { pos: [0, 0.6, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.8] });

  // Neck.
  add(new THREE.CylinderGeometry(0.052, 0.06, 0.16, 24), mSkin, chest, { pos: [0, 0.6, 0] });

  // Arms: shoulder -> elbow -> wrist -> hand with five fingers of three phalanges and a thumb. A watch on the left wrist.
  const arms = [];
  for (const s of [1, -1]) {
    const shoulder = joint(chest, [0.2 * s, 0.5, 0], [0, 0, 0.12 * s]);
    add(new THREE.CapsuleGeometry(0.056, 0.2, 10, 16), mShirt, shoulder, { pos: [0, -0.15, 0] });
    const elbow = joint(shoulder, [0, -0.3, 0], [-0.18, 0, 0]);
    add(new THREE.CapsuleGeometry(0.044, 0.2, 10, 16), mSkin, elbow, { pos: [0, -0.14, 0] });
    add(new THREE.CapsuleGeometry(0.046, 0.12, 8, 14), mShirt, elbow, { pos: [0, -0.1, 0] });
    const wrist = joint(elbow, [0, -0.28, 0], [0.08, 0, 0]);
    add(new THREE.CapsuleGeometry(0.03, 0.04, 6, 12), mSkin, wrist, { pos: [0, -0.02, 0] });
    if (s === -1) {
      add(new THREE.TorusGeometry(0.036, 0.006, 8, 24), mTrim, wrist, { pos: [0, -0.03, 0], rot: [Math.PI / 2, 0, 0] });
      add(new THREE.CylinderGeometry(0.02, 0.02, 0.008, 20), mTrim, wrist, { pos: [0, -0.04, 0.034], rot: [Math.PI / 2, 0, 0] });
    }
    const hand = joint(wrist, [0, -0.05, 0]);
    add(new THREE.SphereGeometry(0.038, 18, 14), mSkin, hand, { pos: [0, -0.06, 0], scale: [1.05, 1.5, 0.55] });
    const fx = [-0.026, -0.009, 0.008, 0.024];
    const seg = [0.03, 0.022, 0.018];
    const rad = [0.0105, 0.0095, 0.0085];
    for (let f = 0; f < 4; f++) {
      let cur = joint(hand, [fx[f], -0.1, 0], [0.08, 0, 0]);
      for (let k = 0; k < 3; k++) {
        const L = seg[k] * (f === 3 ? 0.85 : 1);
        add(new THREE.CapsuleGeometry(rad[k], Math.max(0.001, L - 2 * rad[k]), 4, 10), mSkin, cur, { pos: [0, -L / 2, 0] });
        cur = joint(cur, [0, -L, 0], [0.18, 0, 0]);
      }
    }
    let thumb = joint(hand, [0.04 * s, -0.07, 0.012], [0.1, 0, -0.6 * s]);
    for (let k = 0; k < 2; k++) {
      const L = k === 0 ? 0.03 : 0.024;
      add(new THREE.CapsuleGeometry(0.0115, Math.max(0.001, L - 0.023), 4, 10), mSkin, thumb, { pos: [0, -L / 2, 0] });
      thumb = joint(thumb, [0, -L, 0], [0.2, 0, 0]);
    }
    arms.push(shoulder);
  }

  // Head: pivot at the top of the neck. Skin skull, ears, nose, lips, brow ridge, eyes, short hair.
  const R = 0.118;
  const headPivot = joint(chest, [0, 0.66, 0]);
  const headMesh = add(headGeometry(THREE, R), mSkin, headPivot);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(R * 1.05, 48, 28, 0, TAU, 0, 1.2), mHairCap);
  cap.scale.set(0.92, 1.12, 1.0);
  cap.position.y = 0.003;
  headPivot.add(cap);

  for (const s of [1, -1]) {
    add(new THREE.SphereGeometry(0.024, 14, 12), mSkin, headPivot, { pos: [0.1 * s, -0.005, -0.004], scale: [0.5, 1.2, 0.8] });
  }
  add(new THREE.SphereGeometry(0.018, 14, 12), mSkin, headPivot, { pos: [0, -0.034, 0.122], scale: [0.75, 1.15, 1.05] });
  const lip = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.026, -0.072, 0.093), new THREE.Vector3(0, -0.078, 0.103), new THREE.Vector3(0.026, -0.072, 0.093),
  );
  headPivot.add(new THREE.Mesh(new THREE.TubeGeometry(lip, 16, 0.0062, 6, false), mLip));
  const lip2 = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.022, -0.086, 0.09), new THREE.Vector3(0, -0.092, 0.098), new THREE.Vector3(0.022, -0.086, 0.09),
  );
  headPivot.add(new THREE.Mesh(new THREE.TubeGeometry(lip2, 16, 0.0048, 6, false), mLip));

  // Eyes, with a brow ridge above each one.
  const eyes = [];
  for (const s of [1, -1]) {
    const eye = joint(headPivot, [0.042 * s, 0.012, 0.11]);
    const sc = add(new THREE.SphereGeometry(0.0195, 24, 16), mWhite, eye, { scale: [1, 1, 0.55] });
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.0105, 40), mIris);
    iris.position.z = 0.0105;
    eye.add(iris);
    const lash = [];
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI * (0.08 + (0.84 * i) / 12);
      lash.push(new THREE.Vector3(0.0215 * Math.cos(a), 0.0195 * Math.sin(a), 0.004));
    }
    eye.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lash), 24, 0.0024, 6, false), mTrim));
    eyes.push(eye);
    sc.name = 'eye';
    const brow = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0.012 * s, 0.038, 0.117), new THREE.Vector3(0.046 * s, 0.05, 0.121), new THREE.Vector3(0.076 * s, 0.04, 0.108),
    );
    headPivot.add(new THREE.Mesh(new THREE.TubeGeometry(brow, 12, 0.0045, 5, false), mHairCap));
  }

  // Short hair: about two hundred strand ribbons over the scalp, from the hairline back and up to the crown.
  const hairCount = phone ? P.phoneHair : P.heroHair;
  const cA = new THREE.Color(P.hair);
  const cB = new THREE.Color(P.hair).lerp(new THREE.Color('#000000'), 0.1);
  const strands = [];
  for (let i = 0; i < hairCount; i++) {
    const th = 0.25 + rand() * 1.1;
    const ph = rand() * TAU;
    const k = R * 1.04;
    const root = new THREE.Vector3(k * Math.sin(th) * Math.sin(ph) * 0.92, k * Math.cos(th) * 1.12, k * Math.sin(th) * Math.cos(ph));
    const outward = root.clone().normalize();
    const dir = outward.multiplyScalar(0.4).add(new THREE.Vector3(0, 0.3, 0)).normalize();
    const len = 0.03 + rand() * 0.04;
    const pts = [];
    for (let j = 0; j <= 5; j++) {
      const t = j / 5;
      const p = root.clone().addScaledVector(dir, len * t);
      p.y += 0.004 * t * (rand() - 0.5);
      pts.push(p);
    }
    strands.push({ pts, w0: 0.0055 + rand() * 0.002, c0: cA, c1: cB });
  }
  const hairMesh = new THREE.Mesh(strandGeometry(THREE, strands), mHair);
  headPivot.add(hairMesh);

  // Hands and forearms are skin; the shirt sleeves cover the upper arms.
  void headMesh;

  // Idle motion: breathing, blinking, a slight head turn and arm sway.
  grp.userData.update = (t) => {
    const breath = Math.sin(t * 1.9);
    chest.scale.set(1 + 0.003 * breath, 1 + 0.008 * breath, 1 + 0.003 * breath);
    headPivot.rotation.y = 0.1 * Math.sin(t * 0.37);
    headPivot.rotation.x = 0.02 * Math.sin(t * 0.52 + 1);
    const bp = t % 4.1;
    const blink = bp < 0.14 ? 1 - Math.abs(bp - 0.07) / 0.07 : 0;
    for (const e of eyes) e.scale.y = 1 - 0.9 * blink;
    const sway = 0.02 * Math.sin(t * 1.1);
    arms[0].rotation.z = 0.12 + sway;
    arms[1].rotation.z = -(0.12 + sway);
    hips.rotation.y = 0.025 * Math.sin(t * 0.45);
  };

  return grp;
}
