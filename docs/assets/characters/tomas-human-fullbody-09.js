// Tomas Hale: realistic full-body character, batch 9 (a revision of batch 8). Original code, MIT.
// Imports nothing: THREE is passed in.
// Body, head, palms and clothes are signed-distance shapes turned into smooth meshes by a surface-nets pass
// (no lookup tables). The torso is a loft: elliptic cross-sections at keyed heights, blended smoothly. The jacket
// is a closed shell over that loft, with a V-collar that shows the shirt, a zip line, sleeve cuffs and soft folds.
// The head has a jaw, chin, cheeks, a brow ridge, a nose with wings and nostrils, carved eye sockets, lids with a
// glossy cornea, and lips with a cupid's bow. Brows and flyaway hairs are fine strands. Hands are about face length:
// a palm with knuckles, four fingers of three joints with nails, and a thumb.
// Light through skin: a vertex tint (ears, nose tip, cheeks, under the eyes) on the skin meshes; it is a colour
// attribute, not a map.
// Rig: root -> pelvis (tilt and height) -> legs (hip, knee, ankle, with a two-bone solve so the feet stay on the floor)
// and chest (lean, twist, breathing) -> shoulders -> elbows -> wrists -> finger joints; head (look-at target).
// Poses: relaxed (weight on one leg, hip tilt, S-curve spine, relaxed shoulders), pockets (hands by the hips),
// walk (mid-step gait). Switch with params.pose or userData.setPose(name). Expressions: neutral and smile.
// Idle: breathing, weight shift, blinking, head look-at.
// Maps really built: skin albedo, pore normal (normal strength 0.8), roughness and cavity ambient-occlusion;
// iris albedo; jacket weave normal and weave bump. Nothing else is declared.
// Hero mode (desktop): finer grids and 140 strands. Phone mode: coarser grids and 50 strands.

export const meta = {
  id: 'tomas-human-fullbody-09',
  name: 'Tomas Hale, realistic full-body character (revision 9)',
  role: 'Characters',
  agent: 'Mei',
  batch: 9,
  view: '3d',
  tags: ['character', 'realistic', 'human', 'full body', 'rig', 'skin', 'cloth', 'hair', 'eyes', 'hands', 'poses'],
  original: true,
  license: 'MIT',
  description: 'Tomas Hale is an original realistic adult figure, about 1.82 units tall (about 7.5 heads), standing in one of three poses: relaxed with weight on one leg, hands in pockets, or a walking step. Each pose is driven by a joint hierarchy, so the legs, hips, spine, shoulders, arms and head move together. His torso is a smooth loft with a chest and a waist. He wears a closed jacket with a zip and a V-collar that shows a shirt, trousers, and leather shoes with soles and laces. His head has a jaw, chin, cheekbones, brow ridge, a nose with wings and nostrils, lips with a cupid\'s bow, and ears. His eyes sit in carved sockets, with a sclera, an iris with fibres and a pupil, and upper and lower lids that close. His hair is a shell of clumps with a hairline and strands. Each hand is about face length, with five jointed digits and knuckles. The body breathes, blinks, shifts weight slightly and turns its head to a look-at target. Three poses and two expressions can be switched in the settings. Hero mode on desktop, lighter mode on phones.',
  materials: [
    'MeshPhysicalMaterial (skin: canvas albedo, pore normal at strength 0.8, roughness and cavity maps, sheen)',
    'MeshPhysicalMaterial (sclera, clear coat; iris: canvas albedo map, clear coat; cornea glaze)',
    'MeshStandardMaterial (jacket: woven normal and weave bump maps; shirt, trousers, shoe leather, sole, hair, lips, strands)',
  ],
  sources: [],
  fonts: [],
  pbr: {
    normalStrength: 0.8,
    maps: {
      skin: ['albedo', 'normal', 'roughness', 'ao'],
      iris: ['albedo'],
      jacket: ['normal', 'bump'],
    },
  },
  presets: ['golden-hour', 'neon-night', 'overcast'],
  params: {
    mode: 'hero', skin: '#c99a7a', hair: '#3b2a20', jacket: '#4e5d4a', shirt: '#e8e4da', trousers: '#2f3a4d',
    shoes: '#4a2e1d', eyes: '#5b4a2e', seed: 7, pose: 'relaxed', expression: 'neutral',
    heroHair: 2200, phoneHair: 220, lookAt: [0.5, 1.66, 2.6],
  },
  camera: { pos: [1.9, 1.25, 3.0], target: [0, 0.95, 0] },
  // Head close-ups for the viewer's close-up list.
  headViews: {
    'face-front': { label: 'Face front', pos: [0, 1.70, 0.85], target: [0, 1.68, 0] },
    'face-34': { label: 'Face 3/4', pos: [0.55, 1.72, 0.68], target: [0, 1.68, 0] },
    'face-profile': { label: 'Profile', pos: [0.9, 1.70, 0.0], target: [0, 1.68, 0] },
    'eye-macro': { label: 'Eye close-up', pos: [0.03, 1.71, 0.36], target: [0.032, 1.705, 0.078] },
    'hair-top': { label: 'Hair from above', pos: [0.0, 2.25, 0.35], target: [0, 1.74, 0] },
    'hair-back': { label: 'Hair from behind', pos: [0, 1.80, -0.85], target: [0, 1.68, 0] },
  },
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

// Seamless value noise on the unit square.
function makeNoise(seed, G) {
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
    const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx;
    const bot = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx;
    return top + (bot - top) * sy;
  };
}

// ---------- signed distance shapes ----------
const smin = (a, b, k) => {
  if (k <= 0) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const smax = (a, b, k) => -smin(-a, -b, k);
function ell(x, y, z, cx, cy, cz, rx, ry, rz) {
  const px = (x - cx) / rx;
  const py = (y - cy) / ry;
  const pz = (z - cz) / rz;
  const k0 = Math.sqrt(px * px + py * py + pz * pz);
  const qx = px / rx;
  const qy = py / ry;
  const qz = pz / rz;
  const k1 = Math.sqrt(qx * qx + qy * qy + qz * qz);
  if (k1 < 1e-9) return -Math.min(rx, ry, rz);
  return (k0 * (k0 - 1)) / k1;
}
function cap(x, y, z, ax, ay, az, bx, by, bz, ra, rb) {
  const pax = x - ax;
  const pay = y - ay;
  const paz = z - az;
  const bax = bx - ax;
  const bay = by - ay;
  const baz = bz - az;
  const h = clamp((pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz), 0, 1);
  const dx = pax - bax * h;
  const dy = pay - bay * h;
  const dz = paz - baz * h;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * h);
}
const sph = (x, y, z, cx, cy, cz, r) => Math.hypot(x - cx, y - cy, z - cz) - r;

const NOISE = makeNoise(21, 24);

