// Tomas Hale: realistic full-body character, batch 5 (a revision of batch 4). Original code, MIT.
// Imports nothing: THREE is passed in.
// Body, head, palms and clothes are signed-distance shapes turned into smooth meshes by a surface-nets pass
// (no lookup tables). The jacket, shirt and trousers are offsets of the same shapes; the jacket is open at the
// front so the shirt shows. Shoes have soles and laces. Fingers are five jointed chains per hand.
// Head: cranium, jaw, chin, cheekbones, brow ridge, nose with wings, lips, ears, eye sockets. Eyes have a
// sclera, a canvas iris with pupil and fibres, and upper and lower lids that close over the iris.
// Hair: a hair shell with a hairline and ridged clumps (it casts a shadow on the forehead), plus flyaway strands.
// Rig: root -> chest (breathing) -> head (look-at target), shoulders -> elbows -> wrists -> finger joints.
// Poses: relaxed and wave. Expressions: neutral and smile. Idle: breathing, blinking, head look-at, slight
// weight shift, arm sway.
// Maps really built: skin albedo and pore normal (normal strength 0.8), iris albedo, jacket weave normal.
// Hero mode (desktop): finer grids and 160 strands. Phone mode: coarser grids and 60 strands.

export const meta = {
  id: 'tomas-human-fullbody-05',
  name: 'Tomas Hale, realistic full-body character (revision 5)',
  role: 'Characters',
  agent: 'Mei',
  batch: 5,
  view: '3d',
  tags: ['character', 'realistic', 'human', 'full body', 'rig', 'skin', 'cloth', 'hair', 'eyes', 'hands', 'poses'],
  original: true,
  license: 'MIT',
  description: 'Tomas Hale is an original realistic adult figure, about 1.82 units tall (about 7.5 heads), standing in a relaxed pose or a wave pose. He has a shaped head with a jaw, chin, cheekbones, brow ridge, nose with nostrils, lips and ears. His eyes have a sclera, an iris with fibres and a pupil, and upper and lower lids that close. His hair is a shell of clumps with a hairline, shadow on the forehead and flyaway strands. He wears an open-front jacket over a shirt, trousers, and leather shoes with soles and laces. Each hand has five jointed fingers and a thumb. The body breathes, blinks, shifts weight slightly and turns its head to a look-at target. Two poses and two expressions can be switched in the settings. Hero mode on desktop, lighter mode on phones.',
  materials: [
    'MeshPhysicalMaterial (skin: canvas albedo and pore normal map at normal strength 0.8, sheen, specular)',
    'MeshPhysicalMaterial (sclera, clear coat; iris: canvas albedo map, clear coat)',
    'MeshStandardMaterial (jacket: woven normal map; shirt, trousers, shoe leather, sole, hair, lips)',
  ],
  sources: [],
  fonts: [],
  pbr: {
    normalStrength: 0.8,
    maps: {
      skin: ['albedo', 'normal'],
      iris: ['albedo'],
      jacket: ['normal'],
    },
  },
  presets: ['golden-hour', 'neon-night', 'overcast'],
  params: {
    mode: 'hero', skin: '#c99a7a', hair: '#3b2a20', jacket: '#4e5d4a', shirt: '#e8e4da', trousers: '#2f3a4d',
    shoes: '#4a2e1d', eyes: '#5b4a2e', seed: 7, pose: 'relaxed', expression: 'neutral',
    heroHair: 160, phoneHair: 60, lookAt: [0.5, 1.66, 2.6],
  },
  camera: { pos: [1.9, 1.25, 3.0], target: [0, 0.95, 0] },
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

// Value noise helper for cloth and hair clumps.
const NOISE = makeNoise(21, 24);

// Surface nets: sample a field on a grid, put one vertex in each cell that the surface crosses, join them
// into quads, project each vertex onto the surface, take normals from the field gradient.
// F takes root coordinates; the box and the output are in local coordinates (origin O in root space).
function surfaceGeometry(THREE, F, box, step, O) {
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
  g.setIndex(I.length > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : I);
  return g;
}

// Skin: albedo with blotches and redness, and a pore normal map from a height field.
function skinTextures(THREE, S, seed, base) {
  const n = makeNoise(seed, 16);
  const n2 = makeNoise(seed + 5, 64);
  const H = new Float32Array(S * S);
  const A = new Uint8ClampedArray(S * S * 4);
  const c3 = [1, 3, 5].map((o) => parseInt(base.slice(o, o + 2), 16) / 255);
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const u = i / S;
      const v = j / S;
      const blotch = n(u * 2, v * 2) * 0.6 + n(u * 5, v * 5) * 0.3 + n2(u * 9, v * 9) * 0.1;
      const pore = n2(u * 128, v * 128) * 0.5 + n2(u * 64, v * 64) * 0.3 + n(u * 24, v * 24) * 0.2;
      H[j * S + i] = pore * 0.6 + blotch * 0.4;
      const k = (j * S + i) * 4;
      const tint = (blotch - 0.5) * 0.1;
      A[k] = Math.min(255, (c3[0] + tint + 0.02 * (n2(u * 40, v * 40) - 0.5)) * 255);
      A[k + 1] = Math.min(255, (c3[1] + tint * 0.6) * 255);
      A[k + 2] = Math.min(255, (c3[2] + tint * 0.4) * 255);
      A[k + 3] = 255;
    }
  }
  const alb = new THREE.DataTexture(A, S, S);
  alb.colorSpace = THREE.SRGBColorSpace;
  alb.wrapS = alb.wrapT = THREE.RepeatWrapping;
  alb.repeat.set(3, 3);
  alb.needsUpdate = true;
  const N = new Uint8ClampedArray(S * S * 4);
  const hAt = (i, j) => H[((j + S) % S) * S + ((i + S) % S)];
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const dx = (hAt(i - 1, j) - hAt(i + 1, j)) * 2.4;
      const dy = (hAt(i, j - 1) - hAt(i, j + 1)) * 2.4;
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
  return { alb, nrm };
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
      const w = s.w0 * (1 - 0.85 * t);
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

