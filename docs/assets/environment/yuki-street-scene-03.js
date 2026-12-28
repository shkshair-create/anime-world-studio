// Yuki: street scene, batch 3. Original code, MIT. Imports nothing: THREE is passed in.
// Fixes from batch 2: the bus shelter fingerprints are a smooth, soft texture (no blocky pixels), and a
// small car now sits in the car lane. Adds a bollard row, a newspaper stand and a second bench.
// Hero mode (desktop): 256 px window and fingerprint maps. Phone mode (lighter): 64 px maps, fewer props.

export const meta = {
  id: 'yuki-street-scene-03',
  name: 'Tora Street, smooth glass and a car in the lane',
  role: 'Environment, props and graphics',
  agent: 'Yuki',
  batch: 3,
  view: '3d',
  tags: ['environment', 'street', 'glass', 'signs', 'props', 'lane', 'car', 'title card'],
  original: true,
  license: 'MIT',
  description: 'Batch 2 street, reworked again. Bus shelter glass is clearer with fingerprints. Signs and shopfronts are toned down so they do not blow out. A marked car lane slot is set aside for a car. New props: traffic light, postbox, hydrant, planters and a bike rack. Hero mode on desktop, lighter mode on phones.',
  materials: [
    'MeshStandardMaterial (procedural windows, toned emissive)',
    'MeshStandardMaterial (emissive signs, 0.7 intensity)',
    'MeshPhysicalMaterial (bus shelter glass, fingerprints)',
    'MeshStandardMaterial (props)',
  ],
  sources: [],
  fonts: [],
  titleCard: true,
  presets: ['golden-hour', 'overcast', 'neon-night'],
  pbr: {
    maps: {
      'bus shelter glass': ['fingerprints'],
      'shop signs': ['albedo', 'emissive'],
      'building facades': ['albedo'],
    },
  },
  params: {
    asphalt: '#2a2d36', lane: '#e8e0c8', sidewalk: '#b9b4c4',
    wallA: '#c9b8a6', wallB: '#7d8fa6', wallC: '#d6a6a0', wallD: '#9fb8a8',
    shopGlow: '#ffd7a0', signColor: '#ff5f9e', signStrength: 0.7, seed: 11, mode: 'hero',
    title: 'Tora Street', subtitle: 'EVENING, LANE 2',
  },
  camera: { pos: [0, 4.2, 12.5], target: [0, 1.2, -1] },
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

function hash(x, y, s) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 982451653);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Window tile: a 4x4 grid of windows on a wall colour. Size is 64 (hero) or 32 (phone).
function windowTexture(THREE, wallHex, seed, size) {
  const data = new Uint8Array(size * size * 4);
  const [wr, wg, wb] = hexRgb(wallHex);
  const k = size / 64;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const cx = Math.floor(x / (16 * k));
      const cy = Math.floor(y / (16 * k));
      const lx = (x % (16 * k)) / k;
      const ly = (y % (16 * k)) / k;
      const i = (y * size + x) * 4;
      let r = wr, gg = wg, b = wb;
      if (lx >= 3 && lx <= 12 && ly >= 4 && ly <= 12) {
        // Warm glow, a bit darker than batch 1 so the bloom stays readable.
        if (hash(cx, cy, seed) > 0.42) { r = 230; gg = 190; b = 120; } else { r = 30; gg = 40; b = 64; }
      } else if (lx < 1 || ly < 1) {
        r = Math.round(wr * 0.8); gg = Math.round(wg * 0.8); b = Math.round(wb * 0.8);
      }
      data[i] = r; data[i + 1] = gg; data[i + 2] = b; data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Glass fingerprints: smooth smudge arcs. Value noise is interpolated per pixel (no 8 px blocks), so the
// smudges fade softly. Used as an alpha map on the shelter glass.
function smoothNoise(x, y, s) {
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const fx = x - x0, fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(x0, y0, s), b = hash(x0 + 1, y0, s);
  const c = hash(x0, y0 + 1, s), d = hash(x0 + 1, y0 + 1, s);
  return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
}

function fingerprintTexture(THREE, size, seed) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const u = x / size * 6, v = y / size * 6;
      // Two octaves of smooth noise, then a ridge so the smudge reads as swirled lines.
      const n = 0.65 * smoothNoise(u, v, seed) + 0.35 * smoothNoise(u * 2.7, v * 2.7, seed + 7);
      const ridge = 1 - Math.abs(2 * n - 1);
      const a = Math.max(0, (ridge - 0.55) / 0.45);
      const val = Math.round(255 * Math.min(1, a * 0.9));
      data[i] = val; data[i + 1] = val; data[i + 2] = val; data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// Sign panel: bars in a 2x2 layout with a transparent background.
function signTexture(THREE, seed) {
  const w = 128;
  const h = 64;
  const rnd = mulberry32(seed);
  const data = new Uint8Array(w * h * 4);
  for (let row = 0; row < 2; row++) {
    const y0 = 12 + row * 26;
    let x = 8;
    while (x < w - 8) {
      const len = 8 + Math.floor(rnd() * 22);
      for (let y = y0; y < y0 + 8; y++) {
        for (let xx = x; xx < Math.min(w - 8, x + len); xx++) {
          const i = (y * w + xx) * 4;
          data[i] = 255; data[i + 1] = 255; data[i + 2] = 255; data[i + 3] = 255;
        }
      }
      x += len + 6;
    }
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

export function titleCard(params = {}) {
  const P = { ...meta.params, ...params };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const t = esc(P.title);
  const sub = esc(P.subtitle);
  return `<svg viewBox="0 0 1280 360" role="img" aria-label="${t}">`
    + '<defs><linearGradient id="tc-grad" x1="0" x2="1"><stop offset="0" stop-color="#ff6a8a"/><stop offset="1" stop-color="#58e1ff"/></linearGradient></defs>'
    + '<rect width="1280" height="360" fill="#0e0f1a"/>'
    + '<rect x="60" y="60" width="1160" height="240" fill="none" stroke="url(#tc-grad)" stroke-width="4"/>'
    + `<text x="640" y="200" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="104" fill="#ecebf5">${t}</text>`
    + `<text x="640" y="262" text-anchor="middle" font-family="sans-serif" font-size="34" fill="#a6a8c4" letter-spacing="6">${sub}</text>`
    + '</svg>';
}

export function build(THREE, params = {}) {
  const P = { ...meta.params, ...params };
  const phone = P.mode === 'phone' || (typeof globalThis.matchMedia === 'function' && globalThis.matchMedia('(max-width: 700px), (pointer: coarse)').matches);
  const TS = phone ? 32 : 64;
  const g = new THREE.Group();
  g.name = 'yuki-street-03';
  g.userData.label = phone
    ? 'Mode: phone (lighter). 32 px window maps, smaller glass map, fewer props.'
    : 'Mode: hero (desktop). 64 px window maps, 256 px smooth glass map, full props.';
  // Slots other pieces can use: the car lane and where a car sits in it.
  g.userData.slots = {
    carLane: { position: [0, 0.02, 0.9], heading: 0, note: 'Car lane, right-hand lane, facing +x' },
  };

  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra });
  const add = (mesh, shadow = true) => {
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    g.add(mesh);
    return mesh;
  };

  // Road, lane dashes, crossing, sidewalks, and a lane marking for the car slot.
  const road = new THREE.Mesh(new THREE.PlaneGeometry(44, 5), std(P.asphalt, { roughness: 0.95 }));
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.01;
  road.name = 'road';
  add(road, false);
  const dashGeo = new THREE.BoxGeometry(1.2, 0.01, 0.12);
  const laneMat = std(P.lane);
  for (let x = -20; x <= 20; x += 3) {
    const d = new THREE.Mesh(dashGeo, laneMat);
    d.position.set(x, 0.02, 0);
    add(d, false);
  }
  const laneEdge = new THREE.Mesh(new THREE.BoxGeometry(44, 0.01, 0.1), laneMat);
  laneEdge.position.set(0, 0.02, 1.0);
  add(laneEdge, false);
  const stripeGeo = new THREE.BoxGeometry(0.5, 0.01, 4.4);
  for (let k = 0; k < 6; k++) {
    const s = new THREE.Mesh(stripeGeo, laneMat);
    s.position.set(10 + k * 0.9, 0.02, 0);
    add(s, false);
  }
  const walkGeo = new THREE.BoxGeometry(44, 0.25, 2.0);
  const walkMat = std(P.sidewalk);
  for (const z of [-3.5, 3.5]) {
    const w = new THREE.Mesh(walkGeo, walkMat);
    w.position.set(0, 0.125, z);
    add(w);
  }

  // Buildings behind the far sidewalk. Emissive is lower than batch 1, so bloom stays readable.
  const shopMat = new THREE.MeshStandardMaterial({ color: 0x222233, emissive: new THREE.Color(P.shopGlow), emissiveIntensity: 0.5 });
  const signBase = signTexture(THREE, P.seed + 1);
  const signMat = new THREE.MeshStandardMaterial({
    color: 0x111111, emissive: new THREE.Color(P.signColor), emissiveMap: signBase, emissiveIntensity: P.signStrength,
    map: signBase, transparent: true, alphaTest: 0.5, roughness: 0.4,
  });
  const buildings = [
    { x: -9.5, w: 4.6, h: 8.2, wall: P.wallA },
    { x: -4.2, w: 3.4, h: 11.4, wall: P.wallB },
    { x: 0.6, w: 4.0, h: 6.1, wall: P.wallC },
    { x: 5.6, w: 4.2, h: 9.2, wall: P.wallD },
  ];
  buildings.forEach((b, i) => {
    const tex = windowTexture(THREE, b.wall, P.seed + 10 + i, TS);
    tex.repeat.set(b.w / 2, b.h / 2);
    const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, 3), std(0xffffff, { map: tex, roughness: 0.75 }));
    body.position.set(b.x, 0.25 + b.h / 2, -6);
    add(body);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.2, 0.3, 3.2), std(0x2b2d3a));
    roof.position.set(b.x, 0.25 + b.h + 0.15, -6);
    add(roof);
    const front = -6 + 1.5;
    const shop = new THREE.Mesh(new THREE.PlaneGeometry(b.w - 0.6, 1.1), shopMat);
    shop.position.set(b.x, 0.85, front + 0.02);
    add(shop, false);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.9), signMat);
    sign.position.set(b.x + 0.2, 0.25 + b.h * 0.8, front + 0.02);
    add(sign, false);
  });

  // Street lamps.
  const poleMat = std(0x3a3d4a, { metalness: 0.4, roughness: 0.5 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff1c2, emissive: 0xfff1c2, emissiveIntensity: 1.6 });
  for (const x of [-7, -1.5, 4, 9]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.8, 12), poleMat);
    pole.position.set(x, 0.25 + 1.9, 3.4);
    add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.07), poleMat);
    arm.position.set(x + 0.32, 0.25 + 3.7, 3.4);
    add(arm);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, phone ? 10 : 20, 14), lampMat);
    head.position.set(x + 0.62, 0.25 + 3.62, 3.4);
    add(head, false);
  }

  // Bus stop: roof, clear glass with fingerprints, posts. The glass is a physical material with low
  // opacity and a faint tint, so the stop reads as glass and the bench behind it stays visible.
  const stop = new THREE.Group();
  const fpTex = fingerprintTexture(THREE, phone ? 64 : 256, P.seed + 40);
  fpTex.repeat.set(2, 2);
  const glass = new THREE.MeshPhysicalMaterial({
    name: 'bus shelter glass',
    color: 0xdff4ff, transparent: true, opacity: 0.16, roughness: 0.12, metalness: 0,
    clearcoat: 1, clearcoatRoughness: 0.05, ior: 1.5,
    depthWrite: false,
  });
  glass.userData.fingerprints = true;
  // Fingerprints: a separate faint white smudge layer over the clear glass.
  const smudge = new THREE.MeshBasicMaterial({ color: 0xffffff, alphaMap: fpTex, transparent: true, opacity: 0.12, depthWrite: false });
  smudge.name = "bus shelter glass fingerprints";
  const roofStop = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 1.3), std(0x3d4a5e));
  roofStop.position.set(0, 2.45, 0);
  stop.add(roofStop);
  const backGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.1), glass);
  backGlass.position.set(0, 1.3, -0.5);
  backGlass.name = 'shelterGlass';
  stop.add(backGlass);
  const backSmudge = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.1), smudge);
  backSmudge.position.set(0, 1.3, -0.495);
  stop.add(backSmudge);
  const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.1), glass);
  sideGlass.rotation.y = Math.PI / 2;
  sideGlass.position.set(-1.2, 1.3, 0.1);
  stop.add(sideGlass);
  const sideSmudge = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.1), smudge);
  sideSmudge.rotation.y = Math.PI / 2;
  sideSmudge.position.set(-1.195, 1.3, 0.1);
  stop.add(sideSmudge);
  for (const x of [-1.2, 1.2]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.3, 0.08), poleMat);
    post.position.set(x, 1.4, 0.5);
    stop.add(post);
  }
  stop.position.set(-1.5, 0.25, 3.6);
  g.add(stop);

  // Bench and bin.
  const benchMat = std(0x7a5a3c, { roughness: 0.65 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.42), benchMat);
  seat.position.set(2.5, 0.7, 3.6);
  add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.4, 0.06), benchMat);
  back.position.set(2.5, 0.95, 3.4);
  add(back);
  for (const x of [2.0, 3.0]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.66, 0.4), poleMat);
    leg.position.set(x, 0.33 + 0.25, 3.6);
    add(leg);
  }
  const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.7, phone ? 12 : 24), std(0x2e5a44));
  bin.position.set(-4.5, 0.25 + 0.35, 3.8);
  add(bin);

  // Vending machine on the far sidewalk.
  const vend = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, 0.7), std(0xd9e3ee, { roughness: 0.5 }));
  vend.position.set(8.4, 0.25 + 0.95, -3.9);
  add(vend);
  const vendPanel = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.2), new THREE.MeshStandardMaterial({ color: 0x0c1f2a, emissive: 0x58e1ff, emissiveIntensity: 0.8 }));
  vendPanel.position.set(8.4, 0.25 + 1.2, -3.53);
  add(vendPanel, false);

  // Traffic cones in the lane, away from the car slot.
  const coneMat = std(0xff7a1a, { roughness: 0.6 });
  const band = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  for (const [x, z] of [[-2.2, -1.2], [-1.9, -0.6], [-1.6, -1.6]]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.5, phone ? 10 : 18), coneMat);
    cone.position.set(x, 0.25, z);
    add(cone);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.06, phone ? 10 : 18), band);
    b.position.set(x, 0.25, z);
    add(b, false);
  }

  // New props.
  // Traffic light on a pole at the crossing: three small lamps, only the green one lit.
  const tl = new THREE.Group();
  const tlPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 3.2, 10), poleMat);
  tlPole.position.set(0, 1.6, 0);
  tl.add(tlPole);
  const tlBox = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.7, 0.22), std(0x1d1f28, { roughness: 0.6 }));
  tlBox.position.set(0, 3.1, 0);
  tl.add(tlBox);
  const lampCols = [[0x553333, 0], [0x554a22, 0], [0x2aa86a, 0.9]];
  lampCols.forEach(([c, e], i) => {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: e }));
    lamp.position.set(0, 3.27 - i * 0.2, 0.12);
    tl.add(lamp);
  });
  tl.position.set(4.6, 0.25, -1.8);
  tl.name = 'trafficLight';
  g.add(tl);

  // Postbox: red, with a slot and a cap.
  const postbox = new THREE.Group();
  const pbBody = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.8, phone ? 12 : 24), std(0xb8322a, { roughness: 0.5 }));
  pbBody.position.y = 0.4;
  postbox.add(pbBody);
  const pbTop = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), std(0xb8322a, { roughness: 0.5 }));
  pbTop.position.y = 0.8;
  postbox.add(pbTop);
  const pbSlot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.02), std(0x2a0c0a));
  pbSlot.position.set(0, 0.62, 0.2);
  postbox.add(pbSlot);
  postbox.position.set(-6.8, 0.25, 3.6);
  postbox.name = 'postbox';
  g.add(postbox);

  // Hydrant: yellow-red body, cap and two side nozzles.
  const hyd = new THREE.Group();
  const hydMat = std(0xd9432f, { roughness: 0.5 });
  const hydBody = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.6, phone ? 10 : 20), hydMat);
  hydBody.position.y = 0.3;
  hyd.add(hydBody);
  const hydCap = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), hydMat);
  hydCap.position.y = 0.6;
  hyd.add(hydCap);
  for (const s of [-1, 1]) {
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 10), hydMat);
    nozzle.rotation.z = Math.PI / 2;
    nozzle.position.set(s * 0.14, 0.32, 0);
    hyd.add(nozzle);
  }
  hyd.position.set(-9.0, 0.25, 3.6);
  hyd.name = 'hydrant';
  g.add(hyd);

  // Planters: wooden boxes with rounded green shrubs.
  const plantMat = std(0x4f7a3a, { roughness: 0.9 });
  const woodMat = std(0x6b4a2f, { roughness: 0.7 });
  for (const x of [6.5, 7.6]) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.4, 0.6), woodMat);
    box.position.set(x, 0.45, 3.9);
    add(box);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.34, phone ? 10 : 18, 12), plantMat);
    bush.position.set(x, 0.85, 3.9);
    bush.scale.set(1, 0.7, 0.9);
    add(bush);
  }

  // Bike rack: a row of inverted-U hoops on a base bar.
  const rackMat = std(0x5a5f6e, { metalness: 0.6, roughness: 0.4 });
  const rackBar = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.05, 0.05), rackMat);
  rackBar.position.set(-2.8, 0.3, 4.6);
  add(rackBar);
  for (let k = 0; k < 4; k++) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 8, phone ? 12 : 24, Math.PI), rackMat);
    hoop.position.set(-3.7 + k * 0.6, 0.5, 4.6);
    add(hoop);
  }

  // Car in the lane: a simple original hatchback, parked in the right-hand lane facing +x.
  const car = new THREE.Group();
  car.name = 'lane car';
  const [cx, cy, cz] = g.userData.slots.carLane.position;
  car.position.set(cx, cy, cz - 0.1);
  const bodyMat = std(0x3c7fbf, { roughness: 0.35, metalness: 0.3 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x14202c, roughness: 0.08, metalness: 0.1, clearcoat: 1 });
  const tyreMat = std(0x18181c, { roughness: 0.9 });
  const lampOn = new THREE.MeshStandardMaterial({ color: 0xfff1c2, emissive: 0xfff1c2, emissiveIntensity: 1.2 });
  const lower = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.55, 1.6), bodyMat);
  lower.position.set(0, 0.5, 0);
  car.add(lower);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.55, 1.45), bodyMat);
  cabin.position.set(-0.2, 1.02, 0);
  car.add(cabin);
  const roofGlass = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.42, 1.5), glassMat);
  roofGlass.position.set(-0.2, 1.02, 0);
  car.add(roofGlass);
  for (const x of [-1.0, 1.0]) {
    for (const z of [-0.82, 0.82]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.24, phone ? 12 : 22), tyreMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(x, 0.3, z);
      car.add(wheel);
    }
  }
  for (const z of [-0.5, 0.5]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), lampOn);
    lamp.position.set(1.82, 0.6, z);
    car.add(lamp);
  }
  car.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.add(car);

  // Extra props: a row of bollards, a newspaper stand and a second bench.
  const bollardMat = std(0xd9d4c8, { roughness: 0.6 });
  for (let k = 0; k < 4; k++) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.7, phone ? 8 : 14), bollardMat);
    b.position.set(-6.5 + k * 0.7, 0.35, 5.2);
    add(b);
  }
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.1, 0.5), std(0x2f5d7a, { roughness: 0.5 }));
  stand.position.set(-4.6, 0.55, 3.9);
  add(stand);
  const paper = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.36), std(0xf2efe6, { roughness: 0.9 }));
  paper.position.set(-4.6, 1.13, 3.9);
  add(paper, false);
  const bench2 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.42), std(0x7a5a3c, { roughness: 0.65 }));
  bench2.position.set(8.8, 0.7, 3.6);
  add(bench2);

  return g;
}
