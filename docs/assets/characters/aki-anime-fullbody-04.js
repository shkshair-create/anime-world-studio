// Aki: anime full-body character, batch 4. Original code, MIT. Imports nothing: THREE is passed in.
// Cel shading (MeshToonMaterial with a three-step ramp), inverted-hull outlines, a layered iris drawn on a canvas,
// strand-clump hair as tapered ribbons, a jointed rig with breathing, blinking and head sway.
// Hero mode (desktop): 120 hair clumps, 256 px iris map. Phone mode (lighter): 46 clumps, 128 px iris map.
// Only the iris is a real built map (albedo). The toon body uses no PBR maps, so none are declared for it.

export const meta = {
  id: 'aki-anime-fullbody-04',
  name: 'Aki, anime full-body character',
  role: 'Characters',
  agent: 'Kaito',
  batch: 4,
  view: '3d',
  tags: ['character', 'anime', 'full body', 'rig', 'toon', 'outline', 'eyes', 'hair', 'cloth'],
  original: true,
  license: 'MIT',
  description: 'Aki is an original anime full-body figure about 1.7 units tall, with a jointed rig. Cel shading uses a three-step toon ramp and an inverted-hull outline. The eyes have a sclera, a layered iris with fibres, a pupil and two catchlights, plus an upper lash line; they blink. The hair is made of strand clumps in root-to-tip colour, with bangs, side locks, long back hair and a ponytail. The head has a jaw and chin shape, small nose and mouth, and brows. The jacket has fold displacement and a zip. Idle motion: breathing, blinking, head turn and arm sway. Hero mode on desktop, lighter mode on phones.',
  materials: [
    'MeshToonMaterial (skin, jacket, trousers, shoes, hair cap, lips; three-step gradient map)',
    'MeshToonMaterial (vertex-coloured hair strand clumps)',
    'MeshBasicMaterial (iris, canvas albedo map, alpha cut-out)',
    'ShaderMaterial (inverted-hull outline shell, back faces)',
  ],
  sources: [],
  fonts: [],
  pbr: {
    maps: {
      iris: ['albedo'],
    },
  },
  presets: ['golden-hour', 'overcast'],
  params: {
    mode: 'hero', skin: '#f6d2b8', hair: '#2a2f5a', hairTip: '#6478c4', jacket: '#3d5aa8', pants: '#262a3d',
    shoes: '#f2f2f2', eyeA: '#2f6fb0', eyeB: '#8fe0d6', seed: 4, heroClumps: 120, phoneClumps: 46,
  },
  camera: { pos: [1.5, 1.4, 4.3], target: [0, 0.92, 0] },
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

// Three flat steps for the toon look: shadow, mid, light.
function rampTexture(THREE) {
  const t = new THREE.DataTexture(new Uint8Array([90, 175, 255]), 3, 1, THREE.RedFormat);
  t.minFilter = THREE.NearestFilter;
  t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

// Layered iris: dark limbal ring, coloured gradient, fibre strokes, pupil, two catchlights.
function irisTexture(THREE, colA, colB, S) {
  const cv = document.createElement('canvas');
  cv.width = S;
  cv.height = S;
  const g = cv.getContext('2d');
  const c = S / 2;
  g.clearRect(0, 0, S, S);
  g.fillStyle = '#0c1424';
  g.beginPath(); g.arc(c, c, c - 1, 0, TAU); g.fill();
  const grad = g.createRadialGradient(c, c, S * 0.12, c, c, c - S * 0.03);
  grad.addColorStop(0, colB);
  grad.addColorStop(0.55, colA);
  grad.addColorStop(1, '#14284a');
  g.fillStyle = grad;
  g.beginPath(); g.arc(c, c, c - S * 0.03, 0, TAU); g.fill();
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * TAU;
    g.strokeStyle = i % 3 ? 'rgba(255,255,255,0.10)' : 'rgba(10,20,40,0.22)';
    g.lineWidth = S / 128;
    g.beginPath();
    g.moveTo(c + Math.cos(a) * S * 0.16, c + Math.sin(a) * S * 0.16);
    g.lineTo(c + Math.cos(a) * (c - S * 0.07), c + Math.sin(a) * (c - S * 0.07));
    g.stroke();
  }
  g.fillStyle = '#05070c';
  g.beginPath(); g.arc(c, c, S * 0.13, 0, TAU); g.fill();
  g.fillStyle = '#ffffff';
  g.beginPath(); g.ellipse(c + S * 0.12, c - S * 0.13, S * 0.08, S * 0.06, 0, 0, TAU); g.fill();
  g.beginPath(); g.arc(c - S * 0.16, c + S * 0.15, S * 0.035, 0, TAU); g.fill();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Inverted hull: the back faces pushed out along the normal give a dark outline behind the toon surface.
function outlineMat(THREE, width, color) {
  const m = new THREE.ShaderMaterial({
    uniforms: { w: { value: width }, c: { value: new THREE.Color(color) } },
    vertexShader: 'uniform float w; void main() { vec3 p = position + normal * w; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'uniform vec3 c; void main() { gl_FragColor = vec4(c, 1.0); }',
    side: THREE.BackSide,
  });
  m.userData.outline = true;
  return m;
}

// Strand clump: a tapered ribbon along a path. Vertex colours run from root colour to tip colour.
function ribbonGeometry(THREE, strands, center) {
  const pos = [];
  const col = [];
  const idx = [];
  let base = 0;
  const T = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const off = new THREE.Vector3();
  for (const s of strands) {
    const n = s.pts.length;
    for (let i = 0; i < n; i++) {
      const a = s.pts[Math.max(0, i - 1)];
      const b = s.pts[Math.min(n - 1, i + 1)];
      T.subVectors(b, a).normalize();
      N.subVectors(s.pts[i], center).normalize();
      B.crossVectors(T, N).normalize();
      const t = i / (n - 1);
      const w = s.w0 * (1 - 0.8 * t);
      off.copy(B).multiplyScalar(w * 0.5);
      const p = s.pts[i];
      pos.push(p.x + off.x, p.y + off.y, p.z + off.z, p.x - off.x, p.y - off.y, p.z - off.z);
      const c = s.c0.clone().lerp(s.c1, t);
      col.push(c.r, c.g, c.b, c.r, c.g, c.b);
    }
    for (let i = 0; i < n - 1; i++) {
      const a = base + i * 2;
      const b = a + 2;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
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

// One strand clump: a curve from the root that falls under a little gravity and curls sideways.
function clumpPath(THREE, root, dir, len, curl, rand, segs, w0, c0, c1) {
  const d = dir.clone().normalize();
  const side = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize();
  const ph = rand() * TAU;
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = root.clone().addScaledVector(d, len * t);
    p.y -= 0.6 * len * t * t;
    p.addScaledVector(side, curl * Math.sin(t * 4 + ph) * t);
    pts.push(p);
  }
  return { pts, w0, c0, c1 };
}

// Bend the head sphere into a jaw and chin, flatten the back of the skull, and make it taller.
function headGeometry(THREE, R) {
  const g = new THREE.SphereGeometry(R, 48, 36);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i);
    let y = p.getY(i);
    let z = p.getZ(i);
    const yn = y / R;
    if (yn < 0) {
      const s = Math.min(1, -yn);
      x *= 1 - 0.28 * Math.pow(s, 1.3);
      z *= 1 - 0.1 * s;
      if (yn < -0.5 && z > 0) z *= 1.03;
    }
    if (z < 0 && yn > 0) z *= 0.94;
    x *= 1.0;
    y *= 1.08;
    z *= 0.96;
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

// Cloth folds: small radial waves around the torso, stronger on the lower part.
function fold(geom, amp, freq, weight) {
  const p = geom.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const a = Math.atan2(z, x);
    const k = 1 + amp * weight(y) * Math.sin(a * freq + y * 11);
    p.setX(i, x * k);
    p.setZ(i, z * k);
  }
  p.needsUpdate = true;
  geom.computeVertexNormals();
}

export function build(THREE, params = {}) {
  const P = { ...meta.params, ...params };
  const phone = P.mode === 'phone' || (typeof globalThis.matchMedia === 'function' && globalThis.matchMedia('(max-width: 700px), (pointer: coarse)').matches);
  const rand = rng(P.seed);
  const ramp = rampTexture(THREE);
  const R = 0.165;

  const grp = new THREE.Group();
  grp.name = meta.id;
  grp.userData.label = phone
    ? 'Mode: phone (lighter). Fewer hair clumps and a 128 px iris map.'
    : 'Mode: hero (desktop). 120 hair clumps and a 256 px iris map.';

  const olCache = new Map();
  const olMat = (w) => {
    if (!olCache.has(w)) olCache.set(w, outlineMat(THREE, w, '#1b1a2e'));
    return olCache.get(w);
  };
  const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color: new THREE.Color(color), gradientMap: ramp, ...extra });
  const mSkin = toon(P.skin);
  const mHair = toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide });
  const mHairCap = toon(P.hair);
  const mJacket = toon(P.jacket);
  const mJacketIn = toon('#e9edf7');
  const mPants = toon(P.pants);
  const mShoe = toon(P.shoes);
  const mSole = toon('#2a2c3a');
  const mWhite = toon('#e9f0fa');
  const mDark = toon('#1d1f2e');
  const mLip = toon('#d9707a');
  const mZip = toon('#3a3f5c');
  const mIris = new THREE.MeshBasicMaterial({
    map: irisTexture(THREE, P.eyeA, P.eyeB, phone ? 128 : 256),
    transparent: true,
    alphaTest: 0.4,
  });

  const add = (geom, mat, parent, o = {}) => {
    const m = new THREE.Mesh(geom, mat);
    if (o.pos) m.position.set(o.pos[0], o.pos[1], o.pos[2]);
    if (o.rot) m.rotation.set(o.rot[0], o.rot[1], o.rot[2]);
    if (o.scale) m.scale.set(o.scale[0], o.scale[1], o.scale[2]);
    parent.add(m);
    const w = o.ol === undefined ? 0.0035 : o.ol;
    if (w > 0) m.add(new THREE.Mesh(geom, olMat(w)));
    return m;
  };
  const joint = (parent, pos, rot) => {
    const g = new THREE.Group();
    g.position.set(pos[0], pos[1], pos[2]);
    if (rot) g.rotation.set(rot[0], rot[1], rot[2]);
    parent.add(g);
    return g;
  };

  // Rig: hips (root) -> chest (waist pivot, breathing) -> head pivot, shoulders.
  const hips = joint(grp, [0, 0.92, 0]);
  const chest = joint(hips, [0, 0.08, 0]);

  // Trousers at the hips.
  const pelvisGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.001, -0.085), new THREE.Vector2(0.1, -0.07), new THREE.Vector2(0.116, -0.01),
    new THREE.Vector2(0.112, 0.05), new THREE.Vector2(0.1, 0.085),
  ], 32);
  pelvisGeo.scale(1, 1, 0.7);
  add(pelvisGeo, mPants, hips, { pos: [0, 0, 0], ol: 0.0032 });

  // Legs: hip -> knee -> ankle, each a capsule, then a shoe.
  const legs = [];
  for (const s of [1, -1]) {
    const hip = joint(hips, [0.075 * s, -0.03, 0]);
    add(new THREE.CapsuleGeometry(0.068, 0.28, 8, 16), mPants, hip, { pos: [0, -0.21, 0] });
    const knee = joint(hip, [0, -0.42, 0]);
    add(new THREE.CapsuleGeometry(0.05, 0.3, 8, 16), mPants, knee, { pos: [0, -0.2, 0] });
    const ankle = joint(knee, [0, -0.4, 0]);
    add(new THREE.SphereGeometry(0.05, 20, 14), mShoe, ankle, { pos: [0, -0.025, 0.035], scale: [0.92, 0.85, 1.85] });
    add(new THREE.SphereGeometry(0.05, 20, 10), mSole, ankle, { pos: [0, -0.045, 0.035], scale: [0.93, 0.3, 1.87], ol: 0.0022 });
    legs.push({ hip, knee, ankle });
  }

  // Torso: jacket lathe with a slim waist, flattened front to back, with cloth folds and a zip.
  const torsoProfile = [
    [0.1, -0.07], [0.112, -0.03], [0.1, 0.0], [0.112, 0.06], [0.13, 0.13], [0.145, 0.22],
    [0.158, 0.3], [0.16, 0.34], [0.14, 0.39], [0.09, 0.42], [0.05, 0.43],
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoProfile.map(([r, y]) => new THREE.Vector2(r, y)), 32);
  torsoGeo.scale(1, 1, 0.62);
  fold(torsoGeo, 0.02, 7, (y) => (y < 0.05 ? 1 : 0.35));
  add(torsoGeo, mJacket, chest, { ol: 0.0038 });
  const radiusAt = (y) => {
    for (let i = 0; i < torsoProfile.length - 1; i++) {
      const [r0, y0] = torsoProfile[i];
      const [r1, y1] = torsoProfile[i + 1];
      if (y >= y0 && y <= y1) return r0 + ((y - y0) / (y1 - y0)) * (r1 - r0);
    }
    return 0.1;
  };
  const zipPts = [];
  for (let i = 0; i <= 12; i++) {
    const y = 0.0 + (0.4 * i) / 12;
    zipPts.push(new THREE.Vector3(0, y, radiusAt(y) * 0.62 + 0.004));
  }
  chest.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(zipPts), 24, 0.0032, 6, false), mZip));
  const innerCollar = new THREE.LatheGeometry([
    new THREE.Vector2(0.05, 0.415), new THREE.Vector2(0.072, 0.405), new THREE.Vector2(0.078, 0.39),
  ], 24);
  innerCollar.scale(1, 1, 0.62);
  chest.add(new THREE.Mesh(innerCollar, mJacketIn));

  // Neck.
  add(new THREE.CylinderGeometry(0.05, 0.058, 0.14, 20), mSkin, chest, { pos: [0, 0.44, 0], ol: 0.003 });

  // Arms: shoulder -> elbow -> wrist -> hand with five fingers of three phalanges.
  const arms = [];
  for (const s of [1, -1]) {
    const shoulder = joint(chest, [0.19 * s, 0.31, 0], [0, 0, 0.16 * s]);
    add(new THREE.CapsuleGeometry(0.05, 0.18, 8, 14), mJacket, shoulder, { pos: [0, -0.14, 0] });
    const elbow = joint(shoulder, [0, -0.28, 0], [-0.12, 0, 0]);
    add(new THREE.CapsuleGeometry(0.042, 0.2, 8, 14), mJacket, elbow, { pos: [0, -0.14, 0] });
    const wrist = joint(elbow, [0, -0.28, 0], [0.05, 0, 0]);
    add(new THREE.CapsuleGeometry(0.03, 0.04, 6, 10), mSkin, wrist, { pos: [0, -0.02, 0], ol: 0.002 });
    const hand = joint(wrist, [0, -0.04, 0]);
    add(new THREE.SphereGeometry(0.042, 16, 12), mSkin, hand, { pos: [0, -0.06, 0], scale: [0.95, 1.35, 0.55], ol: 0.0025 });
    const fingerX = [-0.03, -0.01, 0.01, 0.03];
    const segs = [0.026, 0.02, 0.016];
    const rads = [0.0095, 0.0085, 0.0075];
    for (let f = 0; f < 4; f++) {
      let cur = joint(hand, [fingerX[f], -0.1, 0], [0.12, 0, 0]);
      for (let k = 0; k < 3; k++) {
        const L = segs[k];
        add(new THREE.CapsuleGeometry(rads[k], Math.max(0.001, L - 2 * rads[k]), 4, 8), mSkin, cur, { pos: [0, -L / 2, 0], ol: 0.0018 });
        cur = joint(cur, [0, -L, 0], [0.22, 0, 0]);
      }
    }
    // Thumb: two phalanges angled out to the side.
    let thumb = joint(hand, [0.045 * s, -0.07, 0.01], [0.1, 0, -0.7 * s]);
    for (let k = 0; k < 2; k++) {
      const L = k === 0 ? 0.024 : 0.02;
      add(new THREE.CapsuleGeometry(0.0095, Math.max(0.001, L - 0.019), 4, 8), mSkin, thumb, { pos: [0, -L / 2, 0], ol: 0.0018 });
      thumb = joint(thumb, [0, -L, 0], [0.2, 0, 0]);
    }
    arms.push(shoulder);
  }

  // Head: pivot at the top of the neck, with skin, eyes, brows, nose, mouth, ears and hair.
  const headPivot = joint(chest, [0, 0.5, 0]);
  add(headGeometry(THREE, R), mSkin, headPivot, { ol: 0.0035 });

  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(R * 1.06, 40, 24, 0, TAU, 0, 1.12), mHairCap);
  hairCap.scale.set(1, 1.08, 0.96);
  headPivot.add(hairCap);
  hairCap.add(new THREE.Mesh(hairCap.geometry, olMat(0.0028)));

  add(new THREE.SphereGeometry(0.02, 12, 10), mSkin, headPivot, { pos: [0.158, -0.01, -0.005], scale: [0.9, 1.5, 0.6], ol: 0.0018 });
  add(new THREE.SphereGeometry(0.02, 12, 10), mSkin, headPivot, { pos: [-0.158, -0.01, -0.005], scale: [0.9, 1.5, 0.6], ol: 0.0018 });
  add(new THREE.SphereGeometry(0.012, 10, 8), mSkin, headPivot, { pos: [0, -0.04, 0.158], scale: [1, 1.6, 0.9], ol: 0.0016 });

  const lipCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.022, -0.086, 0.128),
    new THREE.Vector3(0, -0.096, 0.137),
    new THREE.Vector3(0.022, -0.086, 0.128),
  );
  headPivot.add(new THREE.Mesh(new THREE.TubeGeometry(lipCurve, 16, 0.0045, 6, false), mLip));

  // Eyes: flattened sclera, iris disc with the canvas map, upper lash line. The group scales for blinking.
  const eyes = [];
  for (const s of [1, -1]) {
    const eye = joint(headPivot, [0.06 * s, -0.005, 0.134]);
    add(new THREE.SphereGeometry(0.05, 28, 18), mWhite, eye, { scale: [1, 1, 0.6], ol: 0.0022 });
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.03, 40), mIris);
    iris.position.z = 0.033;
    eye.add(iris);
    const arc = [];
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI * (0.1 + (0.8 * i) / 12);
      arc.push(new THREE.Vector3(0.052 * Math.cos(a), 0.05 * Math.sin(a), 0.0));
    }
    eye.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc), 24, 0.0045, 6, false), mDark));
    eyes.push(eye);
  }

  // Head strands: bangs, crown, back and side locks, and the two brows.
  const cA = new THREE.Color(P.hair);
  const cB = new THREE.Color(P.hairTip);
  const scalp = (th, ph, k) => new THREE.Vector3(R * k * Math.sin(th) * Math.sin(ph), 1.08 * R * k * Math.cos(th), 0.96 * R * k * Math.sin(th) * Math.cos(ph));
  const clumps = phone ? P.phoneClumps : P.heroClumps;
  const strands = [];
  const segs = phone ? 6 : 10;
  for (let i = 0; i < clumps; i++) {
    const r = rand();
    let root;
    let dir;
    let len;
    let curl = 0.02;
    let w0 = 0.016;
    if (r < 0.3) {
      const th = 0.5 + rand() * 0.35;
      const ph = (rand() * 2 - 1) * 1.05;
      root = scalp(th, ph, 1.04);
      dir = new THREE.Vector3(Math.sin(ph) * 0.6, -0.9, 0.25 * Math.cos(ph) + 0.05);
      len = 0.07 + rand() * 0.02;
      w0 = 0.018;
    } else if (r < 0.6) {
      const th = 0.35 + rand() * 0.95;
      const ph = rand() * TAU;
      root = scalp(th, ph, 1.03);
      dir = root.clone().normalize().multiplyScalar(0.6).add(new THREE.Vector3(0, -0.6, 0));
      len = 0.12 + rand() * 0.08;
    } else if (r < 0.85) {
      const th = 1.35 + rand() * 1.0;
      const ph = Math.PI + (rand() * 2 - 1);
      root = scalp(th, ph, 1.04);
      dir = new THREE.Vector3(Math.sin(ph) * 0.15, -1, Math.cos(ph) * 0.25);
      len = 0.3 + rand() * 0.2;
      curl = 0.03;
      w0 = 0.02;
    } else {
      const side = rand() < 0.5 ? 1 : -1;
      const th = 1.15 + rand() * 0.55;
      const ph = side * (1.2 + rand() * 0.45);
      root = scalp(th, ph, 1.04);
      dir = new THREE.Vector3(side * 0.45, -1, 0.15);
      len = 0.22 + rand() * 0.12;
      w0 = 0.02;
    }
    strands.push(clumpPath(THREE, root, dir, len, curl, rand, segs, w0, cA, cB));
  }
  for (const s of [1, -1]) {
    const pts = [
      new THREE.Vector3(0.022 * s, 0.062, 0.14),
      new THREE.Vector3(0.05 * s, 0.07, 0.146),
      new THREE.Vector3(0.082 * s, 0.062, 0.134),
    ];
    strands.push({ pts, w0: 0.012, c0: cA, c1: cA });
  }
  headPivot.add(new THREE.Mesh(ribbonGeometry(THREE, strands, new THREE.Vector3(0, 0, 0)), mHair));
  headPivot.children[headPivot.children.length - 1].add(new THREE.Mesh(headPivot.children[headPivot.children.length - 1].geometry, olMat(0.0024)));

  // Ponytail: a pivot at the back of the crown, sways with the idle motion.
  const pony = joint(headPivot, [0, 0.12, -0.12], [0.1, 0, 0]);
  const ponyStrands = [];
  for (let i = 0; i < (phone ? 10 : 18); i++) {
    const root = new THREE.Vector3((rand() - 0.5) * 0.02, (rand() - 0.5) * 0.02, (rand() - 0.5) * 0.02);
    const dir = new THREE.Vector3(rand() * 0.2 - 0.1, -0.5, -1);
    ponyStrands.push(clumpPath(THREE, root, dir, 0.26, 0.05, rand, segs, 0.022, cA, cB));
  }
  const ponyMesh = new THREE.Mesh(ribbonGeometry(THREE, ponyStrands, new THREE.Vector3(0, -0.12, 0.12)), mHair);
  pony.add(ponyMesh);
  ponyMesh.add(new THREE.Mesh(ponyMesh.geometry, olMat(0.0024)));
  add(new THREE.SphereGeometry(0.018, 12, 10), toon(P.jacket), pony, { pos: [0, 0.0, 0.0], scale: [1, 1.1, 1], ol: 0.002 });

  // Lighting-friendly chest layer for the outline pass.
  for (const s of arms) s.userData.arm = true;

  // Idle motion: breathing, blinking, head turn, arm sway and ponytail sway.
  grp.userData.update = (t) => {
    const breath = Math.sin(t * 2.0);
    chest.scale.set(1 + 0.004 * breath, 1 + 0.009 * breath, 1 + 0.004 * breath);
    headPivot.rotation.y = 0.12 * Math.sin(t * 0.45);
    headPivot.rotation.z = 0.03 * Math.sin(t * 0.6 + 1);
    const bp = t % 3.4;
    const blink = bp < 0.16 ? 1 - Math.abs(bp - 0.08) / 0.08 : 0;
    for (const e of eyes) e.scale.y = 1 - 0.88 * blink;
    const sway = 0.02 * Math.sin(t * 1.3);
    arms[0].rotation.z = 0.16 + sway;
    arms[1].rotation.z = -(0.16 + sway);
    pony.rotation.z = 0.08 * Math.sin(t * 1.8);
    hips.rotation.y = 0.03 * Math.sin(t * 0.5);
  };

  return grp;
}
