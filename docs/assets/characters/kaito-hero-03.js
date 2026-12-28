// Kaito: hero face and close-up, batch 3. Original code, MIT. Imports nothing: THREE is passed in.
// Batch 3 fixes: the head is shaped (narrower chin, flatter back of the skull, cheek fullness) instead of a plain
// ball; hair strands are thinner and more numerous in hero mode; the skin sheen is softer; the hair casts a shadow on the face.
// Hero mode (desktop): full strand count, finer spheres, 256 px skin and weave maps.
// Phone mode (lighter): fewer strands, coarser spheres, 64 px maps.
// Skin is MeshPhysicalMaterial with a sheen tint. It is NOT true subsurface scattering: three.js
// has no SSS in this build, so the warm edge glow is approximated.

export const meta = {
  id: 'kaito-hero-03',
  name: 'Kaito, shaped head, thin hair and hair shadow',
  role: 'Characters',
  agent: 'Kaito',
  batch: 3,
  view: '3d',
  tags: ['character', 'face', 'eyes', 'hair', 'instanced', 'cloth', 'close-up'],
  original: true,
  license: 'MIT',
  description: 'Kaito redone for close-ups. Skin with a pore and micro-wrinkle normal map, a warm sheen approximation (not real subsurface scattering), oil shine only on the forehead and nose. Eyes with a cornea layer, iris depth, pupil, catchlight, wet tear line, faint red veins and single lashes. Hair as instanced strands. Relaxed arms, elbow and knee folds, a woven jacket. Hero mode on desktop, lighter mode on phones (fewer strands, smaller maps).',
  materials: [
    'MeshPhysicalMaterial (skin, sheen approximation, pore normal)',
    'MeshPhysicalMaterial (cornea, clearcoat)',
    'MeshBasicMaterial (iris and pupil textures)',
    'MeshToonMaterial (hair instanced strands, 3-step ramp)',
    'MeshPhysicalMaterial (woven jacket, sheen)',
  ],
  sources: [],
  fonts: [],
  pbr: {
    normalStrength: 0.8,
    maps: {
      skin: ['normal'],
      'woven jacket': ['normal'],
      iris: ['albedo'],
    },
  },
  presets: ['golden-hour', 'overcast'],
  params: {
    mode: 'hero', skin: '#f2c7a5', hair: '#2b2e4f', jacket: '#3a4f8c', pants: '#262a3d', shoes: '#f0f0f0',
    pupil: 0.42, seed: 3, heroStrands: 260, phoneStrands: 64,
  },
  camera: { pos: [0.75, 2.12, 1.25], target: [0, 1.96, 0.12] },
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

// Seamless value noise on a lattice of p cells, so the textures tile.
function hash(ix, iy, seed) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function vnoise(x, y, p, seed) {
  const xi = Math.floor(x); const yi = Math.floor(y);
  const fx = x - xi; const fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx); const sy = fy * fy * (3 - 2 * fy);
  const x0 = ((xi % p) + p) % p; const y0 = ((yi % p) + p) % p;
  const x1 = (x0 + 1) % p; const y1 = (y0 + 1) % p;
  const a = hash(x0, y0, seed); const b = hash(x1, y0, seed);
  const c = hash(x0, y1, seed); const d = hash(x1, y1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

// Skin micro-relief: pores (small dots), fine lines and a little peach fuzz in the height.
function skinNormalTexture(THREE, S, seed) {
  const H = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S; const v = y / S;
      const pore = vnoise(u * 64, v * 64, 64, seed + 1);
      const lines = vnoise(u * 12, v * 24, 12, seed + 2);
      const fuzz = vnoise(u * 128, v * 128, 128, seed + 3);
      H[y * S + x] = 0.55 * (pore > 0.82 ? 0 : 1) + 0.3 * lines + 0.15 * fuzz;
    }
  }
  const data = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = y * S + x;
      const l = y * S + ((x - 1 + S) % S); const r = y * S + ((x + 1) % S);
      const up = ((y - 1 + S) % S) * S + x; const dn = ((y + 1) % S) * S + x;
      const dx = (H[r] - H[l]) * 0.5 * 0.9; const dy = (H[dn] - H[up]) * 0.5 * 0.9;
      const len = Math.hypot(dx, dy, 1);
      data[i * 4] = Math.round((-dx / len * 0.5 + 0.5) * 255);
      data[i * 4 + 1] = Math.round((-dy / len * 0.5 + 0.5) * 255);
      data[i * 4 + 2] = Math.round((1 / len * 0.5 + 0.5) * 255);
      data[i * 4 + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

// Jacket weave: a simple over-under pattern in the normal map.
function weaveNormalTexture(THREE, S) {
  const data = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S; const v = y / S;
      const dx = Math.cos(Math.PI * 8 * u) * Math.sin(Math.PI * 8 * v) * 0.6;
      const dy = Math.sin(Math.PI * 8 * u) * Math.cos(Math.PI * 8 * v) * 0.6;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * S + x) * 4;
      data[i] = Math.round((-dx / len * 0.5 + 0.5) * 255);
      data[i + 1] = Math.round((-dy / len * 0.5 + 0.5) * 255);
      data[i + 2] = Math.round((1 / len * 0.5 + 0.5) * 255);
      data[i + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.needsUpdate = true;
  return t;
}

// Iris: a radial texture with a dark outer ring (depth) and fibres, pupil in the centre.
function irisTexture(THREE, S, hex) {
  const data = new Uint8Array(S * S * 4);
  const base = new THREE.Color(hex);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = (x / S - 0.5) * 2; const dy = (y / S - 0.5) * 2;
      const r = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      const fib = 0.75 + 0.25 * Math.sin(ang * 36 + Math.sin(r * 20) * 0.8);
      const ring = 1 - 0.55 * clamp01((r - 0.55) / 0.45);
      const pupil = r < 0.42 ? 0.1 : 1;
      const i = (y * S + x) * 4;
      const a = (r > 1 ? 0 : 255);
      data[i] = Math.round(clamp01(base.r * fib * ring * pupil) * 255);
      data[i + 1] = Math.round(clamp01(base.g * fib * ring * pupil) * 255);
      data[i + 2] = Math.round(clamp01(base.b * fib * ring * pupil) * 255);
      data[i + 3] = a;
    }
  }
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function toonGradient(THREE, steps) {
  const data = new Uint8Array(steps);
  for (let i = 0; i < steps; i++) data[i] = Math.round(255 * (0.35 + 0.65 * (i / (steps - 1))));
  const tex = new THREE.DataTexture(data, steps, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter; tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false; tex.needsUpdate = true;
  return tex;
}

export function build(THREE, params = {}) {
  const P = { ...meta.params, ...params };
  const rnd = mulberry32(P.seed);
  const phone = P.mode === 'phone' || (typeof globalThis.matchMedia === 'function' && globalThis.matchMedia('(max-width: 700px), (pointer: coarse)').matches);
  const tex = phone ? 64 : 256;
  const seg = phone ? { body: 24, head: 28, eye: 14 } : { body: 48, head: 56, eye: 28 };
  const strandCount = phone ? P.phoneStrands : P.heroStrands;

  const g = new THREE.Group();
  g.name = 'kaito-02';
  g.userData.label = phone
    ? 'Mode: phone (lighter). ' + strandCount + ' hair strands, 64 px maps.'
    : 'Mode: hero (desktop). ' + strandCount + ' hair strands, 256 px maps.';

  const skinNormal = skinNormalTexture(THREE, tex, P.seed);
  const weave = weaveNormalTexture(THREE, phone ? 32 : 128);

  const skin = new THREE.MeshPhysicalMaterial({
    name: 'skin', color: P.skin, roughness: 0.6, metalness: 0, ior: 1.4, specularIntensity: 0.3,
    normalMap: skinNormal, normalScale: new THREE.Vector2(0.8, 0.8),
    sheen: 0.2, sheenColor: new THREE.Color('#ffb08a'), sheenRoughness: 0.5,
  });
  const jacketMat = new THREE.MeshPhysicalMaterial({
    name: 'woven jacket',
    color: P.jacket, roughness: 0.8, sheen: 0.6, sheenColor: new THREE.Color('#9fb4e0'), sheenRoughness: 0.6,
    normalMap: weave, normalScale: new THREE.Vector2(0.6, 0.6),
  });
  const pantsMat = new THREE.MeshPhysicalMaterial({ color: P.pants, roughness: 0.8, sheen: 0.4, sheenRoughness: 0.6, normalMap: weave, normalScale: new THREE.Vector2(0.4, 0.4) });
  const shoeMat = new THREE.MeshPhysicalMaterial({ color: P.shoes, roughness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.2 });
  const grad = toonGradient(THREE, 3);
  const hairMat = new THREE.MeshStandardMaterial({ name: 'hair strands', color: P.hair, roughness: 0.5, metalness: 0, sheen: 0.3, sheenRoughness: 0.5 });
  const creaseMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(P.jacket).multiplyScalar(0.6), roughness: 0.9 });

  const part = (geo, mat, x, y, z, name) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.name = name;
    m.castShadow = true; m.receiveShadow = true;
    g.add(m); return m;
  };

  // Torso and hips.
  const torsoPts = [[0.001, 0], [0.2, 0.0], [0.27, 0.12], [0.285, 0.3], [0.255, 0.46], [0.215, 0.6], [0.16, 0.7], [0.095, 0.77], [0.001, 0.8]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  part(new THREE.LatheGeometry(torsoPts, seg.body), jacketMat, 0, 0.95, 0, 'torso');
  part(new THREE.CylinderGeometry(0.26, 0.2, 0.2, seg.body), pantsMat, 0, 0.9, 0, 'hips');
  part(new THREE.TorusGeometry(0.12, 0.035, 14, seg.body), jacketMat, 0, 1.74, 0, 'collar').rotation.x = Math.PI / 2;
  part(new THREE.CapsuleGeometry(0.09, 0.1, 6, 14), skin, 0, 1.8, 0, 'neck');

  for (const s of [-1, 1]) {
    const side = s < 0 ? 'L' : 'R';
    // Relaxed legs: a slight stance and a knee crease.
    const leg = part(new THREE.CapsuleGeometry(0.1, 0.62, 8, 16), pantsMat, s * 0.13, 0.5, 0.02, 'leg' + side);
    leg.rotation.z = -s * 0.04;
    part(new THREE.TorusGeometry(0.1, 0.012, 8, seg.body), creaseMat, s * 0.13, 0.5, 0.1, 'kneeCrease' + side).rotation.x = Math.PI / 2;
    part(new THREE.BoxGeometry(0.2, 0.13, 0.36), shoeMat, s * 0.13, 0.065, 0.06, 'shoe' + side);
    // Relaxed arms: the elbow is bent a little forward, the hand rests near the hip.
    const upper = part(new THREE.CapsuleGeometry(0.085, 0.34, 8, 14), jacketMat, s * 0.4, 1.42, 0, 'upperArm' + side);
    upper.rotation.set(0.12, 0, -s * 0.14);
    part(new THREE.TorusGeometry(0.08, 0.01, 8, seg.body), creaseMat, s * 0.36, 1.2, 0.0, 'elbowFold' + side).rotation.set(0, Math.PI / 2, 0);
    const fore = part(new THREE.CapsuleGeometry(0.07, 0.36, 8, 14), skin, s * 0.44, 1.02, 0.1, 'forearm' + side);
    fore.rotation.set(-0.45, 0, -s * 0.1);
    part(new THREE.SphereGeometry(0.085, 20, 16), skin, s * 0.44, 0.84, 0.18, 'hand' + side);
    part(new THREE.SphereGeometry(0.05, 16, 12), skin, s * 0.235, 1.97, 0, 'ear' + side);
  }

  // Head with a slight tilt, so the face is not dead-on.
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.98, 0);
  headPivot.rotation.z = 0.05;
  headPivot.name = 'headPivot';
  g.add(headPivot);
  // Shaped head: start from a sphere, then narrow the chin, flatten the back of the skull and add cheek fullness.
  const headGeo = new THREE.SphereGeometry(0.24, seg.head, seg.head * 3 / 4);
  const hp = headGeo.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    let x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i);
    const t = Math.min(1, Math.max(0, -y / 0.24));
    const chin = 1 - 0.3 * Math.pow(t, 1.6);
    x *= chin;
    z *= chin;
    if (z < 0) z *= 0.9;
    x *= 1 + 0.05 * Math.exp(-Math.pow((y + 0.02) / 0.1, 2));
    z += y > -0.05 && z > 0 ? 0.012 : 0;
    hp.setXYZ(i, x, y, z);
  }
  headGeo.computeVertexNormals();
  const head = new THREE.Mesh(headGeo, skin);
  head.scale.set(1, 1.08, 1); head.name = 'head';
  head.castShadow = true;
  headPivot.add(head);

  // Hair cap, fitted to the skull.
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.256, seg.head, seg.head * 3 / 4, 0, Math.PI * 2, 0, 1.05), hairMat);
  cap.scale.set(1.02, 1.08, 1.02); cap.position.set(0, 0.04, -0.01); cap.name = 'hairCap';
  cap.castShadow = true;
  headPivot.add(cap);

  // Forehead and nose oil shine: a faint glossy shell, only over those areas.
  const shineMat = new THREE.MeshPhysicalMaterial({ color: P.skin, transparent: true, opacity: 0.16, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1, depthWrite: false });
  const foreheadShine = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16, -0.6, 1.2, 0.5, 0.55), shineMat);
  foreheadShine.position.set(0, 0.1, 0.035); foreheadShine.name = 'foreheadShine';
  headPivot.add(foreheadShine);
  const noseShine = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), shineMat);
  noseShine.position.set(0, -0.02, 0.245); noseShine.scale.set(0.9, 1.4, 0.8); noseShine.name = 'noseShine';
  headPivot.add(noseShine);

  // Nose and mouth.
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 10), skin);
  nose.position.set(0, -0.03, 0.238); nose.scale.set(1, 1.2, 0.8); nose.name = 'nose';
  headPivot.add(nose);
  const lipMat = new THREE.MeshPhysicalMaterial({ color: '#b5524f', roughness: 0.35, clearcoat: 0.4, clearcoatRoughness: 0.2 });
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 8, 20, Math.PI), lipMat);
  lip.position.set(0, -0.1, 0.228); lip.rotation.z = Math.PI; lip.name = 'mouth';
  headPivot.add(lip);

  // Eyes: sclera, iris with depth, pupil, cornea, catchlight, wet tear line, veins, lashes.
  const irisTex = irisTexture(THREE, phone ? 64 : 128, '#3b6fa8');
  const scleraMat = new THREE.MeshPhysicalMaterial({ color: '#f4f1ef', roughness: 0.25, clearcoat: 0.3 });
  const irisMat = new THREE.MeshBasicMaterial({ map: irisTex, transparent: true, alphaTest: 0.5 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#07070c' });
  const corneaMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.12, roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0.02, ior: 1.376, depthWrite: false });
  const catchMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const tearMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transparent: true, opacity: 0.55, depthWrite: false });
  const veinMat = new THREE.MeshBasicMaterial({ color: '#b53a3a', transparent: true, opacity: 0.55 });
  const lashMat = new THREE.MeshBasicMaterial({ color: '#15121c' });
  const pupilScale = P.pupil;

  for (const s of [-1, 1]) {
    const side = s < 0 ? 'L' : 'R';
    const ex = s * 0.088; const ey = 0.012; const ez = 0.205;
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.05, seg.eye, seg.eye * 0.75), scleraMat);
    sclera.position.set(ex, ey, ez); sclera.scale.set(1.05, 1.02, 0.85); sclera.name = 'sclera' + side;
    headPivot.add(sclera);
    // Iris sits just in front of the sclera; depth comes from the dark outer ring.
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.03, seg.eye), irisMat);
    iris.position.set(ex, ey - 0.002, ez + 0.046); iris.name = 'iris' + side;
    headPivot.add(iris);
    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.03 * pupilScale, seg.eye), pupilMat);
    pupil.position.set(iris.position.x, iris.position.y, iris.position.z + 0.001);
    pupil.rotation.copy(iris.rotation); pupil.name = 'pupil' + side;
    headPivot.add(pupil);
    const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.036, seg.eye, seg.eye * 0.75, 0, Math.PI * 2, 0, Math.PI / 2.4), corneaMat);
    cornea.position.set(ex, ey, ez + 0.03); cornea.rotation.x = Math.PI / 2; cornea.name = 'cornea' + side;
    headPivot.add(cornea);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), catchMat);
    glint.position.set(ex + s * 0.014, ey + 0.016, ez + 0.05); glint.name = 'catchlight' + side;
    headPivot.add(glint);
    // Wet tear line on the lower lid.
    const tear = new THREE.Mesh(new THREE.TorusGeometry(0.047, 0.0035, 6, seg.eye, Math.PI * 0.9), tearMat);
    tear.position.set(ex, ey - 0.005, ez + 0.005); tear.rotation.set(Math.PI / 2 + 0.2, 0, Math.PI + 0.1); tear.name = 'tearLine' + side;
    headPivot.add(tear);
    // Faint red veins on the sclera.
    for (let k = 0; k < 3; k++) {
      const a = (k - 1) * 0.5 + 0.2;
      const pts = [new THREE.Vector3(ex + s * 0.02, ey + 0.012, ez + 0.035), new THREE.Vector3(ex + s * (0.03 + 0.01 * k), ey + 0.012 + 0.01 * Math.sin(a), ez + 0.04)];
      const vein = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(pts[0], pts[1]), 2, 0.0014, 4, false), veinMat);
      headPivot.add(vein);
    }
    // Individual upper lashes along an arc above the eye.
    const lashCount = phone ? 6 : 12;
    for (let k = 0; k < lashCount; k++) {
      const t = (k / (lashCount - 1)) * Math.PI * 0.9 + Math.PI * 0.05;
      const ax = ex + s * 0.052 * Math.cos(t) * -1;
      const ay = ey + 0.034 * Math.sin(t) * 0.9;
      const az = ez + 0.012;
      const len = 0.02 + 0.006 * rnd();
      const dir = new THREE.Vector3(s * -0.4 * Math.cos(t), 0.9 * Math.sin(t) + 0.3, 0.3).normalize();
      const lash = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0008, len, 4), lashMat);
      lash.position.set(ax, ay, az).addScaledVector(dir, len / 2);
      lash.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      headPivot.add(lash);
    }
    // Brow.
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 0.02), hairMat);
    brow.position.set(ex, 0.085, 0.205); brow.rotation.z = s * 0.12; brow.name = 'brow' + side;
    headPivot.add(brow);
  }

  // Hair: instanced strands. One strand is built once, then placed many times with
  // a random azimuth, length, tilt and colour. Hero mode uses more strands.
  const centre = new THREE.Vector3(0, 0, 0);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const base = [V(0, 0, 0), V(0, -0.12, 0.05), V(0, -0.36, 0.1), V(0, -0.62, 0.06)];
  const strandCurve = new THREE.CatmullRomCurve3(base);
  const strandGeo = new THREE.TubeGeometry(strandCurve, phone ? 6 : 12, 0.013, phone ? 4 : 5, false);
  const hairInst = new THREE.InstancedMesh(strandGeo, hairMat, strandCount);
  hairInst.name = 'hairStrands';
  hairInst.castShadow = true;
  const m4 = new THREE.Matrix4(); const q = new THREE.Quaternion(); const sc = new THREE.Vector3();
  const pos = new THREE.Vector3(); const up = new THREE.Vector3(0, 1, 0);
  const cLight = new THREE.Color(P.hair).lerp(new THREE.Color('#ffffff'), 0.2);
  const cDark = new THREE.Color(P.hair).multiplyScalar(0.6);
  const tint = new THREE.Color();
  for (let i = 0; i < strandCount; i++) {
    // Back and side: azimuth from about 80 to 280 degrees, phi from the crown down.
    const az = Math.PI * 0.45 + rnd() * Math.PI * 1.1;
    const phi = 0.55 + rnd() * 0.7;
    const n = V(Math.sin(phi) * Math.sin(az), Math.cos(phi), Math.sin(phi) * Math.cos(az));
    // Positions are in head space (the head pivot sits at the head centre).
    pos.copy(n).multiplyScalar(0.235);
    // The strand lies along the skull, falling down, with a small outward lift.
    const down = V(0, -1, 0);
    const lay = down.clone().addScaledVector(n, -down.dot(n)).addScaledVector(n, 0.12).normalize();
    q.setFromUnitVectors(down, lay);
    const len = 0.6 + rnd() * 0.25;
    sc.set(0.8 + rnd() * 0.4, len, 0.8 + rnd() * 0.4);
    m4.compose(pos, q, sc);
    hairInst.setMatrixAt(i, m4);
    tint.copy(cDark).lerp(cLight, rnd());
    hairInst.setColorAt(i, tint);
  }
  hairInst.instanceMatrix.needsUpdate = true;
  if (hairInst.instanceColor) hairInst.instanceColor.needsUpdate = true;
  // Strands are part of the head, so they follow the head tilt.
  headPivot.add(hairInst);

  // Ponytail: a few longer strands from the back of the crown.
  const tailPts = [V(0, 2.12, -0.2), V(0, 2.0, -0.36), V(0.02, 1.8, -0.46), V(0.0, 1.55, -0.44), V(0.0, 1.32, -0.38)];
  const tailGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tailPts), phone ? 8 : 20, 0.03, phone ? 4 : 8, false);
  const tail = new THREE.Mesh(tailGeo, hairMat);
  tail.name = 'ponytail'; tail.castShadow = true;
  g.add(tail);

  // No inked outline in this batch: the toon outline shell from batch 1 is not used here.
  // The soft edge comes from the lighting preset's rim light.
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
