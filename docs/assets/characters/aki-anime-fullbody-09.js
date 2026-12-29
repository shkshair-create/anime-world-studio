// Aki: anime full-body character, batch 9 (a revision of batch 8). Original code, MIT.
// Proportions: about 6.5 heads tall (a head is about 0.3 units), longer legs and arms, a slim waist and a longer neck.
// Cel (toon) shading uses a 3-step gradient texture. Solid parts have an inverted-hull outline with a width per part:
// thick on the skirt and boots, medium on the body and limbs, thin on the face and hair.
// Eyes are layered canvas irises on flat cards: iris gradient, fibres, pupil, two highlights, a shadow under the upper
// lid and a thick upper lash line. Blinking uses lid cards that close over the eyes.
// Hair: ribbon clumps with vertex colours from root to tip and a highlight band. Front bangs in two layers, side locks
// and back locks. The ponytail sways on its own joint.
// The pleated skirt (24 pleats, flared hem) is displaced on the CPU each frame so it sways.
// Rig: root (weight shift) -> chest (breathing) -> head (look-at, pony joint), shoulders -> elbows -> wrists -> fingers.
// Poses: relaxed (weight on one leg, hip tilt, S-curve spine, asymmetric shoulders, bent elbows, curled fingers, head turned),
// hands together, walk. Expressions: neutral (older name calm still works), smile (older name happy: squinted eyes, open smile), surprised (raised brows, wide eyes, open mouth). Idle: breathing, weight shifts, blinking, hair and skirt sway.
// Revision 8: the hair cap hugs the skull (radius just over the head, no flat plate on top), the fringe sits over the
// forehead above the brows, the crown highlight is narrower, and the body has the joint rig and three poses.
// Maps really built: the 3-step toon ramp and the iris canvas (albedo) map. No normal or PBR maps are declared for the cloth.
// Hero mode (desktop): finer grids, 256 px eye canvas, 16 front and side hair clumps. Phone mode: coarser grids, fewer clumps.