// Surface nets: sample a field on a grid, put one vertex in each cell that the surface crosses, join them
// into quads, project each vertex onto the surface, take normals from the field gradient.
// F takes root coordinates; the box and the output are in local coordinates (origin O in root space).
function surfaceGeometry(THREE, F, box, step, O, tint = null) {
  const [x0, y0, z0, x1, y1, z1] = box;
  const nx = Math.ceil((x1 - x0) / step) + 1;
  const ny = Math.ceil((y1 - y0) / step) + 1;
  const nz = Math.ceil((z1 - z0) / step) + 1;
  const V = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        V[i + nx * (j + ny * k)] = F(x0 + i * step + O[0], y0 + j * step + O[1], z0 + k * step + O[2]);
      }
    }
  }
  const cx = nx - 1;
  const cy = ny - 1;
  const cz = nz - 1;
  const cell = new Int32Array(Math.max(1, cx * cy * cz)).fill(-1);
  const CO = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const cv = new Float32Array(8);
  const P = [];
  for (let k = 0; k < cz; k++) {
    for (let j = 0; j < cy; j++) {
      for (let i = 0; i < cx; i++) {
        let neg = 0;
        for (let c = 0; c < 8; c++) {
          const v = V[(i + CO[c][0]) + nx * ((j + CO[c][1]) + ny * (k + CO[c][2]))];
          cv[c] = v;
          if (v < 0) neg++;
        }
        if (neg === 0 || neg === 8) continue;
        let sx = 0;
        let sy = 0;
        let sz = 0;
        let n = 0;
        for (const [a, b] of EDGES) {
          const va = cv[a];
          const vb = cv[b];
          if ((va < 0) === (vb < 0)) continue;
          const t = va / (va - vb);
          const A = CO[a];
          const B = CO[b];
          sx += A[0] + (B[0] - A[0]) * t;
          sy += A[1] + (B[1] - A[1]) * t;
          sz += A[2] + (B[2] - A[2]) * t;
          n++;
        }
        cell[i + cx * (j + cy * k)] = P.length / 3;
        P.push(i + sx / n, j + sy / n, k + sz / n);
      }
    }
  }
  const I = [];
  const quad = (a, b, c, d) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    I.push(a, b, c, a, c, d);
  };
  const sv = (i, j, k) => V[i + nx * (j + ny * k)];
  for (let k = 1; k < nz - 1; k++) {
    for (let j = 1; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        if ((sv(i, j, k) < 0) === (sv(i + 1, j, k) < 0)) continue;
        quad(cell[i + cx * (j - 1 + cy * (k - 1))], cell[i + cx * (j + cy * (k - 1))], cell[i + cx * (j + cy * k)], cell[i + cx * (j - 1 + cy * k)]);
      }
    }
  }
  for (let k = 1; k < nz - 1; k++) {
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        if ((sv(i, j, k) < 0) === (sv(i, j + 1, k) < 0)) continue;
        quad(cell[i - 1 + cx * (j + cy * (k - 1))], cell[i + cx * (j + cy * (k - 1))], cell[i + cx * (j + cy * k)], cell[i - 1 + cx * (j + cy * k)]);
      }
    }
  }
  for (let k = 0; k < nz - 1; k++) {
    for (let j = 1; j < ny - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        if ((sv(i, j, k) < 0) === (sv(i, j, k + 1) < 0)) continue;
        quad(cell[i - 1 + cx * (j - 1 + cy * k)], cell[i + cx * (j - 1 + cy * k)], cell[i + cx * (j + cy * k)], cell[i - 1 + cx * (j + cy * k)]);
      }
    }
  }
  const nv = P.length / 3;
  const pos = new Float32Array(nv * 3);
  const nor = new Float32Array(nv * 3);
  const e = step * 0.5;
  for (let v = 0; v < nv; v++) {
    let x = x0 + P[3 * v] * step;
    let y = y0 + P[3 * v + 1] * step;
    let z = z0 + P[3 * v + 2] * step;
    const rx = x + O[0];
    const ry = y + O[1];
    const rz = z + O[2];
    const d = F(rx, ry, rz);
    const gx = F(rx + e, ry, rz) - F(rx - e, ry, rz);
    const gy = F(rx, ry + e, rz) - F(rx, ry - e, rz);
    const gz = F(rx, ry, rz + e) - F(rx, ry, rz - e);
    const g2 = gx * gx + gy * gy + gz * gz || 1e-12;
    // Newton step onto the surface, limited to 1.5 grid steps so a weak gradient cannot fling a vertex away.
    const lim = step * 1.5;
    const mv = (q) => clamp(q, -lim, lim);
    x -= mv((d * gx) / g2);
    y -= mv((d * gy) / g2);
    z -= mv((d * gz) / g2);
    pos[3 * v] = x;
    pos[3 * v + 1] = y;
    pos[3 * v + 2] = z;
    const gl = Math.sqrt(g2) || 1;
    nor[3 * v] = gx / gl;
    nor[3 * v + 1] = gy / gl;
    nor[3 * v + 2] = gz / gl;
  }
  // Make every triangle face the same way as the field gradient.
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3;
    const b = I[t + 1] * 3;
    const c = I[t + 2] * 3;
    const ux = pos[b] - pos[a];
    const uy = pos[b + 1] - pos[a + 1];
    const uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a];
    const vy = pos[c + 1] - pos[a + 1];
    const vz = pos[c + 2] - pos[a + 2];
    const cxn = uy * vz - uz * vy;
    const cyn = uz * vx - ux * vz;
    const czn = ux * vy - uy * vx;
    const dot = cxn * (nor[a] + nor[b] + nor[c]) + cyn * (nor[a + 1] + nor[b + 1] + nor[c + 1]) + czn * (nor[a + 2] + nor[b + 2] + nor[c + 2]);
    if (dot < 0) {
      const tmp = I[t + 1];
      I[t + 1] = I[t + 2];
      I[t + 2] = tmp;
    }
  }
  // Cylindrical UVs in root space, with the seam fixed so no triangle stretches across it.
  const uv = new Float32Array(nv * 2);
  for (let v = 0; v < nv; v++) {
    const x = pos[3 * v] + O[0];
    const y = pos[3 * v + 1] + O[1];
    const z = pos[3 * v + 2] + O[2];
    uv[2 * v] = Math.atan2(x, z) / TAU + 0.5;
    uv[2 * v + 1] = y * 2.5;
  }
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t];
    const b = I[t + 1];
    const c = I[t + 2];
    const us = [uv[2 * a], uv[2 * b], uv[2 * c]];
    if (Math.max(...us) - Math.min(...us) > 0.5) {
      for (const q of [a, b, c]) if (uv[2 * q] < 0.5) uv[2 * q] += 1;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (tint) {
    // Vertex tint: a light-through-skin colour per vertex (ears, nose, cheeks, under the eyes).
    const col = new Float32Array(nv * 3);
    for (let v = 0; v < nv; v++) {
      const c = tint(pos[3 * v] + O[0], pos[3 * v + 1] + O[1], pos[3 * v + 2] + O[2]);
      col[3 * v] = c[0];
      col[3 * v + 1] = c[1];
      col[3 * v + 2] = c[2];
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  g.setIndex(I.length > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : I);
  return g;
}

// Skin: albedo with blotches and redness, a pore normal map from a height field, a roughness map and a
// cavity map (darker in the pores and creases).
function skinTextures(THREE, S, seed, base) {
  const n = makeNoise(seed, 16);
  const n2 = makeNoise(seed + 5, 64);
  const H = new Float32Array(S * S);
  const A = new Uint8ClampedArray(S * S * 4);
  const R = new Uint8ClampedArray(S * S * 4);
  const C = new Uint8ClampedArray(S * S * 4);
  const c3 = [1, 3, 5].map((o) => parseInt(base.slice(o, o + 2), 16) / 255);
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const u = i / S;
      const v = j / S;
      const blotch = n(u * 2, v * 2) * 0.6 + n(u * 5, v * 5) * 0.3 + n2(u * 9, v * 9) * 0.1;
      const pore = n2(u * 40, v * 40) * 0.45 + n(u * 16, v * 16) * 0.35 + n(u * 6, v * 6) * 0.2;
      H[j * S + i] = pore * 0.6 + blotch * 0.4;
      const k = (j * S + i) * 4;
      const tint = (blotch - 0.5) * 0.1;
      A[k] = Math.min(255, (c3[0] + tint + 0.01 * (n(u * 10, v * 10) - 0.5)) * 255);
      A[k + 1] = Math.min(255, (c3[1] + tint * 0.6) * 255);
      A[k + 2] = Math.min(255, (c3[2] + tint * 0.4) * 255);
      A[k + 3] = 255;
      const rough = 0.42 + 0.12 * (pore - 0.5) + 0.06 * (blotch - 0.5);
      R[k] = R[k + 1] = R[k + 2] = clamp(rough, 0, 1) * 255;
      R[k + 3] = 255;
    }
  }
  // Cavity: darker where the height field is lower than its neighbourhood average.
  const hAt = (i, j) => H[((j + S) % S) * S + ((i + S) % S)];
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const avg = (hAt(i - 2, j) + hAt(i + 2, j) + hAt(i, j - 2) + hAt(i, j + 2)) * 0.25;
      const cav = clamp(0.88 + (hAt(i, j) - avg) * 1.6, 0.55, 1);
      const k = (j * S + i) * 4;
      C[k] = C[k + 1] = C[k + 2] = cav * 255;
      C[k + 3] = 255;
    }
  }
  const alb = new THREE.DataTexture(A, S, S);
  alb.colorSpace = THREE.SRGBColorSpace;
  alb.wrapS = alb.wrapT = THREE.RepeatWrapping;
  alb.repeat.set(3, 3);
  alb.needsUpdate = true;
  const N = new Uint8ClampedArray(S * S * 4);
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const dx = (hAt(i - 1, j) - hAt(i + 1, j)) * 1.6;
      const dy = (hAt(i, j - 1) - hAt(i, j + 1)) * 1.6;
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
  nrm.repeat.set(3, 3);
  nrm.needsUpdate = true;
  const rough = new THREE.DataTexture(R, S, S);
  rough.wrapS = rough.wrapT = THREE.RepeatWrapping;
  rough.repeat.set(3, 3);
  rough.needsUpdate = true;
  const ao = new THREE.DataTexture(C, S, S);
  ao.wrapS = ao.wrapT = THREE.RepeatWrapping;
  ao.repeat.set(3, 3);
  ao.needsUpdate = true;
  return { alb, nrm, rough, ao };
}

