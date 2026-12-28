// Yuki: small street scene with four buildings, signs, street props and a title card.
// Windows, signs and shopfronts are procedural textures. No fonts or images are bundled.
// Original code, MIT. Imports nothing: THREE is passed in.

export const meta = {
  id: 'yuki-street-scene-01',
  name: 'Tora Street, evening street scene',
  role: 'Environment, props and graphics',
  agent: 'Yuki',
  batch: 1,
  view: '3d',
  tags: ['environment', 'street', 'buildings', 'signs', 'props', 'title card'],
  original: true,
  license: 'MIT',
  description: 'A short street with four original buildings, glowing signs, lamps, a bus stop, a bench, a vending machine, cones and a crossing. Includes a title card graphic.',
  materials: ['MeshStandardMaterial (procedural windows)', 'MeshStandardMaterial (emissive signs)', 'MeshStandardMaterial (props)'],
  sources: [],
  fonts: [],
  titleCard: true,
  params: {
    asphalt: '#2a2d36', lane: '#e8e0c8', sidewalk: '#b9b4c4',
    wallA: '#c9b8a6', wallB: '#7d8fa6', wallC: '#d6a6a0', wallD: '#9fb8a8',
    shopGlow: '#ffd7a0', signColor: '#ff5f9e', seed: 11,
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

// 64x64 texel tile holding a 4x4 grid of windows on a wall of the given colour.
function windowTexture(THREE, wallHex, seed) {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  const [wr, wg, wb] = hexRgb(wallHex);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const cx = Math.floor(x / 16);
      const cy = Math.floor(y / 16);
      const lx = x % 16;
      const ly = y % 16;
      const i = (y * size + x) * 4;
      let r = wr, gg = wg, b = wb;
      if (lx >= 3 && lx <= 12 && ly >= 4 && ly <= 12) {
        if (hash(cx, cy, seed) > 0.42) { r = 255; gg = 214; b = 140; } else { r = 30; gg = 40; b = 64; }
      } else if (lx === 0 || ly === 0) {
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

// Sign panel: horizontal bars in a 2x2 layout with a transparent background.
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
  const g = new THREE.Group();
  g.name = 'yuki-street';
  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra });
  const add = (mesh, shadow = true) => {
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    g.add(mesh);
    return mesh;
  };

  // road, lane dashes, crossing, sidewalks
  const road = new THREE.Mesh(new THREE.PlaneGeometry(44, 5), std(P.asphalt, { roughness: 0.95 }));
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.01;
  add(road, false);
  const dashGeo = new THREE.BoxGeometry(1.2, 0.01, 0.12);
  const laneMat = std(P.lane);
  for (let x = -20; x <= 20; x += 3) {
    const d = new THREE.Mesh(dashGeo, laneMat);
    d.position.set(x, 0.02, 0);
    add(d, false);
  }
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

  // four buildings behind the far sidewalk
  const shopMat = new THREE.MeshStandardMaterial({ color: 0x222233, emissive: new THREE.Color(P.shopGlow), emissiveIntensity: 1.4 });
  const signBase = signTexture(THREE, P.seed + 1);
  const signMat = new THREE.MeshStandardMaterial({
    color: 0x111111, emissive: new THREE.Color(P.signColor), emissiveMap: signBase, emissiveIntensity: 2.2,
    map: signBase, transparent: true, alphaTest: 0.5, roughness: 0.4,
  });
  const buildings = [
    { x: -9.5, w: 4.6, h: 8.2, wall: P.wallA },
    { x: -4.2, w: 3.4, h: 11.4, wall: P.wallB },
    { x: 0.6, w: 4.0, h: 6.1, wall: P.wallC },
    { x: 5.6, w: 4.2, h: 9.2, wall: P.wallD },
  ];
  buildings.forEach((b, i) => {
    const tex = windowTexture(THREE, b.wall, P.seed + 10 + i);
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

  // street lamps
  const poleMat = std(0x3a3d4a, { metalness: 0.4, roughness: 0.5 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff1c2, emissive: 0xfff1c2, emissiveIntensity: 2.5 });
  for (const x of [-7, -1.5, 4, 9]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.8, 12), poleMat);
    pole.position.set(x, 0.25 + 1.9, 3.4);
    add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.07), poleMat);
    arm.position.set(x + 0.32, 0.25 + 3.7, 3.4);
    add(arm);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 14), lampMat);
    head.position.set(x + 0.62, 0.25 + 3.62, 3.4);
    add(head, false);
  }

  // bus stop: roof, back glass, posts
  const stop = new THREE.Group();
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.35, roughness: 0.1, metalness: 0.2 });
  const roofStop = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 1.3), std(0x3d4a5e));
  roofStop.position.set(0, 2.45, 0);
  stop.add(roofStop);
  const backGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.1), glass);
  backGlass.position.set(0, 1.3, -0.5);
  stop.add(backGlass);
  for (const x of [-1.2, 1.2]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.3, 0.08), poleMat);
    post.position.set(x, 1.4, 0.5);
    stop.add(post);
  }
  stop.position.set(-1.5, 0.25, 3.6);
  g.add(stop);

  // bench and bin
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
  const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.7, 24), std(0x2e5a44));
  bin.position.set(-4.5, 0.25 + 0.35, 3.8);
  add(bin);

  // vending machine on the far sidewalk
  const vend = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, 0.7), std(0xd9e3ee, { roughness: 0.5 }));
  vend.position.set(8.4, 0.25 + 0.95, -3.9);
  add(vend);
  const vendPanel = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.2), new THREE.MeshStandardMaterial({ color: 0x0c1f2a, emissive: 0x58e1ff, emissiveIntensity: 1.6 }));
  vendPanel.position.set(8.4, 0.25 + 1.2, -3.53);
  add(vendPanel, false);

  // traffic cones on the road
  const coneMat = std(0xff7a1a, { roughness: 0.6 });
  const band = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  for (const [x, z] of [[-2.2, -1.2], [-1.9, -0.6], [-1.6, -1.6]]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.5, 18), coneMat);
    cone.position.set(x, 0.25, z);
    add(cone);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.06, 18), band);
    b.position.set(x, 0.25, z);
    add(b, false);
  }

  return g;
}