export const meta = {
  id: 'aki-anime-fullbody-09',
  name: 'Aki, anime full-body character (revision 9)',
  role: 'Characters',
  agent: 'Kaito',
  batch: 9,
  view: '3d',
  tags: ['character', 'anime', 'toon', 'outline', 'eyes', 'hair', 'cloth', 'rig', 'poses', 'expressions'],
  original: true,
  license: 'MIT',
  description: 'Aki is an original anime-style character, about 1.95 units tall (about 6.5 heads), with a large-eyed face, layered blue eyes with two highlights and an upper lash line, and layered bangs with a ponytail that sways. She wears a navy blazer open over a white shirt, a red ribbon tie and a pleated skirt that flares and sways, with tights and white boots. Cel shading with a 3-step ramp and an outline whose width changes by part. Three poses (relaxed, hands together, walk) and three expressions (neutral, smile, surprised) can be switched in the settings. She breathes, blinks, sways her hair and skirt, and turns her head toward a look-at point. Hero mode on desktop, lighter mode on phones.',
  materials: [
    'MeshToonMaterial (3-step ramp: skin, shirt, blazer, tights, skirt, boots, hair ribbons, ribbon tie, lips)',
    'MeshBasicMaterial with an iris canvas map (eyes, alpha cut-out)',
    'ShaderMaterial (inverted-hull outline on solid parts, four widths)',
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
    pose: 'relaxed', expression: 'neutral', heroClumps: 16, phoneClumps: 8, lookAt: [0.5, 1.72, 2.6],
  },
  camera: { pos: [1.6, 1.45, 4.1], target: [0, 1.0, 0] },
  // Head close-ups for the viewer's close-up list.
  headViews: {
    'face-front': { label: 'Face front', pos: [0, 1.78, 0.95], target: [0, 1.74, 0] },
    'face-34': { label: 'Face 3/4', pos: [0.55, 1.8, 0.82], target: [0, 1.74, 0] },
    'face-profile': { label: 'Profile', pos: [0.95, 1.76, 0], target: [0, 1.72, 0] },
    'eye-macro': { label: 'Eye close-up', pos: [0.03, 1.75, 0.45], target: [0.04, 1.745, 0.158] },
    'hair-top': { label: 'Hair from above', pos: [0, 2.45, 0.45], target: [0, 1.85, 0] },
    'hair-back': { label: 'Hair from behind', pos: [0, 1.8, -0.95], target: [0, 1.7, 0] },
  },
};

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const HEAD_K = 0.79; // the head group is drawn at this scale, so the face and hair keep their proportions
const HEAD_PIVOT = 0.66; // head pivot above the chest origin (neck top)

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
      c.lerp(s.hl, Math.exp(-Math.pow((t - s.hlT) / 0.1, 2)) * 0.7);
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

  // Outline widths per part: thick on the skirt and boots, medium on the body, thin on the face and hair.
  const OW = phone ? 1.3 : 1;
  const outCache = new Map();
  const outMat = (w) => {
    const key = w.toFixed(5);
    if (!outCache.has(key)) outCache.set(key, outlineMat(THREE, w * OW, '#1a1830'));
    return outCache.get(key);
  };
  const W_BODY = 0.0046;
  const W_LIMB = 0.0036;
  const W_FACE = 0.0028;
  const W_HAIR = 0.0026;
  const W_SKIRT = 0.0058;
  const W_SHOE = 0.0042;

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

  const HY = 1.3; // head pivot height in the head's own units (scaled by HEAD_K)
  const meshes = [];
  const add = (parent, geo, mat, pos = [0, 0, 0], rot = null, scl = null, outline = W_BODY) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(pos[0], pos[1], pos[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    if (scl) m.scale.set(scl[0], scl[1], scl[2]);
    m.castShadow = true;
    parent.add(m);
    meshes.push(m);
    if (outline) {
      const o = new THREE.Mesh(geo, outMat(outline));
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
    : 'Mode: hero (desktop). Finer shapes, 256 px eye maps and 16 hair clumps.';

  const root = group(grp, [0, 0, 0]);

  // Legs: hip joint at 0.96, thigh 0.42 long, shin to the ankle at about 0.10, boot shaft and foot on the floor.
  const skirtGeo = new THREE.CylinderGeometry(0.14, 0.25, 0.38, Math.round(110 * seg), Math.round(12 * seg), true);
  const skirtBase = Float32Array.from(skirtGeo.attributes.position.array);
  const skirt = add(root, skirtGeo, mSkirt, [0, 0.86, 0], null, null, W_SKIRT);
  const legs = [];
  for (const s of [1, -1]) {
    const lg = group(root, [s * 0.085, 0.96, 0]);
    add(lg, new THREE.CapsuleGeometry(0.06, 0.3, 4, 12), mTights, [0, -0.21, 0], null, null, W_LIMB);
    const kn = group(lg, [0, -0.42, 0]);
    add(kn, new THREE.CapsuleGeometry(0.05, 0.34, 4, 12), mTights, [0, -0.22, 0], null, null, W_LIMB);
    add(kn, new THREE.CylinderGeometry(0.052, 0.046, 0.2, 16), mShoe, [0, -0.38, 0], null, null, W_SHOE);
    add(kn, new THREE.SphereGeometry(0.056, 16, 12), mShoe, [0, -0.5, 0.035], null, [1, 0.8, 2.1], W_SHOE);
    legs.push({ lg, kn });
  }

  // Torso: lathe profile from the hips to the neck top, flattened front to back. Shirt under a blazer open at the front.
  const torsoPts = [
    [0.135, -0.05], [0.14, 0.0], [0.115, 0.12], [0.105, 0.2], [0.125, 0.3],
    [0.15, 0.38], [0.15, 0.44], [0.12, 0.5], [0.07, 0.55], [0.0, 0.575],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const chest = group(root, [0, 0.96, 0]);
  add(chest, new THREE.LatheGeometry(torsoPts, Math.round(44 * seg)), mShirt, [0, 0, 0], null, [1, 1, 0.72], false);
  const blazerPts = torsoPts.filter((p) => p.y >= 0.0 && p.y <= 0.5).map((p) => new THREE.Vector2(p.x + 0.014, p.y));
  add(chest, new THREE.LatheGeometry(blazerPts, Math.round(44 * seg), 0.45, Math.PI * 2 - 0.9), mBlazer, [0, 0, 0], null, [1, 1, 0.74], W_BODY);
  // Neck: longer than before, so the head sits on top of a slim body.
  add(chest, new THREE.CylinderGeometry(0.066, 0.07, 0.16, 16), mSkin, [0, 0.58, 0], null, null, W_LIMB);
  // Red ribbon tie at the collar: a knot, two tails and a short bow.
  add(chest, new THREE.SphereGeometry(0.014, 12, 10), mRibbon, [0, 0.42, 0.1], null, [1, 0.9, 0.7], W_LIMB);
  add(chest, new THREE.BoxGeometry(0.026, 0.024, 0.008), mRibbon, [-0.018, 0.4, 0.104], [0, 0, 0.5], null, W_LIMB);
  add(chest, new THREE.BoxGeometry(0.026, 0.024, 0.008), mRibbon, [0.018, 0.4, 0.104], [0, 0, -0.5], null, W_LIMB);
  add(chest, new THREE.ConeGeometry(0.018, 0.08, 10), mRibbon, [0, 0.33, 0.106], [Math.PI, 0, 0], null, W_LIMB);

  // Arms: shoulder, elbow and wrist joints. Upper arm 0.28, forearm 0.27, a larger hand (palm plus four fingers and a thumb).
  const arms = [];
  const curls = [];
  for (const s of [1, -1]) {
    const sh = group(chest, [s * 0.17, 0.46, 0]);
    add(sh, new THREE.SphereGeometry(0.044, 14, 10), mBlazer, [0, 0, 0], null, null, W_LIMB);
    add(sh, new THREE.CapsuleGeometry(0.042, 0.2, 4, 12), mBlazer, [0, -0.14, 0], null, null, W_LIMB);
    const el = group(sh, [0, -0.28, 0]);
    add(el, new THREE.SphereGeometry(0.036, 12, 10), mBlazer, [0, 0, 0], null, null, W_LIMB);
    add(el, new THREE.CapsuleGeometry(0.035, 0.2, 4, 12), mBlazer, [0, -0.134, 0], null, null, W_LIMB);
    const wr = group(el, [0, -0.268, 0]);
    const hd = group(wr, [0, 0, 0]);
    hd.scale.setScalar(1.3);
    add(wr, new THREE.TorusGeometry(0.035, 0.006, 8, 20), mShirt, [0, 0.0, 0], [Math.PI / 2, 0, 0], null, W_LIMB);
    add(hd, new THREE.SphereGeometry(0.05, 14, 12), mSkin, [0, -0.08, 0], null, [1, 1.25, 0.55], W_LIMB);
    const fingerXs = [-0.034, -0.012, 0.012, 0.034];
    fingerXs.forEach((x, f) => {
      const fg = group(hd, [x, -0.115, 0]);
      fg.rotation.z = -0.6 * x;
      add(fg, new THREE.CapsuleGeometry(0.0125, 0.03, 3, 8), mSkin, [0, -0.028, 0], null, null, W_LIMB);
      const k2 = group(fg, [0, -0.056, 0]);
      k2.rotation.x = 0.12 + 0.04 * f;
      add(k2, new THREE.CapsuleGeometry(0.0118, 0.022, 3, 8), mSkin, [0, -0.022, 0], null, null, W_LIMB);
      const k3 = group(k2, [0, -0.045, 0]);
      k3.rotation.x = 0.1 + 0.03 * f;
      curls.push({ k2, k3, b2: 0.12 + 0.04 * f, b3: 0.1 + 0.03 * f, ai: arms.length });
      add(k3, new THREE.CapsuleGeometry(0.0105, 0.014, 3, 8), mSkin, [0, -0.014, 0], null, null, W_LIMB);
    });
    const th = group(hd, [s * 0.04, -0.05, 0.012]);
    th.rotation.z = s * 0.6;
    add(th, new THREE.CapsuleGeometry(0.0125, 0.03, 3, 8), mSkin, [0, -0.02, 0], null, null, W_LIMB);
    arms.push({ sh, el, wr, s, shY: 0.46 });
  }

  // Head: pivot at the neck top. The head group is scaled by HEAD_K, so every face and hair part scales with it.
  const headG = group(chest, [0, HEAD_PIVOT, 0]);
  headG.scale.setScalar(HEAD_K);
  const H = (x, y, z) => [x, y - HY, z];
  // Fringe points: on a sphere just outside the hair cap (head units), so bangs follow the skull, not a flat plate in front of it.
  // a is the angle from the crown (0 = top), x is the sideways position; the point is clamped to the sphere.
  const fringePt = (x, a, off) => {
    const R = 0.215;
    const dy = R * Math.cos(a);
    const rs = R * Math.sin(a);
    const xx = clamp(x, -0.92 * rs, 0.92 * rs);
    return [xx, 0.17 + dy, Math.sqrt(Math.max(0, R * R - xx * xx - dy * dy)) + off];
  };
  // Skull front height and depth: the face surface at a sideways x and height y, used to sit eyes, brows and lashes on the skull.
  const faceZ = (x, y) => 0.94 * Math.sqrt(Math.max(0, 0.0361 - x * x - (y - 0.17) * (y - 0.17)));
  // Skull and jaw: a sphere that narrows toward the bottom, with a slightly forward chin, so the lower face reads as a jaw.
  const skullGeo = new THREE.SphereGeometry(0.19, Math.round(40 * seg), Math.round(28 * seg));
  const sk = skullGeo.attributes.position;
  for (let i = 0; i < sk.count; i++) {
    const x = sk.getX(i);
    const y = sk.getY(i);
    const z = sk.getZ(i);
    const u = clamp(-y / 0.19, 0, 1);
    const nz = z * (1 + 0.05 * u) + (y < -0.03 && z > 0 ? 0.012 * u * u : 0);
    sk.setXYZ(i, x * (1 - 0.24 * Math.pow(u, 1.6)), y * (1 - 0.04 * u), nz);
  }
  skullGeo.computeVertexNormals();
  add(headG, skullGeo, mSkin, H(0, 1.47, 0), null, [1, 1.04, 0.94], W_FACE);
  for (const s of [1, -1]) add(headG, new THREE.SphereGeometry(0.036, 12, 10), mSkin, H(s * 0.19, 1.45, 0), null, [0.5, 1, 0.8], false);

  // Hair cap: the back of the skull, open at the front (the face shows), with a highlight band across the crown.
  // The cap covers the crown and the back of the skull down to the nape; the front arc is open so the face shows.
  const capGeo = new THREE.SphereGeometry(0.205, Math.round(40 * seg), Math.round(24 * seg), Math.PI / 2 + 0.85, Math.PI * 2 - 1.7, 0, 1.9);
  const cn = capGeo.attributes.normal;
  const cc = new Float32Array(capGeo.attributes.position.count * 3);
  const hairC = new THREE.Color(P.hair);
  const hairHi = new THREE.Color(P.hairHi);
  const hairTip = new THREE.Color(P.hairTip);
  for (let i = 0; i < capGeo.attributes.position.count; i++) {
    const ny = cn.getY(i);
    const c = hairC.clone().lerp(hairTip, clamp((0.5 - ny) * 0.8, 0, 0.5));
    c.lerp(hairHi, Math.exp(-Math.pow((ny - 0.86) / 0.1, 2)) * 0.5);
    cc[i * 3] = c.r;
    cc[i * 3 + 1] = c.g;
    cc[i * 3 + 2] = c.b;
  }
  capGeo.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
  add(headG, capGeo, mHairBase, [0, 0.17, -0.006], null, [1, 1.02, 0.95], W_HAIR);
  // Front crown: a short piece of hair over the top of the forehead, so no bald skin shows above the fringe roots.
  const frontGeo = new THREE.SphereGeometry(0.205, Math.round(32 * seg), Math.round(14 * seg), Math.PI / 2 - 0.95, 1.9, 0, 0.8);
  const fcn = frontGeo.attributes.normal;
  const fcc = new Float32Array(frontGeo.attributes.position.count * 3);
  for (let i = 0; i < frontGeo.attributes.position.count; i++) {
    const c = hairC.clone().lerp(hairTip, clamp((0.5 - fcn.getY(i)) * 0.8, 0, 0.5));
    c.lerp(hairHi, Math.exp(-Math.pow((fcn.getY(i) - 0.86) / 0.1, 2)) * 0.5);
    fcc[i * 3] = c.r;
    fcc[i * 3 + 1] = c.g;
    fcc[i * 3 + 2] = c.b;
  }
  frontGeo.setAttribute('color', new THREE.Float32BufferAttribute(fcc, 3));
  add(headG, frontGeo, mHairBase, [0, 0.17, -0.006], null, [1, 1.02, 0.95], W_HAIR);
  // Inner shadow: the inside of the hair cap, seen through the front opening, is darker.
  const innerShade = new THREE.Mesh(capGeo, toon('#262b55', { side: THREE.BackSide }));
  innerShade.position.set(0, 0.17, -0.006);
  innerShade.scale.set(0.985, 1.02, 0.96);
  headG.add(innerShade);

  // Hair clumps as ribbons: two layers of front bangs, side locks, back locks on the skull.
  const clumps = [];
  const nBangs = phone ? 5 : 9;
  for (let i = 0; i < nBangs; i++) {
    const x = -0.15 + (0.3 * i) / (nBangs - 1) + (rand() - 0.5) * 0.01;
    const t = Math.min(1, Math.abs(x) / 0.15);
    clumps.push({
      pts: [fringePt(x, 0.9 + 0.35 * t, 0.006), fringePt(x * 1.01, 1.02 + 0.3 * t, 0.012), fringePt(x * 1.03, 1.16 + 0.1 * t, 0.016)].map((p) => new THREE.Vector3(...p)),
      w0: 0.04, w1: 0.012, c0: hairC, c1: hairTip, hl: hairHi, hlT: 0.35,
    });
  }
  if (!phone) {
    for (let i = 0; i < nBangs - 1; i++) {
      const x = -0.135 + (0.27 * i) / (nBangs - 2) + (rand() - 0.5) * 0.008;
      const t = Math.min(1, Math.abs(x) / 0.15);
      clumps.push({
        pts: [fringePt(x, 0.98 + 0.25 * t, 0.02), fringePt(x * 1.01, 1.1 + 0.2 * t, 0.026), fringePt(x * 1.02, 1.18 + 0.1 * t, 0.03)].map((p) => new THREE.Vector3(...p)),
        w0: 0.036, w1: 0.012, c0: hairC, c1: hairTip, hl: hairHi, hlT: 0.4,
      });
    }
  }
  for (const s of [1, -1]) {
    for (let k = 0; k < (phone ? 2 : 4); k++) {
      const z = 0.07 + k * 0.025;
      clumps.push({
        pts: [H(s * 0.155, 1.56, z), H(s * 0.178, 1.44, z + 0.006), H(s * 0.19, 1.27 + rand() * 0.04, z + 0.012)].map((p) => new THREE.Vector3(...p)),
        w0: 0.04, w1: 0.013, c0: hairC, c1: hairTip, hl: hairHi, hlT: 0.4,
      });
    }
    for (let k = 0; k < (phone ? 1 : 3); k++) {
      const z = -0.13 - k * 0.025;
      clumps.push({
        pts: [H(s * 0.14, 1.56, z), H(s * 0.165, 1.44, z - 0.02), H(s * (0.18 - 0.01 * k), 1.28 + rand() * 0.03, z - 0.04)].map((p) => new THREE.Vector3(...p)),
        w0: 0.038, w1: 0.012, c0: hairC, c1: hairTip, hl: hairHi, hlT: 0.45,
      });
    }
  }
  const clumpGeo = ribbonsGeometry(THREE, clumps);
  const clumpMesh = new THREE.Mesh(clumpGeo, mHairBase);
  clumpMesh.castShadow = true;
  headG.add(clumpMesh);
  headG.add(new THREE.Mesh(clumpGeo, outMat(W_HAIR)));
  meshes.push(clumpMesh);

  // Ponytail: a joint at the back of the head, ribbons falling down the back, a red tie. Sways on its own.
  const pony = group(headG, [0, 0.2, -0.2]);
  const ponyPieces = [];
  const nPony = phone ? 4 : 9;
  for (let i = 0; i < nPony; i++) {
    const dx = (i / (nPony - 1) - 0.5) * 0.05;
    const pts = [
      new THREE.Vector3(dx * 0.4, 0, 0),
      new THREE.Vector3(dx * 0.9, -0.14, -0.03),
      new THREE.Vector3(dx * 1.2, -0.28, -0.05 - 0.004 * i),
      new THREE.Vector3(dx * 1.4, -0.36, -0.06 - 0.005 * i),
    ];
    ponyPieces.push({ pts, w0: 0.03, w1: 0.009, c0: hairC, c1: hairTip, hl: hairHi, hlT: 0.3 });
  }
  const ponyGeo = ribbonsGeometry(THREE, ponyPieces);
  const ponyMesh = new THREE.Mesh(ponyGeo, mHairBase);
  pony.add(ponyMesh, new THREE.Mesh(ponyGeo, outMat(W_HAIR)));
  meshes.push(ponyMesh);
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.006, 8, 18), mRibbon);
  tie.rotation.x = Math.PI / 2;
  tie.position.set(0, -0.01, 0);
  pony.add(tie);

  // Eyes: iris cards with the canvas map, a bit larger than before; squint for the happy expression.
  // Expressions: calm is neutral, happy is smile; surprised lifts the brows and opens the eyes wider.
  const EXPR = { calm: 'neutral', neutral: 'neutral', happy: 'smile', smile: 'smile', surprised: 'surprised' };
  const expr = EXPR[P.expression] || 'neutral';
  const eyes = [];
  const lids = [];
  const brows = [];
  // Flat cards are bent so every vertex sits on the skull front (cx, cy = card centre; off = gap in front of the skull).
  const bendCard = (geo, cx, cy, off) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, faceZ(cx + p.getX(i), cy + p.getY(i)) + off);
    geo.computeVertexNormals();
    return geo;
  };
  for (const s of [1, -1]) {
    const ex = s * 0.07;
    const ey = 0.16;
    const eyeM = new THREE.Mesh(bendCard(new THREE.PlaneGeometry(0.13, 0.15, 6, 6), ex, ey, 0.012), s > 0 ? mEye : mEyeL);
    eyeM.position.set(ex, ey, 0);
    headG.add(eyeM);
    eyes.push(eyeM);
    const lidGeo = new THREE.PlaneGeometry(0.14, 0.158, 6, 6).translate(0, -0.079, 0);
    const lid = new THREE.Mesh(bendCard(lidGeo, ex, ey + 0.079, 0.016), mSkin);
    lid.position.set(ex, ey + 0.079, 0);
    lid.scale.y = 0.02;
    headG.add(lid);
    lids.push(lid);
    // Upper lash line: a dark arc along the top of the eye. Eyelid shadow: a soft band on the lid above the eye.
    const lashPts = [];
    for (let i = 0; i <= 10; i++) {
      const t = (i / 10) * 2 - 1;
      const lx = ex + 0.066 * t;
      const ly = ey + 0.072 - 0.016 * t * t;
      lashPts.push(new THREE.Vector3(lx, ly, faceZ(lx, ly) + 0.016));
    }
    headG.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lashPts), 16, 0.0032, 6, false), mDark));
    const shade = new THREE.Mesh(
      new THREE.PlaneGeometry(0.13, 0.03).translate(0, 0.012, 0),
      new THREE.MeshBasicMaterial({ color: '#5a5fb0', transparent: true, opacity: 0.22, depthWrite: false }),
    );
    shade.position.set(ex, ey + 0.078, faceZ(ex, ey + 0.078) + 0.014);
    shade.rotation.y = Math.asin(ex / 0.19);
    headG.add(shade);
    // Brow: a thin tapered arc, sitting on the skull front.
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const bx = s * (0.04 + 0.06 * t);
      const by = 0.27 + 0.012 * Math.sin(Math.PI * t);
      pts.push(new THREE.Vector3(bx, by, faceZ(bx, by) + 0.014));
    }
    const brow = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.0055, 6, false), mBrow);
    headG.add(brow);
    brows.push(brow);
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
  const mouthSurprised = new THREE.Mesh(new THREE.SphereGeometry(0.016, 14, 10), mDark);
  mouthSurprised.position.set(0, 0.088, 0.181);
  mouthSurprised.scale.set(0.8, 1.1, 0.4);
  headG.add(mouthCalm, mouthHappy, mouthSurprised);
  const nose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.13, 0.19), new THREE.Vector3(0.005, 0.11, 0.19)]), 4, 0.0034, 6, false), toon('#d99a80'));
  headG.add(nose);
  for (const s of [1, -1]) {
    const bl = new THREE.Mesh(new THREE.CircleGeometry(0.024, 20), mBlush);
    bl.position.set(s * 0.105, 0.11, 0.168);
    bl.scale.set(1, 0.6, 1);
    bl.rotation.y = -s * 0.5;
    headG.add(bl);
  }
  mouthHappy.visible = expr === 'smile';
  mouthCalm.visible = expr === 'neutral';
  mouthSurprised.visible = expr === 'surprised';
  for (const b of brows) b.position.y = expr === 'surprised' ? 0.014 : 0;

  // Look-at: a point in front of the figure; the head turns a little toward it.
  const look = P.lookAt || meta.params.lookAt;
  const POSES = ['relaxed', 'hands', 'walk'];
  let current = P.pose === 'stand' ? 'relaxed' : POSES.includes(P.pose) ? P.pose : 'relaxed';
  grp.userData.setPose = (name) => { if (POSES.includes(name)) current = name; };
  grp.userData.poses = POSES.slice();
  grp.userData.pose = () => current;

  // Pose table. Positive hip, shoulder and knee angles swing the part backward. Arms: shoulder forward/back, shoulder out/in
  // (mirrored by side), elbow bend (negative bends the forearm forward), wrist, finger curl, and a vertical shift.
  const poseAt = (name, t) => {
    if (name === 'walk') {
      const p = (t * TAU) / 1.2;
      const ph = [p, p + Math.PI];
      return {
        tilt: 0.02 * Math.sin(p), bob: 0.01 + 0.008 * Math.abs(Math.cos(p)), chestZ: 0.03 * Math.sin(p), twist: 0.05 * Math.sin(p),
        headYaw: 0.08, headZ: 0.02, headX: 0,
        legs: ph.map((q) => ({ hip: -0.22 * Math.sin(q), knee: 0.4 * Math.max(0, Math.sin(q)) })),
        arms: ph.map((q) => ({ sh: -0.18 * Math.sin(q), sz: 0.07, el: -0.3 - 0.08 * Math.max(0, -Math.sin(q)), wr: 0, curl: 0.2, dy: 0 })),
      };
    }
    if (name === 'hands') {
      return {
        tilt: 0.01, bob: 0, chestZ: 0.0, twist: 0.0, headYaw: -0.06, headZ: 0, headX: 0.02,
        legs: [{ hip: 0, knee: 0 }, { hip: 0, knee: 0 }],
        arms: [0, 1].map(() => ({ sh: -0.42, sz: -0.26, el: -1.15, wr: 0.25, curl: 0.4, dy: -0.01 })),
      };
    }
    // relaxed: weight on the right-hand leg (side +1), the free leg bent a little, S-curve spine, uneven shoulders.
    return {
      tilt: 0.03, bob: 0, chestZ: -0.012, twist: 0.035, headYaw: 0.12, headZ: 0.03, headX: 0,
      legs: [{ hip: 0, knee: 0 }, { hip: 0.04, knee: 0.14 }],
      arms: [
        { sh: -0.02, sz: 0.07, el: -0.2, wr: -0.1, curl: 0.3, dy: 0.006 },
        { sh: 0.03, sz: 0.1, el: -0.28, wr: 0.05, curl: 0.45, dy: -0.004 },
      ],
    };
  };
  const squint = expr === 'smile' ? 0.5 : expr === 'surprised' ? 1.12 : 1;
  for (const e of eyes) e.scale.y = squint;

  // Skirt update: pleat ripple around the hem (24 pleats) plus a sway that grows toward the hem.
  const skirtPos = skirt.geometry.attributes.position;
  const updateSkirt = (t) => {
    for (let i = 0; i < skirtPos.count; i++) {
      const bx = skirtBase[i * 3];
      const by = skirtBase[i * 3 + 1];
      const bz = skirtBase[i * 3 + 2];
      const f = (by + 0.19) / 0.38;
      const wb = clamp(1 - f, 0, 1);
      const ang = Math.atan2(bx, bz);
      const q = (((ang * 20) / TAU) % 1 + 1) % 1;
      const pleat = 1 + 0.16 * (Math.abs(2 * q - 1) - 0.5) * wb;
      skirtPos.setXYZ(
        i,
        bx * pleat + 0.024 * Math.sin(t * 1.7 + by * 6) * wb * wb,
        by,
        bz * pleat,
      );
    }
    skirtPos.needsUpdate = true;
    skirt.geometry.computeVertexNormals();
  };
  updateSkirt(0);

  grp.userData.update = (t) => {
    const ps = poseAt(current, t);
    const breath = Math.sin(t * 1.8);
    chest.scale.set(1, 1 + 0.008 * breath, 1 + 0.004 * breath);
    // Pelvis tilts with the weight shift; the chest counter-leans so the spine forms an S-curve.
    root.rotation.z = ps.tilt + 0.006 * Math.sin(t * 0.6);
    root.position.y = ps.bob;
    root.position.x = 0.01 * Math.sin(t * 0.6);
    chest.rotation.z = ps.chestZ - 0.4 * ps.tilt;
    chest.rotation.y = ps.twist;
    const tx = look[0] + 0.2 * Math.sin(t * 0.31);
    const tz = look[2];
    const yaw = clamp(Math.atan2(tx, tz), -0.5, 0.5);
    headG.rotation.y = 0.6 * yaw + ps.headYaw;
    headG.rotation.z = ps.headZ + 0.01 * Math.sin(t * 0.45);
    headG.rotation.x = 0.03 * Math.sin(t * 0.7) + ps.headX;
    legs.forEach((g, i) => { g.lg.rotation.x = ps.legs[i].hip; g.kn.rotation.x = ps.legs[i].knee; });
    const bp = t % 3.4;
    const blink = bp < 0.14 ? Math.sin((Math.PI * bp) / 0.14) : 0;
    for (const l of lids) l.scale.y = (0.02 + 0.98 * blink) * (expr === 'smile' ? 0.6 : 1);
    pony.rotation.z = 0.12 * Math.sin(t * 2.1) + 0.04 * Math.sin(t * 3.9);
    pony.rotation.x = 0.05 * Math.sin(t * 1.6);
    updateSkirt(t);
    arms.forEach((a, i) => {
      const A = ps.arms[i];
      const sway = 0.02 * Math.sin(t * 1.1 + a.s);
      a.sh.rotation.x = A.sh;
      a.sh.rotation.z = a.s * (A.sz + sway);
      a.sh.position.y = a.shY + A.dy;
      a.el.rotation.x = A.el;
      a.wr.rotation.x = A.wr;
    });
    for (const c of curls) {
      const k = ps.arms[c.ai].curl;
      c.k2.rotation.x = c.b2 + k * 0.6;
      c.k3.rotation.x = c.b3 + k * 0.8;
    }
  };
  grp.userData.eyes = eyes;
  grp.userData.meshes = meshes;
  grp.userData.pony = pony;
  return grp;
}