function torsoF(x, y, z) {
  let d = ell(x, y, z, 0, 1.36, -0.005, 0.152, 0.17, 0.11);
  d = smin(d, ell(x, y, z, 0, 1.16, 0, 0.134, 0.12, 0.094), 0.05);
  d = smin(d, ell(x, y, z, 0, 0.99, 0, 0.152, 0.1, 0.108), 0.05);
  d = smin(d, cap(x, y, z, -0.16, 1.43, -0.005, 0.16, 1.43, -0.005, 0.068, 0.068), 0.07);
  d = smin(d, ell(x, y, z, -0.07, 1.33, 0.07, 0.07, 0.05, 0.04), 0.05);
  d = smin(d, ell(x, y, z, 0.07, 1.33, 0.07, 0.07, 0.05, 0.04), 0.05);
  return d;
}
function neckF(x, y, z) {
  return cap(x, y, z, 0, 1.44, -0.012, 0, 1.6, -0.014, 0.05, 0.046);
}
// Jacket: torso offset outwards, open at the front (a slot shows the shirt), cut flat at the collar.
function jacketF(x, y, z) {
  let d = torsoF(x, y, z) - 0.022;
  d = smax(d, -cap(x, y, z, 0, 0.98, 0.1, 0, 1.46, 0.1, 0.032, 0.032), 0.012);
  d = smax(d, y - 1.5, 0.01);
  d += 0.0016 * Math.sin(Math.atan2(x, z) * 9 + y * 22) * clamp((1.2 - y) * 4, 0, 1);
  return d;
}
function shirtF(x, y, z) {
  let d = torsoF(x, y, z) - 0.008;
  d = smax(d, y - 1.46, 0.01);
  return d;
}
function trouserPelvisF(x, y, z) {
  let d = ell(x, y, z, 0, 0.99, 0, 0.154, 0.108, 0.11);
  d = smin(d, ell(x, y, z, 0, 1.1, 0, 0.14, 0.09, 0.1), 0.05);
  d -= 0.008;
  return smax(d, y - 1.12, 0.01);
}
function legF(s) {
  return (x, y, z) => {
    let d = smin(cap(x, y, z, 0.09 * s, 0.95, 0, 0.09 * s, 0.5, 0, 0.085, 0.06), cap(x, y, z, 0.09 * s, 0.5, 0, 0.09 * s, 0.12, -0.012, 0.06, 0.042), 0.03);
    d -= 0.009;
    d += 0.0012 * Math.sin(y * 42 + s) * clamp((0.7 - y) * 3, 0, 1);
    return d;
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
function headF(x, y, z) {
  let d = ell(x, y, z, 0, 1.70, -0.012, 0.078, 0.1, 0.094);
  d = smin(d, ell(x, y, z, 0, 1.628, 0.005, 0.064, 0.05, 0.07), 0.04);
  d = smin(d, sph(x, y, z, 0, 1.592, 0.057, 0.028), 0.02);
  d = smin(d, ell(x, y, z, 0.052, 1.676, 0.058, 0.03, 0.024, 0.024), 0.022);
  d = smin(d, ell(x, y, z, -0.052, 1.676, 0.058, 0.03, 0.024, 0.024), 0.022);
  d = smin(d, cap(x, y, z, -0.04, 1.738, 0.07, 0.04, 1.738, 0.07, 0.012, 0.012), 0.02);
  d = smin(d, cap(x, y, z, 0, 1.722, 0.082, 0, 1.66, 0.1, 0.0105, 0.0145), 0.012);
  d = smin(d, ell(x, y, z, 0, 1.64, 0.102, 0.02, 0.016, 0.02), 0.01);
  d = smin(d, ell(x, y, z, 0.017, 1.645, 0.09, 0.012, 0.011, 0.013), 0.008);
  d = smin(d, ell(x, y, z, -0.017, 1.645, 0.09, 0.012, 0.011, 0.013), 0.008);
  d = smin(d, ell(x, y, z, 0.079, 1.675, -0.004, 0.014, 0.03, 0.02), 0.01);
  d = smin(d, ell(x, y, z, -0.079, 1.675, -0.004, 0.014, 0.03, 0.02), 0.01);
  d = smin(d, ell(x, y, z, 0, 1.603, 0.084, 0.024, 0.008, 0.012), 0.008);
  d = smin(d, ell(x, y, z, 0, 1.588, 0.087, 0.02, 0.008, 0.012), 0.008);
  d = smax(d, -ell(x, y, z, 0.034, 1.70, 0.07, 0.027, 0.021, 0.021), 0.01);
  d = smax(d, -ell(x, y, z, -0.034, 1.70, 0.07, 0.027, 0.021, 0.021), 0.01);
  return d;
}
// Hair shell: the skull pushed outwards, cut back from the hairline and the nape, with ridged clumps.
function hairF(x, y, z) {
  let d = ell(x, y, z, 0, 1.70, -0.012, 0.089, 0.111, 0.105);
  d = smin(d, ell(x, y, z, 0, 1.628, 0.005, 0.075, 0.061, 0.081), 0.04);
  d = smax(d, -ell(x, y, z, 0, 1.66, 0.085, 0.105, 0.17, 0.08), 0.02);
  d = smax(d, 1.56 - y, 0.01);
  const a = Math.atan2(x, z + 0.012);
  d += 0.0022 * Math.abs(Math.sin(a * 22 + 3 * Math.sin(y * 9))) + 0.0022 * (NOISE(a * 0.16 + 0.5, y * 3) - 0.5);
  return d;
}

export function build(THREE, params = {}) {
  const P = { ...meta.params, ...params };
  const phone = P.mode === 'phone' || (typeof globalThis.matchMedia === 'function' && globalThis.matchMedia('(max-width: 700px), (pointer: coarse)').matches);
  const rand = rng(P.seed);
  const st = phone ? 1.6 : 1;

  const grp = new THREE.Group();
  grp.name = meta.id;
  grp.userData.label = phone
    ? 'Mode: phone (lighter). Coarser shapes, 128 px skin maps and 60 hair strands.'
    : 'Mode: hero (desktop). Finer shapes, 512 px skin maps and 160 hair strands.';

  const S = phone ? 128 : 512;
  const skin = skinTextures(THREE, S, P.seed + 3, P.skin);
  const mSkin = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, map: skin.alb, normalMap: skin.nrm, normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.5, sheen: 0.22, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffd7bf'), specularIntensity: 0.42,
  });
  mSkin.name = 'skin';
  const mSclera = new THREE.MeshPhysicalMaterial({ color: '#ece6dc', roughness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.12 });
  mSclera.name = 'sclera';
  const mIris = new THREE.MeshPhysicalMaterial({ map: irisCanvas(THREE, P.eyes, phone ? 128 : 256), roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 });
  mIris.name = 'iris';
  const weave = weaveNormal(THREE, phone ? 64 : 128, 24);
  const mJacket = new THREE.MeshStandardMaterial({ color: P.jacket, roughness: 0.84, normalMap: weave, normalScale: new THREE.Vector2(0.35, 0.35) });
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
  mLash.name = 'lash';
  const mTrim = new THREE.MeshStandardMaterial({ color: '#d9d4cb', roughness: 0.5 });
  mTrim.name = 'shirt collar';

  const meshes = [];
  // A group keeps its rest origin O (root space). Geometry is built in local space around O.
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
    const geo = surfaceGeometry(THREE, F, box, step, G.userData.O);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    G.add(m);
    meshes.push(m);
    return m;
  };
  // Local shapes: F is written around the group origin, the box is in local offsets.
  const partLocal = (G, F, box, step, mat) => {
    const O = G.userData.O;
    return partRoot(G, (x, y, z) => F(x - O[0], y - O[1], z - O[2]), box, step, mat);
  };
  const place = (G, mesh, abs) => {
    mesh.position.set(abs[0] - G.userData.O[0], abs[1] - G.userData.O[1], abs[2] - G.userData.O[2]);
    G.add(mesh);
    mesh.castShadow = true;
    return mesh;
  };
  const tube = (pts, r, seg, mat, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), seg, r, 6, closed);

  // Root: hips at the floor. Trousers at the hips, legs and shoes are fixed in root space.
  const root = group(null, [0, 0, 0]);
  const hips = root;
  partRoot(hips, trouserPelvisF, [-0.2, 0.84, -0.14, 0.2, 1.14, 0.14], 0.009 * st, mTrousers);
  for (const s of [1, -1]) {
    partRoot(hips, legF(s), [s > 0 ? 0.0 : -0.2, 0.1, -0.09, s > 0 ? 0.2 : 0.0, 0.99, 0.09], 0.009 * st, mTrousers);
    partRoot(hips, shoeF(s, false), [s * 0.09 - 0.09, 0.0, -0.1, s * 0.09 + 0.09, 0.2, 0.15], 0.0045 * st, mShoe);
    partRoot(hips, shoeF(s, true), [s * 0.09 - 0.09, 0.0, -0.1, s * 0.09 + 0.09, 0.05, 0.15], 0.0045 * st, mSole);
    // Laces: three short tubes across the top of each shoe.
    for (let k = 0; k < 3; k++) {
      const z = 0.0 + k * 0.03;
      const yTop = 0.1 - 0.06 * clamp((z + 0.05) / 0.16, 0, 1);
      const lace = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0026, 6, 14, Math.PI), mTrim);
      lace.position.set(s * 0.09, yTop, z);
      hips.add(lace);
    }
  }
  // Heels hint: rubber sole rim is in the sole mesh.

  // Chest: breathing pivot at the waist, carries the shirt, the jacket, the neck, the shoulders and the head.
  const chest = group(root, [0, 0.95, 0]);
  partRoot(chest, shirtF, [-0.25, -0.14, -0.16, 0.25, 0.6, 0.16], 0.011 * st, mShirt);
  partRoot(chest, jacketF, [-0.25, -0.14, -0.16, 0.25, 0.6, 0.16], 0.0095 * st, mJacket);
  partRoot(chest, neckF, [-0.07, 0.45, -0.08, 0.07, 0.7, 0.08], 0.0065 * st, mSkin);
  // Shirt collar: a flat ring at the neck base.
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.008, 8, 30), mTrim);
  collar.scale.set(1, 1, 0.8);
  place(chest, collar, [0, 1.5, 0.0]);
  collar.rotation.x = Math.PI / 2;

  // Shoulders and arms. Each arm: shoulder -> elbow -> wrist -> hand.
  const arms = [];
  for (const s of [1, -1]) {
    const sh = group(chest, [0.19 * s, 1.43, 0]);
    const upperF = (x, y, z) => cap(x, y, z, 0, 0, 0, 0.012 * s, -0.3, 0, 0.058, 0.046) - 0.016;
    partLocal(sh, upperF, [-0.09, -0.36, -0.09, 0.09, 0.09, 0.09], 0.0075 * st, mJacket);
    const el = group(sh, [0.19 * s + 0.012 * s, 1.13, 0]);
    const foreF = (x, y, z) => cap(x, y, z, 0, 0, 0, 0.01 * s, -0.25, 0.004, 0.046, 0.034) - 0.014;
    partLocal(el, foreF, [-0.09, -0.3, -0.09, 0.09, 0.05, 0.09], 0.0075 * st, mJacket);
    const wr = group(el, [0.212 * s, 0.86, 0.004]);
    // Palm and thumb base as one shape in wrist space.
    const palmF = (x, y, z) => {
      let d = ell(x, y, z, 0, -0.058, 0, 0.038, 0.054, 0.017);
      d = smin(d, cap(x, y, z, 0, 0.012, 0, 0, -0.02, 0, 0.027, 0.026), 0.02);
      d = smin(d, cap(x, y, z, 0.03 * s, -0.04, 0.005, 0.045 * s, -0.085, 0.025, 0.017, 0.014), 0.015);
      for (const fx of [0.028, 0.009, -0.01, -0.028]) d = smin(d, sph(x, y, z, fx * s, -0.108, 0, 0.0115), 0.008);
      return d;
    };
    partLocal(wr, palmF, [-0.07, -0.13, -0.05, 0.07, 0.03, 0.05], 0.0026 * st, mSkin);
    // Cuff of the shirt at the wrist.
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.0035, 6, 20), mTrim);
    cuff.position.set(0, -0.005, 0);
    cuff.rotation.x = Math.PI / 2;
    wr.add(cuff);
    // Fingers: four fingers of three joints each, thumb of two.
    const fx = [0.028, 0.009, -0.01, -0.028];
    const seg = [[0.045, 0.026, 0.02], [0.05, 0.03, 0.022], [0.047, 0.028, 0.02], [0.036, 0.022, 0.017]];
    const rad = [0.0105, 0.0095, 0.0083];
    fx.forEach((x, f) => {
      let cur = new THREE.Group();
      cur.position.set(x * s, -0.108, 0);
      cur.rotation.x = -0.12 - 0.02 * f;
      wr.add(cur);
      for (let k = 0; k < 3; k++) {
        const L = seg[f][k];
        const m = new THREE.Mesh(new THREE.CapsuleGeometry(rad[k], Math.max(0.001, L - 2 * rad[k]), 4, 10), mSkin);
        m.position.set(0, -L / 2, 0);
        m.castShadow = true;
        cur.add(m);
        const nxt = new THREE.Group();
        nxt.position.set(0, -L, 0);
        nxt.rotation.x = -0.22;
        cur.add(nxt);
        cur = nxt;
      }
    });
    let th = new THREE.Group();
    th.position.set(0.045 * s, -0.085, 0.025);
    th.rotation.set(-0.25, 0, -0.55 * s);
    wr.add(th);
    for (let k = 0; k < 2; k++) {
      const L = k === 0 ? 0.034 : 0.028;
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.0118 - 0.001 * k, Math.max(0.001, L - 0.02), 4, 10), mSkin);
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

  // Head: pivot at the neck top. Skin head, hair shell, hair strands, eyes with lids, brows, lips and nostrils.
  const headG = group(chest, [0, 1.5, 0]);
  const headBox = [-0.12, 0.04, -0.12, 0.12, 0.36, 0.13];
  partRoot(headG, headF, headBox, 0.003 * st, mSkin);
  partRoot(headG, hairF, headBox, 0.0036 * st, mHair);

  const hairCount = phone ? P.phoneHair : P.heroHair;
  const cA = new THREE.Color(P.hair);
  const cB = new THREE.Color(P.hair).lerp(new THREE.Color('#000000'), 0.2);
  const strands = [];
  let tries = 0;
  while (strands.length < hairCount && tries < hairCount * 6) {
    tries++;
    const th = 0.3 + rand() * 1.5;
    const ph = rand() * TAU;
    const dir = new THREE.Vector3(Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph));
    const root2 = new THREE.Vector3(0.082 * dir.x, HEAD_Y + 0.02 + 0.1 * dir.y, -0.012 + 0.094 * dir.z);
    if (root2.z > 0.05 && root2.y < 1.8) continue;
    const n = new THREE.Vector3(dir.x / 0.082, dir.y / 0.1, dir.z / 0.094).normalize();
    const outward = n.clone().multiplyScalar(0.45).add(new THREE.Vector3(0, -0.8, 0)).normalize();
    const len = 0.014 + rand() * 0.02;
    const pts = [];
    for (let j = 0; j <= 5; j++) {
      const t = j / 5;
      const p = root2.clone().addScaledVector(outward, len * t);
      p.y -= 0.004 * t * t;
      p.addScaledVector(new THREE.Vector3(-outward.z, 0, outward.x), 0.003 * Math.sin(t * 3 + rand()) * t);
      pts.push(p);
    }
    strands.push({ pts, w0: 0.0055 + rand() * 0.002, c0: cA, c1: cB });
  }
  const strandMesh = new THREE.Mesh(strandGeometry(THREE, strands.map((s) => ({ ...s, pts: s.pts.map((p) => p.clone().sub(new THREE.Vector3(0, 1.5, 0))) }))), mStrand);
  headG.add(strandMesh);
  meshes.push(strandMesh);

  // Eyebrows.
  for (const s of [1, -1]) {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const x = s * (0.012 + 0.048 * t);
      pts.push(new THREE.Vector3(x, 1.735 + 0.012 * Math.sin(Math.PI * t * 0.9) - 0.004 * t, 0.078 + 0.004 * t));
    }
    const brow = new THREE.Mesh(tube(pts, 0.0034, 14, mHair), mHair);
    brow.position.set(0, -1.5, 0);
    headG.add(brow);
  }

  // Lips, mouth crease (neutral and smile versions).
  const lipPts = [
    new THREE.Vector3(-0.024, 1.5955, 0.09), new THREE.Vector3(0, 1.5955, 0.095), new THREE.Vector3(0.024, 1.5955, 0.09),
  ];
  const mouthNeutral = new THREE.Mesh(tube(lipPts, 0.0032, 10, mDark), mDark);
  const mouthSmile = new THREE.Mesh(
    tube([new THREE.Vector3(-0.029, 1.6, 0.088), new THREE.Vector3(-0.012, 1.5945, 0.094), new THREE.Vector3(0.012, 1.5945, 0.094), new THREE.Vector3(0.029, 1.6, 0.088)], 0.0032, 12, mDark),
    mDark,
  );
  for (const m of [mouthNeutral, mouthSmile]) { m.position.set(0, -1.5, 0); headG.add(m); }
  mouthSmile.visible = P.expression === 'smile';
  mouthNeutral.visible = P.expression !== 'smile';

  // Nostril dots under the nose.
  for (const s of [1, -1]) {
    const nos = new THREE.Mesh(new THREE.SphereGeometry(0.0034, 8, 6), mDark);
    nos.scale.set(1.2, 0.7, 1);
    nos.position.set(0.0105 * s, 1.6295 - 1.5, 0.1005 - 0.0);
    nos.position.z = 0.1 - 0.0;
    headG.add(nos);
  }

  // Eyes: sclera, iris disc with the canvas map, and two lids that close over the iris.
  const eyes = [];
  const lids = [];
  for (const s of [1, -1]) {
    const eyeG = group(headG, [0.034 * s, 1.70, 0.078]);
    const sc = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 28, 18), mSclera);
    eyeG.add(sc);
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.0068, 32), mIris);
    iris.position.z = 0.0131;
    iris.material.polygonOffset = true;
    iris.material.polygonOffsetFactor = -2;
    eyeG.add(iris);
    const lidMat = mSkin;
    const upper = new THREE.Group();
    upper.position.set(0, 0, 0);
    eyeG.add(upper);
    const upperLid = new THREE.Mesh(new THREE.SphereGeometry(0.0134, 24, 14, Math.PI / 2 - 0.95, 1.9, 0, 1.32), lidMat);
    upper.add(upperLid);
    const lash = [];
    for (let i = 0; i <= 12; i++) {
      const ph = Math.PI / 2 - 0.92 + (1.84 * i) / 12;
      const th = 1.3;
      lash.push(new THREE.Vector3(-0.0137 * Math.cos(ph) * Math.sin(th), 0.0137 * Math.cos(th), 0.0137 * Math.sin(ph) * Math.sin(th)));
    }
    const lashMesh = new THREE.Mesh(tube(lash, 0.0012, 18, mLash), mLash);
    upper.add(lashMesh);
    const lower = new THREE.Mesh(new THREE.SphereGeometry(0.0134, 24, 10, Math.PI / 2 - 0.95, 1.9, 1.84, 1.3), lidMat);
    eyeG.add(lower);
    eyes.push(eyeG);
    lids.push(upper);
  }

  // Head look-at and idle motion.
  const look = P.lookAt || meta.params.lookAt;

  // Arm skeleton: relaxed by the side, or one arm raised to wave (pose 'wave').
  const pose = P.pose === 'wave' ? 'wave' : 'relaxed';

  grp.userData.update = (t) => {
    const breath = Math.sin(t * 1.9);
    chest.scale.set(1 + 0.004 * breath, 1 + 0.01 * breath, 1 + 0.006 * breath);
    chest.position.x = 0.004 * Math.sin(t * 0.5);
    chest.rotation.z = 0.008 * Math.sin(t * 0.5);
    // Head look-at: the head turns toward a target that drifts a little.
    const tx = look[0] + 0.35 * Math.sin(t * 0.31);
    const ty = look[1] + 0.03 * Math.sin(t * 0.23);
    const tz = look[2];
    const hx = 0;
    const hy = HEAD_Y;
    const hz = 0;
    const yaw = clamp(Math.atan2(tx - hx, tz - hz), -0.6, 0.6);
    const pitch = clamp(Math.atan2(ty - hy, Math.hypot(tx - hx, tz - hz)), -0.2, 0.2);
    headG.rotation.y = yaw;
    headG.rotation.x = -pitch;
    const bp = t % 4.3;
    const blink = bp < 0.16 ? Math.sin((Math.PI * bp) / 0.16) : 0;
    for (const l of lids) l.rotation.x = 0.5 * blink;
    for (const a of arms) {
      const sway = 0.02 * Math.sin(t * 1.1 + a.s);
      if (pose === 'wave' && a.s === -1) {
        a.sh.rotation.set(0, 0, -1.9 + 0.04 * Math.sin(t * 1.4));
        a.el.rotation.set(-1.25 + 0.05 * Math.sin(t * 2.2), 0, 0);
        a.wr.rotation.set(0, 0, 0.3 * Math.sin(t * 5.5));
      } else {
        a.sh.rotation.set(0, 0, a.s * (-0.12 + sway));
        a.el.rotation.set(-0.12, 0, 0);
        a.wr.rotation.set(0, 0, 0);
      }
    }
    root.rotation.y = 0.02 * Math.sin(t * 0.45);
  };
  grp.userData.eyes = eyes;
  grp.userData.meshes = meshes;
  return grp;
}