// Cloth weave: a small over-under pattern, used as a normal map on the jacket.
function weaveNormal(THREE, S, tiles) {
  const N = new Uint8ClampedArray(S * S * 4);
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const u = (i / S) * tiles * TAU;
      const v = (j / S) * tiles * TAU;
      const dx = Math.cos(u) * Math.sin(v * 0.5) * 0.25;
      const dy = Math.sin(v) * Math.cos(u * 0.5) * 0.25;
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
  t.repeat.set(6, 6);
  t.needsUpdate = true;
  return t;
}

// Weave height map: the same over-under pattern as a grey height, used as a bump map.
function weaveBump(THREE, S, tiles) {
  const B = new Uint8ClampedArray(S * S * 4);
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const u = (i / S) * tiles * TAU;
      const v = (j / S) * tiles * TAU;
      const h = clamp(0.5 + 0.25 * Math.cos(u) * Math.sin(v * 0.5) + 0.25 * Math.sin(v) * Math.cos(u * 0.5), 0, 1);
      const k = (j * S + i) * 4;
      B[k] = B[k + 1] = B[k + 2] = h * 255;
      B[k + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(B, S, S);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 6);
  t.needsUpdate = true;
  return t;
}

// Iris: dark limbal ring, coloured ring, radial fibres, a collarette and a dark pupil.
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
  grad.addColorStop(0.9, '#2a2118');
  grad.addColorStop(1, '#0d0a08');
  g.fillStyle = grad;
  g.beginPath(); g.arc(c, c, c - 1, 0, TAU); g.fill();
  for (let i = 0; i < 220; i++) {
    const a = rand() * TAU;
    const r0 = S * (0.15 + rand() * 0.05);
    const r1 = S * (0.32 + rand() * 0.14);
    g.strokeStyle = rand() < 0.5 ? 'rgba(255,240,210,0.16)' : 'rgba(20,12,4,0.2)';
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
  // Catch-light so the eye reads as wet.
  g.fillStyle = 'rgba(255,255,255,0.55)';
  g.beginPath(); g.arc(c + S * 0.18, c - S * 0.2, S * 0.05, 0, TAU); g.fill();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Strand ribbons: each strand is a tapered band along a path, with root and tip colours.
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
      const w = s.w0 * (1 - 0.7 * t);
      const p = s.pts[i];
      pos.push(p.x + B.x * w * 0.5, p.y + B.y * w * 0.5, p.z + B.z * w * 0.5);
      pos.push(p.x - B.x * w * 0.5, p.y - B.y * w * 0.5, p.z - B.z * w * 0.5);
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

// ---------- shapes in root coordinates (floor at y = 0, figure faces +z) ----------
const HEAD_Y = 1.68;

// Torso loft: elliptic cross-sections at keyed heights. Each key is [y, half width, half depth, centre z].
const LOFT = [
  [0.92, 0.15, 0.1, 0.0],
  [1.02, 0.138, 0.09, 0.0],
  [1.12, 0.132, 0.086, 0.0],
  [1.22, 0.14, 0.096, 0.004],
  [1.31, 0.155, 0.108, 0.008],
  [1.39, 0.165, 0.112, 0.006],
  [1.46, 0.16, 0.1, 0.0],
  [1.5, 0.105, 0.075, -0.004],
];
function loftAt(y) {
  const K = LOFT;
  if (y <= K[0][0]) return [K[0][1], K[0][2], K[0][3]];
  for (let i = 0; i < K.length - 1; i++) {
    const a = K[i];
    const b = K[i + 1];
    if (y <= b[0]) {
      const t = (y - a[0]) / (b[0] - a[0]);
      const s = t * t * (3 - 2 * t);
      return [a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s, a[3] + (b[3] - a[3]) * s];
    }
  }
  const e = K[K.length - 1];
  return [e[1], e[2], e[3]];
}
function torsoF(x, y, z) {
  const [rx, rz, zc] = loftAt(y);
  const q = Math.hypot(x / rx, (z - zc) / rz);
  let d = (q - 1) * Math.min(rx, rz);
  // Pectoral and shoulder masses, blended wide so they read as muscle, not as lumps.
  d = smin(d, ell(x, y, z, 0.074, 1.38, 0.076, 0.07, 0.05, 0.034), 0.09);
  d = smin(d, ell(x, y, z, -0.074, 1.38, 0.076, 0.07, 0.05, 0.034), 0.09);
  d = smin(d, sph(x, y, z, 0.17, 1.44, 0, 0.05), 0.07);
  d = smin(d, sph(x, y, z, -0.17, 1.44, 0, 0.05), 0.07);
  return d;
}
// Neck: a column that flares into the trapezius slope at the base, with two sternocleidomastoid cords
// running from behind the ears to the notch of the collarbone, and a small Adam's apple at the front.
function neckF(x, y, z) {
  let d = cap(x, y, z, 0, 1.42, -0.01, 0, 1.6, -0.014, 0.056, 0.047);
  d = smin(d, ell(x, y, z, 0, 1.4, -0.012, 0.085, 0.035, 0.07), 0.04);
  for (const s of [1, -1]) {
    d = smin(d, cap(x, y, z, 0.034 * s, 1.6, -0.006, 0.02 * s, 1.45, 0.035, 0.0088, 0.0065), 0.01);
  }
  d = smin(d, ell(x, y, z, 0, 1.528, 0.036, 0.0105, 0.0155, 0.0105), 0.008);
  return d;
}
// Jacket: a closed shell over the torso loft. A V-notch at the front top shows the shirt; a zip runs down the front.
function jacketF(x, y, z) {
  let d = torsoF(x, y, z) - 0.016;
  // V-collar: removes the front centre above y = 1.3, widening toward the collar.
  const a = 0.015 + (y - 1.3) * 0.3;
  const notch = Math.min(a - Math.abs(x), y - 1.3, z - 0.04);
  d = smax(d, notch, 0.008);
  d = smax(d, y - 1.48, 0.01);
  d = smax(d, 0.955 - y, 0.01);
  return d;
}
// Shirt: only a chest panel behind the V-collar, so it never shows through gaps in the jacket shell.
function shirtF(x, y, z) {
  let d = torsoF(x, y, z) + 0.004;
  d = smax(d, y - 1.47, 0.01);
  d = smax(d, 1.25 - y, 0.01);
  d = smax(d, Math.abs(x) - (0.02 + (y - 1.25) * 0.35), 0.01);
  return d;
}
function trouserPelvisF(x, y, z) {
  let d = ell(x, y, z, 0, 0.95, 0, 0.134, 0.1, 0.082);
  d = smin(d, ell(x, y, z, 0, 1.05, 0, 0.13, 0.09, 0.08), 0.05);
  d -= 0.006;
  return smax(d, y - 1.0, 0.01);
}
function legF(s) {
  return (x, y, z) => {
    let d = smin(cap(x, y, z, 0.085 * s, 0.95, 0, 0.09 * s, 0.5, 0, 0.074, 0.06), cap(x, y, z, 0.09 * s, 0.5, 0, 0.09 * s, 0.12, -0.012, 0.06, 0.042), 0.03);
    d -= 0.009;
    d += 0.0012 * Math.sin(y * 42 + s) * clamp((0.7 - y) * 3, 0, 1);
    return smax(d, y - 0.93, 0.01);
  };
}
function shoeF(s, sole) {
  return (x, y, z) => {
    let d = smin(ell(x, y, z, 0.09 * s, 0.085, 0.0, 0.042, 0.042, 0.045), cap(x, y, z, 0.09 * s, 0.05, -0.05, 0.09 * s, 0.05, 0.11, 0.038, 0.03), 0.03);
    d -= 0.004;
    if (!sole) return smax(d, 0.024 - y, 0.008);
    return smax(smax(d, y - 0.03, 0.008), -y, 0.008);
  };
}
// Head: cranium, a jaw with squared corners, a chin, low cheeks, a brow ridge, a nose with bridge, tip and wings,
// ears, and eye sockets carved into the front so the eyes sit back in them.
function headF(x, y, z) {
  let d = ell(x, y, z, 0, 1.70, -0.012, 0.08, 0.1, 0.096);
  d = smin(d, ell(x, y, z, 0, 1.64, 0.004, 0.068, 0.068, 0.076), 0.05);
  d = smin(d, ell(x, y, z, 0, 1.612, 0.02, 0.055, 0.04, 0.055), 0.04);
  d = smin(d, ell(x, y, z, 0.05, 1.638, -0.004, 0.02, 0.036, 0.036), 0.03);
  d = smin(d, ell(x, y, z, -0.05, 1.638, -0.004, 0.02, 0.036, 0.036), 0.03);
  d = smin(d, ell(x, y, z, 0, 1.598, 0.07, 0.03, 0.022, 0.024), 0.03);
  d = smin(d, ell(x, y, z, 0.044, 1.668, 0.05, 0.024, 0.018, 0.02), 0.03);
  d = smin(d, ell(x, y, z, -0.044, 1.668, 0.05, 0.024, 0.018, 0.02), 0.03);
  d = smin(d, ell(x, y, z, 0, 1.722, 0.07, 0.05, 0.011, 0.022), 0.02);
  // Nose: bridge from between the brows to the tip, a tip ball and two wings.
  d = smin(d, cap(x, y, z, 0, 1.69, 0.084, 0, 1.63, 0.095, 0.0098, 0.0122), 0.02);
  d = smin(d, sph(x, y, z, 0, 1.62, 0.092, 0.0125), 0.02);
  d = smin(d, ell(x, y, z, 0.016, 1.615, 0.088, 0.0095, 0.0095, 0.0095), 0.015);
  d = smin(d, ell(x, y, z, -0.016, 1.615, 0.088, 0.0095, 0.0095, 0.0095), 0.015);
  // Eye sockets: a soft scoop under the brow so the eyeballs sit back in the skull.
  d = smax(d, -ell(x, y, z, 0.032, 1.70, 0.078, 0.017, 0.013, 0.012), 0.012);
  d = smax(d, -ell(x, y, z, -0.032, 1.70, 0.078, 0.017, 0.013, 0.012), 0.012);
  // Ears.
  d = smin(d, ell(x, y, z, 0.082, 1.68, -0.005, 0.014, 0.03, 0.02), 0.015);
  d = smin(d, ell(x, y, z, -0.082, 1.68, -0.005, 0.014, 0.03, 0.02), 0.015);
  return d;
}
// Lips: an upper lip with a cupid's bow and a fuller lower lip, with corners.
function lipF(x, y, z) {
  let d = ell(x, y, z, 0, 1.607, 0.092, 0.023, 0.0075, 0.011);
  d = smin(d, ell(x, y, z, 0, 1.593, 0.09, 0.02, 0.0085, 0.0115), 0.004);
  d = smax(d, -sph(x, y, z, -0.0065, 1.614, 0.102, 0.0045), 0.002);
  d = smax(d, -sph(x, y, z, 0.0065, 1.614, 0.102, 0.0045), 0.002);
  d = smin(d, sph(x, y, z, -0.024, 1.6, 0.082, 0.0045), 0.004);
  d = smin(d, sph(x, y, z, 0.024, 1.6, 0.082, 0.0045), 0.004);
  return d;
}
// Hairline: the front edge of the hair. It sits a little higher at the centre and drops toward the temples.
function hairlineY(x) {
  return 1.758 - 0.012 * Math.min(1, (x / 0.09) * (x / 0.09));
}
// Scalp: a thin dark layer just under the strand roots, cut at the hairline. It only fills gaps between strands,
// so the silhouette of the hair comes from the strands, not from a smooth shell.
function scalpF(x, y, z) {
  let d = ell(x, y, z, 0, 1.70, -0.012, 0.084, 0.106, 0.1);
  d = smin(d, ell(x, y, z, 0, 1.628, 0.005, 0.072, 0.06, 0.078), 0.04);
  d = smax(d, -ell(x, y, z, 0, 1.66, 0.085, 0.105, 0.17, 0.08), 0.02);
  d = smax(d, 1.62 - y, 0.02);
  d = smax(d, hairlineY(x) - y, 0.01);
  return d;
}
// Strand roots must sit above the hairline on the front, and stay out of the ear zone.
function hairRootOk(p) {
  if (p.z > 0.02 && p.y < hairlineY(p.x) + 0.004) return false;
  if (p.z <= 0.02 && p.y < 1.6) return false;
  if (Math.abs(p.x) > 0.07 && p.y < 1.7) return false;
  if (Math.abs(p.x) > 0.075 && p.y < 1.72 && p.z > -0.03 && p.z < 0.05) return false;
  return true;
}
// Palm, in wrist space. s mirrors the hand. Knuckles sit on the front of the palm.
function palmF(s) {
  return (x, y, z) => {
    let d = ell(x, y, z, 0, -0.05, 0, 0.04, 0.05, 0.017);
    d = smin(d, ell(x, y, z, 0, -0.1, 0.001, 0.043, 0.014, 0.017), 0.02);
    d = smin(d, cap(x, y, z, 0, 0.012, 0, 0, -0.02, 0, 0.026, 0.024), 0.03);
    d = smin(d, cap(x, y, z, 0.03 * s, -0.03, 0.008, 0.05 * s, -0.09, 0.02, 0.018, 0.014), 0.02);
    for (const fx of [0.03, 0.01, -0.011, -0.03]) d = smin(d, sph(x, y, z, fx * s, -0.1, 0.0, 0.0105), 0.008);
    return d;
  };
}

// ---------- joints and poses ----------
// Leg lengths: hip to knee, knee to ankle. The ankle joint sits about 0.12 above the floor when the leg is straight.
const L_THIGH = 0.45;
const L_SHIN = 0.38;
const POSE_NAMES = ['relaxed', 'pockets', 'walk'];
const SIDES = [1, -1];

// Two-bone solve in the sagittal plane (y down, z forward). dy and dz are the ankle position relative to the hip.
// Returns pitch angles for the thigh, the shin (relative to the thigh) and the foot (relative to the shin, so the sole stays flat).
// Forward is +z, so a positive knee angle bends the knee backwards.
function legSolve(dy, dz) {
  const D = clamp(Math.hypot(dy, dz), 0.05, L_THIGH + L_SHIN - 0.0005);
  const ang = Math.atan2(dz, -dy);
  const B = Math.acos(clamp((L_THIGH * L_THIGH + D * D - L_SHIN * L_SHIN) / (2 * L_THIGH * D), -1, 1));
  const Bs = Math.acos(clamp((L_SHIN * L_SHIN + D * D - L_THIGH * L_THIGH) / (2 * L_SHIN * D), -1, 1));
  const thT = ang + B;
  const thS = ang - Bs;
  return { thigh: -thT, shin: thT - thS, foot: thS };
}

// The three poses. Each returns: pelvis tilt (hip height and sway), pelvis bob, chest lean and twist, head turn and tilt,
// ankle targets for the left and right legs (root space: x = side * 0.09, height above the floor, forward z),
// and per-side arm joints (shoulder forward/back, shoulder out/in as a magnitude that is mirrored by side, elbow, wrist).
function poseAt(name, t) {
  if (name === 'walk') {
    const p = (t * TAU) / 1.1;
    const legs = SIDES.map((s) => {
      const ph = p + (s > 0 ? 0 : Math.PI);
      return { target: [0.09 * s, 0.12 + 0.05 * Math.max(0, Math.cos(ph)), 0.15 * Math.sin(ph)], toe: -0.22 * Math.max(0, Math.cos(ph)) };
    });
    const arms = SIDES.map((s) => {
      const ph = p + (s > 0 ? 0 : Math.PI);
      return { sx: 0.3 * Math.sin(ph), sz: 0.07, el: -0.34 - 0.08 * Math.sin(ph), wr: -0.12 };
    });
    return { tilt: 0.03 * Math.sin(p), bob: -0.03 + 0.004 - 0.008 * Math.abs(Math.cos(p)), chestX: 0.04, chestZ: -0.02 - 0.6 * 0.03 * Math.sin(p), twist: 0.05 * Math.sin(p), headYaw: 0.12, headZ: 0.012, legs, arms };
  }
  if (name === 'pockets') {
    return {
      tilt: 0.02, bob: -0.03, chestX: 0.03, chestZ: 0.0, twist: 0.0, headYaw: -0.06, headZ: 0,
      legs: [{ target: [0.09, 0.12, 0.0], toe: 0 }, { target: [-0.09, 0.12, 0.0], toe: 0 }],
      arms: [{ sx: 0.2, sz: -0.1, el: -1.0, wr: 0.35 }, { sx: 0.2, sz: -0.1, el: -1.0, wr: 0.35 }],
    };
  }
  // relaxed: weight on the left leg (side +1), the free leg bent with the foot a little forward.
  return {
    tilt: 0.035, bob: -0.03, chestX: 0.015, chestZ: -0.02, twist: 0.03, headYaw: 0.1, headZ: 0.02,
    legs: [{ target: [0.09, 0.12, 0.0], toe: 0 }, { target: [-0.09, 0.15, 0.05], toe: -0.05 }],
    arms: [{ sx: -0.03, sz: 0.07, el: -0.2, wr: -0.12 }, { sx: -0.05, sz: 0.09, el: -0.28, wr: -0.1 }],
  };
}

// Skin tint at vertex level (a light-through-skin effect, not a map): redder ears, nose tip and cheeks, darker under the eyes.
function skinTint(x, y, z) {
  let r = 1;
  let g = 1;
  let b = 1;
  const blob = (cx, cy, cz, rad, k) => {
    const d = Math.hypot(x - cx, y - cy, z - cz) / rad;
    return d < 1 ? k * (1 - d * d) : 0;
  };
  for (const s of [1, -1]) {
    const e = blob(0.082 * s, 1.68, -0.005, 0.03, 1);
    r += 0.09 * e; g -= 0.05 * e; b -= 0.06 * e;
    const c = blob(0.05 * s, 1.645, 0.06, 0.05, 1);
    r += 0.04 * c; g -= 0.025 * c; b -= 0.025 * c;
    const u = blob(0.032 * s, 1.672, 0.08, 0.02, 1);
    r -= 0.05 * u; g -= 0.05 * u; b -= 0.03 * u;
  }
  const n = blob(0, 1.62, 0.095, 0.03, 1);
  r += 0.08 * n; g -= 0.045 * n; b -= 0.05 * n;
  // Forehead shadow: the hair and brow cast a soft darkening just under the hairline.
  const fs = blob(0, 1.755, 0.06, 0.06, 1) + 0.5 * blob(0.05, 1.752, 0.06, 0.04, 1) + 0.5 * blob(-0.05, 1.752, 0.06, 0.04, 1);
  r -= 0.07 * fs; g -= 0.07 * fs; b -= 0.06 * fs;
  return [clamp(r, 0, 2), clamp(g, 0, 2), clamp(b, 0, 2)];
}

function leftLegShape(s) {
  return (x, y, z) => {
    let d = cap(x, y, z, 0.085 * s, 0.95, 0, 0.09 * s, 0.5, 0, 0.074, 0.06);
    d = smin(d, ell(x, y, z, 0.092 * s, 0.7, -0.005, 0.07, 0.12, 0.072), 0.05);
    d -= 0.009;
    return smax(d, y - 0.93, 0.01);
  };
}
function shinShape(s) {
  return (x, y, z) => {
    let d = cap(x, y, z, 0.09 * s, 0.5, 0, 0.09 * s, 0.12, 0, 0.06, 0.042);
    d = smin(d, ell(x, y, z, 0.09 * s, 0.33, -0.024, 0.05, 0.11, 0.046), 0.04);
    return d - 0.008;
  };
}

export function build(THREE, params = {}) {
  const P = { ...meta.params, ...params };
  const phone = P.mode === 'phone' || (typeof globalThis.matchMedia === 'function' && globalThis.matchMedia('(max-width: 700px), (pointer: coarse)').matches);
  const rand = rng(P.seed);
  const st = phone ? 1.6 : 1.06;
  let current = POSE_NAMES.includes(P.pose) ? P.pose : 'relaxed';

  const grp = new THREE.Group();
  grp.name = meta.id;
  grp.userData.label = phone
    ? 'Mode: phone (lighter). Coarser shapes, 128 px skin maps and 50 hair strands.'
    : 'Mode: hero (desktop). Finer shapes, 512 px skin maps and 140 hair strands.';

  const S = phone ? 128 : 512;
  const skin = skinTextures(THREE, S, P.seed + 3, P.skin);
  // mSkin: plain skin for capsules and spheres. mSkinTint: the same maps with a vertex tint, for the surface-net meshes.
  const mSkin = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, map: skin.alb, normalMap: skin.nrm, normalScale: new THREE.Vector2(0.4, 0.4),
    roughness: 1, roughnessMap: skin.rough, aoMap: skin.ao, aoMapIntensity: 0.5,
    sheen: 0.22, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffd7bf'), specularIntensity: 0.42,
  });
  mSkin.name = 'skin';
  const mSkinTint = mSkin.clone();
  mSkinTint.vertexColors = true;
  mSkinTint.name = 'skin';
  const mSclera = new THREE.MeshPhysicalMaterial({ color: '#ece6dc', roughness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.12 });
  mSclera.name = 'sclera';
  const mIris = new THREE.MeshPhysicalMaterial({ map: irisCanvas(THREE, P.eyes, phone ? 128 : 256), roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 });
  mIris.name = 'iris';
  const mCornea = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.03, transparent: true, opacity: 0.16, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.02 });
  mCornea.name = 'cornea';
  const weave = weaveNormal(THREE, phone ? 64 : 128, 24);
  const mJacket = new THREE.MeshStandardMaterial({ color: P.jacket, roughness: 0.9, normalMap: weave, normalScale: new THREE.Vector2(0.2, 0.2), bumpMap: weaveBump(THREE, phone ? 64 : 128, 24), bumpScale: 0.3 });
  mJacket.name = 'jacket';
  const mShirt = new THREE.MeshStandardMaterial({ color: P.shirt, roughness: 0.78 });
  mShirt.name = 'shirt';
  const mTrousers = new THREE.MeshStandardMaterial({ color: P.trousers, roughness: 0.76 });
  mTrousers.name = 'trousers';
  const mShoe = new THREE.MeshStandardMaterial({ color: P.shoes, roughness: 0.4 });
  mShoe.name = 'leather';
  const mSole = new THREE.MeshStandardMaterial({ color: '#2d2a27', roughness: 0.8 });
  mSole.name = 'sole';
  const mHair = new THREE.MeshStandardMaterial({ color: P.hair, roughness: 0.62 });
  mHair.name = 'hair';
  const mStrand = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.6, side: THREE.DoubleSide });
  mStrand.name = 'hair strands';
  const mLip = new THREE.MeshPhysicalMaterial({ color: '#a8685c', roughness: 0.38, clearcoat: 0.3 });
  mLip.name = 'lips';
  const mDark = new THREE.MeshStandardMaterial({ color: '#2a1c16', roughness: 0.5 });
  mDark.name = 'lash and crease';
  const mLash = new THREE.MeshStandardMaterial({ color: '#15110f', roughness: 0.6 });
  const cLash = new THREE.Color('#15110f');
  mLash.name = 'lash';
  const mTrim = new THREE.MeshStandardMaterial({ color: '#d9d4cb', roughness: 0.5 });
  mTrim.name = 'shirt cuff';
  const mZip = new THREE.MeshStandardMaterial({ color: '#1d1f22', roughness: 0.35, metalness: 0.4 });
  mZip.name = 'zip';
  const mBelt = new THREE.MeshStandardMaterial({ color: '#2a1c12', roughness: 0.5 });
  mBelt.name = 'belt';
  const mNail = new THREE.MeshPhysicalMaterial({ color: '#e7b9a4', roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  mNail.name = 'nail';

  const meshes = [];
  // A group keeps its rest origin O (root space). The geometry of a part is built around its group's origin.
  const group = (parent, O) => {
    const g = new THREE.Group();
    g.userData.O = O;
    if (parent) {
      g.position.set(O[0] - parent.userData.O[0], O[1] - parent.userData.O[1], O[2] - parent.userData.O[2]);
      parent.add(g);
    } else {
      grp.add(g);
    }
    return g;
  };
  const partRoot = (G, F, box, step, mat) => {
    const geo = surfaceGeometry(THREE, F, box, step, G.userData.O, mat === mSkinTint ? skinTint : null);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    G.add(m);
    meshes.push(m);
    return m;
  };
  const tube = (pts, r, seg, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), seg, r, 6, closed);
  // Local shapes: F is written around the group origin, the box is in local offsets.
  const partLocal = (G, F, box, step, mat) => {
    const O = G.userData.O;
    return partRoot(G, (x, y, z) => F(x - O[0], y - O[1], z - O[2]), box, step, mat);
  };

  // ----- Pelvis: the root of the body. Trousers at the hips, the belt, and the two legs (hip, knee, ankle joints).
  const root = group(null, [0, 0, 0]);
  const pelvis = group(root, [0, 0.95, 0]);
  partRoot(pelvis, trouserPelvisF, [-0.2, -0.12, -0.14, 0.2, 0.2, 0.14], 0.009 * st, mTrousers);
  {
    const yb = 0.94;
    const [brx, brz, bzc] = loftAt(yb);
    const bp = [];
    for (let i = 0; i < 56; i++) {
      const a = (TAU * i) / 56;
      bp.push(new THREE.Vector3((brx + 0.02) * Math.cos(a), yb - 0.95, bzc + (brz + 0.02) * Math.sin(a)));
    }
    pelvis.add(new THREE.Mesh(tube(bp, 0.009, 80, true), mBelt));
  }
  const hipG = {};
  const kneeG = {};
  const ankleG = {};
  for (const s of SIDES) {
    hipG[s] = group(pelvis, [0.09 * s, 0.95, 0]);
    partRoot(hipG[s], leftLegShape(s), [(s > 0 ? 0.0 : -0.2) - 0.09 * s, -0.5, -0.09, (s > 0 ? 0.2 : 0.0) - 0.09 * s, 0.1, 0.09], 0.009 * st, mTrousers);
    kneeG[s] = group(hipG[s], [0.09 * s, 0.5, 0]);
    partRoot(kneeG[s], shinShape(s), [(s > 0 ? 0.0 : -0.2) - 0.09 * s, -0.46, -0.1, (s > 0 ? 0.2 : 0.0) - 0.09 * s, 0.02, 0.1], 0.009 * st, mTrousers);
    ankleG[s] = group(kneeG[s], [0.09 * s, 0.12, 0]);
    partRoot(ankleG[s], shoeF(s, false), [-0.09, -0.12, -0.1, 0.09, 0.08, 0.15], 0.0045 * st, mShoe);
    partRoot(ankleG[s], shoeF(s, true), [-0.09, -0.12, -0.1, 0.09, -0.07, 0.15], 0.0045 * st, mSole);
    for (let k = 0; k < 3; k++) {
      const z = 0.0 + k * 0.03;
      const yTop = 0.1 - 0.06 * clamp((z + 0.05) / 0.16, 0, 1);
      const lace = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0026, 6, 14, Math.PI), mTrim);
      lace.position.set(s * 0.09 - 0.09 * s, yTop - 0.12, z - 0.012);
      lace.rotation.set(0, 0, 0);
      ankleG[s].add(lace);
    }
  }

  // ----- Chest: lean, twist and breathing pivot at the waist (same origin as the pelvis). Carries shirt, jacket, neck, shoulders.
  const chest = group(pelvis, [0, 0.95, 0]);
  partRoot(chest, shirtF, [-0.25, -0.14, -0.2, 0.25, 0.6, 0.2], 0.0105 * st, mShirt);
  partRoot(chest, jacketF, [-0.25, -0.14, -0.2, 0.25, 0.6, 0.2], 0.0095 * st, mJacket);
  partRoot(chest, neckF, [-0.07, 0.45, -0.08, 0.07, 0.7, 0.08], 0.0065 * st, mSkinTint);
  const zipPts = [];
  for (let i = 0; i <= 12; i++) {
    const y = 0.98 + (1.3 - 0.98) * (i / 12);
    const [, , zc] = loftAt(y);
    const rz = loftAt(y)[1];
    zipPts.push(new THREE.Vector3(0, y - 0.95, zc + rz + 0.0215));
  }
  chest.add(new THREE.Mesh(tube(zipPts, 0.0017, 24), mZip));

  // Shoulders and arms: shoulder -> elbow -> wrist -> hand. The sleeve is the arm.
  const arms = [];
  const HAND = 1.28;
  for (const s of SIDES) {
    const sh = group(chest, [0.19 * s, 1.43, 0]);
    partLocal(sh, (x, y, z) => cap(x, y, z, 0, 0, 0, 0.012 * s, -0.3, 0, 0.054, 0.042), [-0.09, -0.36, -0.09, 0.09, 0.09, 0.09], 0.0075 * st, mJacket);
    const el = group(sh, [0.19 * s + 0.012 * s, 1.13, 0]);
    partLocal(el, (x, y, z) => cap(x, y, z, 0, 0, 0, 0.01 * s, -0.26, 0.004, 0.042, 0.032), [-0.09, -0.3, -0.09, 0.09, 0.05, 0.09], 0.0075 * st, mJacket);
    const wr = group(el, [0.212 * s, 0.86, 0.004]);
    const hand = new THREE.Group();
    hand.userData.O = wr.userData.O;
    hand.scale.setScalar(HAND);
    wr.add(hand);
    partLocal(hand, palmF(s), [-0.07, -0.13, -0.05, 0.07, 0.03, 0.05], 0.0024 * st, mSkinTint);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.0035, 6, 20), mTrim);
    cuff.position.set(0, -0.005, 0);
    cuff.rotation.x = Math.PI / 2;
    wr.add(cuff);
    // Fingers: four fingers of three joints, a rounded knuckle at each joint and a nail on the top of the last joint.
    const fx = [0.03, 0.01, -0.011, -0.03];
    const seg = [[0.04, 0.026, 0.02], [0.046, 0.03, 0.022], [0.044, 0.028, 0.02], [0.034, 0.022, 0.018]];
    const rad = [0.0088, 0.0077, 0.0067];
    fx.forEach((x, f) => {
      let cur = new THREE.Group();
      cur.position.set(x * s, -0.1, 0);
      cur.rotation.x = -0.12 - 0.02 * f;
      hand.add(cur);
      for (let k = 0; k < 3; k++) {
        const L = seg[f][k];
        const m = new THREE.Mesh(new THREE.CapsuleGeometry(rad[k], Math.max(0.001, L - 2 * rad[k]), 4, 10), mSkin);
        m.position.set(0, -L / 2, 0);
        m.castShadow = true;
        cur.add(m);
        if (k < 2) {
          const kn = new THREE.Mesh(new THREE.SphereGeometry(rad[k] * 0.98, 10, 8), mSkin);
          kn.position.set(0, -L, 0);
          cur.add(kn);
        }
        if (k === 2) {
          const nail = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mNail);
          nail.scale.set(rad[k] * 0.78, L * 0.42, 0.0016);
          nail.position.set(0, -L * 0.68, rad[k] * 0.78);
          cur.add(nail);
        }
        const nxt = new THREE.Group();
        nxt.position.set(0, -L, 0);
        nxt.rotation.x = -0.22;
        cur.add(nxt);
        cur = nxt;
      }
    });
    let th = new THREE.Group();
    th.position.set(0.05 * s, -0.09, 0.02);
    th.rotation.set(-0.25, 0, -0.55 * s);
    hand.add(th);
    for (let k = 0; k < 2; k++) {
      const L = k === 0 ? 0.04 : 0.032;
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.0125 - 0.001 * k, Math.max(0.001, L - 0.024), 4, 10), mSkin);
      m.position.set(0, -L / 2, 0);
      m.castShadow = true;
      th.add(m);
      const nxt = new THREE.Group();
      nxt.position.set(0, -L, 0);
      nxt.rotation.x = -0.3;
      th.add(nxt);
      th = nxt;
    }
    arms.push({ sh, el, wr, s });
  }

  // ----- Head: pivot at the neck top. Skin head, hair shell, strands, eyes with lids, brows, nose, lips and nostrils.
  const headG = group(chest, [0, 1.5, 0]);
  const headBox = [-0.11, 0.04, -0.12, 0.11, 0.36, 0.13];
  partRoot(headG, headF, headBox, 0.0024 * st, mSkinTint);
  partRoot(headG, scalpF, headBox, 0.0042 * st, mHair);
  partRoot(headG, lipF, [-0.03, 0.08, 0.07, 0.03, 0.12, 0.11], 0.0011 * st, mLip).castShadow = false;

  // Hair: strands grow in clumps from the scalp. Each clump shares a root and a lean, so the mass has
  // natural parting, flow and volume. Roots sit just outside the scalp, so the outline comes from the strands.
  const hairCount = phone ? P.phoneHair : P.heroHair;
  const perClump = phone ? 4 : 6;
  const HC = [0, 1.70, -0.012];
  const HR = [0.092, 0.114, 0.108];
  const cA = new THREE.Color(P.hair);
  const cB = new THREE.Color(P.hair).lerp(new THREE.Color('#000000'), 0.25);
  const cHi = new THREE.Color(P.hair).lerp(new THREE.Color('#ffffff'), 0.1);
  const PART_X = -0.035;
  const strands = [];
  const clumps = Math.round(hairCount / perClump);
  let tries = 0;
  let clumpN = 0;
  while (clumpN < clumps && tries < clumps * 12) {
    tries++;
    const th = 0.2 + Math.pow(rand(), 0.85) * 1.6;
    const ph = rand() * TAU;
    const u = new THREE.Vector3(Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph));
    const centre = new THREE.Vector3(HC[0] + u.x * HR[0], HC[1] + u.y * HR[1], HC[2] + u.z * HR[2]);
    if (!hairRootOk(centre)) continue;
    clumpN++;
    const nrm = new THREE.Vector3(u.x / HR[0], u.y / HR[1], u.z / HR[2]).normalize();
    // Side part: hair on each side of the parting leans away from it, strongest on the crown.
    const lean = Math.max(0, Math.min(1, u.y)) * 0.42 * Math.sign(centre.x - PART_X || 1);
    const clumpLen = 0.024 + rand() * 0.02;
    const clumpCol = u.y > 0.62 ? cHi : cA;
    for (let k = 0; k < perClump; k++) {
      const root = centre.clone().add(new THREE.Vector3((rand() - 0.5) * 0.008, (rand() - 0.5) * 0.008, (rand() - 0.5) * 0.008));
      if (!hairRootOk(root)) continue;
      const outward = nrm.clone().multiplyScalar(0.5).add(new THREE.Vector3(lean + (rand() - 0.5) * 0.12, -0.75 - rand() * 0.2, (rand() - 0.5) * 0.12)).normalize();
      const len = clumpLen * (0.8 + 0.4 * rand());
      const wave = (rand() - 0.5) * 0.004;
      const pts = [];
      for (let j = 0; j <= 6; j++) {
        const t = j / 6;
        const p = root.clone().addScaledVector(outward, len * t);
        p.y -= 0.006 * t * t;
        p.addScaledVector(new THREE.Vector3(-outward.z, 0, outward.x), wave * Math.sin(t * 3 + k) * t);
        pts.push(p);
      }
      if (pts.some((p) => p.z > 0.045 && p.y < hairlineY(p.x) - 0.004)) continue;
      if (pts.some((p) => p.y < 1.58)) continue;
      strands.push({ pts, w0: 0.0044 + rand() * 0.002, c0: clumpCol, c1: cB });
    }
  }
  // Flyaways: a few fine loose strands at the temples and crown that leave the mass.
  const flyCount = phone ? 4 : 12;
  for (let i = 0; i < flyCount; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const r0 = new THREE.Vector3(side * (0.078 + rand() * 0.006), 1.71 + rand() * 0.05, -0.02 + rand() * 0.05);
    // Flyaways lie down along the side of the head (mostly downward, a little outward), so none float in the air.
    const dir = new THREE.Vector3(side * (0.18 + rand() * 0.14), -0.4 - rand() * 0.2, -0.1 + rand() * 0.1).normalize();
    const pts = [];
    for (let j = 0; j <= 5; j++) {
      const t = j / 5;
      pts.push(r0.clone().addScaledVector(dir, 0.012 + 0.022 * rand() * t).add(new THREE.Vector3(0, -0.02 * t * t, 0)));
    }
    strands.push({ pts, w0: 0.0018, c0: cA, c1: cA });
  }
  // Eyebrows: fine strands that lie along each brow and point the way brow hair grows. The group rises when surprised.
  const browG = group(headG, [0, 1.5 + (P.expression === 'surprised' ? 0.0045 : 0), 0]);
  const browStrands = [];
  for (const s of SIDES) {
    const path = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      path.push(new THREE.Vector3(s * (0.014 + 0.05 * t), 1.742 + 0.01 * Math.sin(Math.PI * t * 0.9) - 0.004 * t, 0.084 + 0.004 * t));
    }
    for (let i = 0; i < (phone ? 22 : 64); i++) {
      const t0 = rand() * 0.98;
      const k0 = Math.min(9, Math.floor(t0 * 10));
      const f = t0 * 10 - k0;
      const base = path[k0].clone().lerp(path[k0 + 1], f);
      const tan = path[k0 + 1].clone().sub(path[k0]).normalize();
      const dir = tan.multiplyScalar(0.8).add(new THREE.Vector3(0, 0.3 + rand() * 0.25, 0.1)).normalize();
      const L = 0.006 + rand() * 0.005;
      const pts = [];
      for (let j = 0; j <= 3; j++) {
        const t = j / 3;
        pts.push(base.clone().addScaledVector(dir, L * t).add(new THREE.Vector3(0, 0.0012 * rand(), 0.0005 * t)).sub(new THREE.Vector3(0, 1.5, 0)));
      }
      browStrands.push({ pts, w0: 0.0021, c0: cB, c1: cB });
    }
  }
  const browMesh = new THREE.Mesh(strandGeometry(THREE, browStrands), mStrand);
  browG.add(browMesh);
  const strandMesh = new THREE.Mesh(strandGeometry(THREE, strands.map((s) => ({ ...s, pts: s.pts.map((p) => p.clone().sub(new THREE.Vector3(0, 1.5, 0))) }))), mStrand);
  headG.add(strandMesh);
  meshes.push(strandMesh);

  // Mouth crease (neutral) and a smile line (smile). The lips themselves are a shape in the head.
  const mouthNeutral = new THREE.Mesh(tube([new THREE.Vector3(-0.026, 1.6, 0.09), new THREE.Vector3(0, 1.598, 0.096), new THREE.Vector3(0.026, 1.6, 0.09)], 0.0028, 10), mDark);
  const mouthSmile = new THREE.Mesh(
    tube([new THREE.Vector3(-0.032, 1.607, 0.086), new THREE.Vector3(-0.013, 1.598, 0.094), new THREE.Vector3(0.013, 1.598, 0.094), new THREE.Vector3(0.032, 1.607, 0.086)], 0.0028, 12),
    mDark,
  );
  for (const m of [mouthNeutral, mouthSmile]) { m.position.set(0, -1.5, 0); headG.add(m); }
  mouthSmile.visible = P.expression === 'smile';
  mouthNeutral.visible = P.expression === 'neutral' || !P.expression;
  // Surprised: an open mouth, a dark oval with a lower lip line.
  const mouthOpen = new THREE.Mesh(new THREE.SphereGeometry(0.0105, 16, 12), mDark);
  mouthOpen.scale.set(1.5, 1.0, 0.45);
  mouthOpen.position.set(0, 1.589 - 1.5, 0.094);
  mouthOpen.visible = P.expression === 'surprised';
  headG.add(mouthOpen);
  for (const s of SIDES) {
    const nos = new THREE.Mesh(new THREE.SphereGeometry(0.0032, 8, 6), mDark);
    nos.scale.set(1.2, 0.7, 1);
    nos.position.set(0.0075 * s, 1.6 - 1.5, 0.104);
    headG.add(nos);
  }

  // Eyes: sclera, iris disc with the canvas map, a glossy cornea, and two lids that close over the iris.
  const eyes = [];
  const lids = [];
  for (const s of SIDES) {
    const eyeG = group(headG, [0.032 * s, 1.70, 0.078]);
    eyeG.add(new THREE.Mesh(new THREE.SphereGeometry(0.0148, 28, 18), mSclera));
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.0082, 32), mIris);
    iris.position.z = 0.0152;
    iris.material.polygonOffset = true;
    iris.material.polygonOffsetFactor = -2;
    eyeG.add(iris);
    eyeG.add(new THREE.Mesh(new THREE.SphereGeometry(0.0158, 24, 16), mCornea));
    // Catchlight: a small white glint on the cornea, upper outer side.
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0021, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
    glint.position.set(-0.0058 * s, 0.0058, 0.0148);
    eyeG.add(glint);
    const upper = new THREE.Group();
    eyeG.add(upper);
    upper.add(new THREE.Mesh(new THREE.SphereGeometry(0.0166, 24, 14, Math.PI / 2 - 0.95, 1.9, 0, 1.32), mSkin));
    // Lashes: fine strands that grow from the upper lid line, sweeping up and out, and move with the lid.
    const lashes = [];
    for (let i = 0; i < 12; i++) {
      const ph = Math.PI / 2 - 0.9 + (1.8 * (i + 0.5 * rand())) / 12;
      const th = 1.3 + 0.04 * (rand() - 0.5);
      const root = new THREE.Vector3(-0.0168 * Math.cos(ph) * Math.sin(th), 0.0168 * Math.cos(th), 0.0168 * Math.sin(ph) * Math.sin(th));
      const dir = root.clone().normalize().multiplyScalar(0.55).add(new THREE.Vector3(-0.35 * s, 0.75, 0)).normalize();
      const L = 0.0048 + 0.0028 * rand() * (1 - Math.abs(i - 6) / 12);
      const pts = [];
      for (let j = 0; j <= 3; j++) {
        const t = j / 3;
        pts.push(root.clone().addScaledVector(dir, L * t).add(new THREE.Vector3(0, -0.0009 * t * t, 0)));
      }
      lashes.push({ pts, w0: 0.0016, c0: cLash, c1: cLash });
    }
    upper.add(new THREE.Mesh(strandGeometry(THREE, lashes), mStrand));
    eyeG.add(new THREE.Mesh(new THREE.SphereGeometry(0.0166, 24, 10, Math.PI / 2 - 0.95, 1.9, 1.84, 1.3), mSkin));
    eyes.push(eyeG);
    lids.push(upper);
  }

  // Look-at and idle motion. The pose is set by name; the body joints follow it every frame.
  const look = P.lookAt || meta.params.lookAt;
  const legTargetLocal = (target, tilt, pelvisY) => {
    const c = Math.cos(tilt);
    const s = Math.sin(tilt);
    return [-s * target[0] + c * (target[1] - pelvisY), target[2]];
  };
  grp.userData.setPose = (name) => { if (POSE_NAMES.includes(name)) current = name; };
  grp.userData.poses = POSE_NAMES.slice();
  grp.userData.pose = () => current;
  grp.userData.update = (t) => {
    const ps = poseAt(current, t);
    const breath = Math.sin(t * 1.9);
    const shift = 0.004 * Math.sin(t * 0.5);
    const tilt = ps.tilt + shift;
    const pelvisY = 0.95 + ps.bob;
    pelvis.position.y = pelvisY;
    pelvis.rotation.z = tilt;
    chest.rotation.set(ps.chestX + 0.004 * breath * 0, ps.twist, ps.chestZ);
    chest.scale.set(1 + 0.003 * breath, 1 + 0.008 * breath, 1 + 0.005 * breath);
    // Legs: two-bone solve from hip to ankle target, so the feet stay put while the pelvis moves.
    SIDES.forEach((s, i) => {
      const [dy, dz] = legTargetLocal(ps.legs[i].target, tilt, pelvisY);
      const sol = legSolve(dy, dz);
      hipG[s].rotation.x = sol.thigh;
      kneeG[s].rotation.x = sol.shin;
      ankleG[s].rotation.x = sol.foot + ps.legs[i].toe;
    });
    // Arms: shoulder, elbow, wrist. Shoulders breathe with the chest and sway a little.
    arms.forEach((a, i) => {
      const q = ps.arms[i];
      const sway = 0.012 * Math.sin(t * 1.1 + a.s);
      a.sh.rotation.set(q.sx + sway * 0.5, 0, a.s * q.sz + sway);
      a.el.rotation.set(q.el, 0, 0);
      a.wr.rotation.set(q.wr, 0, 0);
    });
    // Head: turned a little, chin level, with a slow look-at drift.
    const tx = look[0] + 0.35 * Math.sin(t * 0.31);
    const ty = look[1] + 0.03 * Math.sin(t * 0.23);
    const tz = look[2];
    const yawLook = clamp(Math.atan2(tx, tz), -0.6, 0.6) * 0.5;
    const pitch = clamp(Math.atan2(ty - HEAD_Y, Math.hypot(tx, tz)), -0.2, 0.2) * 0.3;
    headG.rotation.set(-pitch, ps.headYaw + yawLook, ps.headZ);
    const bp = t % 4.3;
    const blink = bp < 0.16 ? Math.sin((Math.PI * bp) / 0.16) : 0;
    const wide = P.expression === 'surprised' ? -0.14 : 0;
    for (const l of lids) l.rotation.x = 0.5 * blink + wide * (1 - blink);
  };
  grp.userData.eyes = eyes;
  grp.userData.meshes = meshes;
  return grp;
}
