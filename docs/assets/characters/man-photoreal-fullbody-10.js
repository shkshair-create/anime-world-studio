// Man, photo-based realistic full-body character, batch 10. Original code, MIT.
// Imports nothing: THREE is passed in. The figure is an original fictional adult made from AI reference images.
// Shape: signed-distance shapes (smooth union, carved eye sockets) turned into meshes by a surface-nets pass.
// Body is about 7.5 heads tall (1.80 units). The head has a skull, jaw, chin, cheekbones, brow ridge, nose,
// lips, ears, eye sockets and a neck. Hair is a fitted shell with a hairline plus fine strand ribbons.
// Eyes are separate spheres with an iris disc, an upper and a lower lid, and a blink.
// Textures: the three reference photos (front, side, back) and the face close-up are projected in the shader
// from rest-pose coordinates, so each projection stays on its body part when the rig moves. Blend weights come
// from the surface normal. The head uses the face close-up on its front, the side photo on its sides and the
// back photo on its back. Clothes use the body photos. Seams are feathered over a short distance.
// Limits: the far side of the body reuses the side photo mirrored by position, so it is an approximation.
// Shading in the photos is partly baked in. Fingers are not jointed. The shoes are simple shapes.
// Rig: root, pelvis (height and tilt), two legs (hip, knee, ankle with a two-bone solve so the feet stay on the
// floor), chest (lean, twist, breathing), shoulders, elbows, wrists, neck and head (look-at target).
// Poses: relaxed (weight on one leg), crossed (arms folded), walk (animated mid-step). Switch with params.pose or
// userData.setPose(name). Idle: breathing, weight shift, blinking, head look-at.
// Lights: a built-in soft key, fill and rim set, as children of the group. The viewer's own preset still applies.
// Maps declared: the photo textures (albedo) and a skin roughness value. Normal strength is 0.8 for the skin.
// Hero mode (desktop): finer grids and 280 hair strands. Phone mode: coarser grids and 70 strands.

export const meta = {
  id: 'man-photoreal-fullbody-10',
  name: 'Man, photo-based realistic full-body character (batch 10)',
  role: 'Characters',
  agent: 'Mei',
  batch: 10,
  view: '3d',
  tags: ['character', 'realistic', 'human', 'full body', 'photo texture', 'rig', 'skin', 'cloth', 'hair', 'eyes', 'poses'],
  original: true,
  license: 'MIT',
  description: 'A fictional adult man, about 1.80 units tall (about 7.5 heads), made as a 3D figure with textures taken from three AI reference photos (front, side and back) and a face close-up. The photos are projected onto the body in rest pose, so the textures stay on each body part while it moves. He wears a dark jacket with a collar, cuffs and a hem, dark jeans and white sneakers with soles. His head has a jaw, chin, cheekbones, a nose, lips, ears, carved eye sockets, eyes with irises and lids that blink, and dark hair with a hairline and strands. He breathes, shifts weight and turns his head toward a look-at point. Three poses are available: relaxed, crossed arms and walking. The shape is a sculpted approximation of the photos, not a scan.',
  materials: [
    'MeshPhysicalMaterial (skin and clothes: photo projection in the shader, clear coat and sheen on skin)',
    'MeshStandardMaterial (hair, shoe soles)',
    'MeshPhysicalMaterial (sclera and iris: canvas iris map, clear coat for a wet look)',
  ],
  sources: [],
  fonts: [],
  pbr: {
    normalStrength: 0.8,
    maps: {
      skin: ['albedo', 'roughness'],
      clothes: ['albedo'],
      iris: ['albedo'],
    },
  },
  presets: ['golden-hour', 'neon-night', 'overcast'],
  params: {
    mode: 'hero', hair: '#2b1f17', eyes: '#5b4a2e', pose: 'relaxed', seed: 11,
    heroHair: 280, phoneHair: 70, lookAt: [0.5, 1.66, 2.6],
  },
  camera: { pos: [1.9, 1.25, 3.0], target: [0, 0.95, 0] },
  headViews: {
    'face-front': { label: 'Face front', pos: [0, 1.68, 1.0], target: [0, 1.67, 0] },
    'face-34': { label: 'Face 3/4', pos: [0.62, 1.70, 0.82], target: [0, 1.67, 0] },
    'face-profile': { label: 'Profile', pos: [1.0, 1.68, 0.0], target: [0, 1.67, 0] },
    'eye-macro': { label: 'Eye close-up', pos: [0.05, 1.69, 0.34], target: [0.0275, 1.688, 0.082] },
    'hair-top': { label: 'Hair from above', pos: [0.0, 2.2, 0.35], target: [0, 1.74, 0] },
    'hair-back': { label: 'Hair from behind', pos: [0, 1.80, -0.85], target: [0, 1.67, 0] },
  },
};

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const SIDES = [-1, 1];
const POSE_NAMES = ['relaxed', 'crossed', 'walk'];
const L1 = 0.42;
const L2 = 0.40;
const HIP_X = 0.085;
const ANKLE_X = 0.09;
const SHOULDER = [0.20, 1.43, 0];
const ELBOW_R = [0.225, 1.13, 0.0];
const WRIST_R = [0.235, 0.88, 0.03];
const CHEST = [0, 1.02, 0];
const HEAD_O = [0, 1.5, 0];
const EYE_L = [-0.0275, 1.688, 0.082];
const EYE_R = [0.0275, 1.688, 0.082];
const HAIR_C = [0, 1.695, -0.012];
const HAIR_R = [0.086, 0.116, 0.108];

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- signed distance shapes (root coordinates) ----------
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
function cap(x, y, z, a, b, ra, rb) {
  const pax = x - a[0];
  const pay = y - a[1];
  const paz = z - a[2];
  const bax = b[0] - a[0];
  const bay = b[1] - a[1];
  const baz = b[2] - a[2];
  const h = clamp((pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz), 0, 1);
  const dx = pax - bax * h;
  const dy = pay - bay * h;
  const dz = paz - baz * h;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * h);
}
const sph = (x, y, z, cx, cy, cz, r) => Math.hypot(x - cx, y - cy, z - cz) - r;

// Surface nets over a root-space box. Returns a geometry in local coordinates (root minus O), with an
// aRest attribute holding the rest-pose root coordinates for the photo projection.
function surface(THREE, F, box, step, O) {
  const [x0, y0, z0, x1, y1, z1] = box;
  const nx = Math.ceil((x1 - x0) / step) + 1;
  const ny = Math.ceil((y1 - y0) / step) + 1;
  const nz = Math.ceil((z1 - z0) / step) + 1;
  const V = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) V[i + nx * (j + ny * k)] = F(x0 + i * step, y0 + j * step, z0 + k * step);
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
  const rest = new Float32Array(nv * 3);
  const pos = new Float32Array(nv * 3);
  const nor = new Float32Array(nv * 3);
  const e = step * 0.5;
  const lim = step * 1.5;
  const mv = (q) => clamp(q, -lim, lim);
  for (let v = 0; v < nv; v++) {
    let x = x0 + P[3 * v] * step;
    let y = y0 + P[3 * v + 1] * step;
    let z = z0 + P[3 * v + 2] * step;
    const d = F(x, y, z);
    const gx = F(x + e, y, z) - F(x - e, y, z);
    const gy = F(x, y + e, z) - F(x, y - e, z);
    const gz = F(x, y, z + e) - F(x, y, z - e);
    const g2 = gx * gx + gy * gy + gz * gz || 1e-12;
    x -= mv((d * gx) / g2);
    y -= mv((d * gy) / g2);
    z -= mv((d * gz) / g2);
    rest[3 * v] = x;
    rest[3 * v + 1] = y;
    rest[3 * v + 2] = z;
    pos[3 * v] = x - O[0];
    pos[3 * v + 1] = y - O[1];
    pos[3 * v + 2] = z - O[2];
    const gl = Math.sqrt(g2) || 1;
    nor[3 * v] = gx / gl;
    nor[3 * v + 1] = gy / gl;
    nor[3 * v + 2] = gz / gl;
  }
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
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('aRest', new THREE.BufferAttribute(rest, 3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1));
  return g;
}

// ---------- body shapes (root coordinates, rest pose) ----------
function torsoF(x, y, z) {
  let d = ell(x, y, z, 0, 1.355, 0, 0.180, 0.135, 0.115);
  d = smin(d, ell(x, y, z, 0, 1.15, 0, 0.168, 0.11, 0.112), 0.05);
  d = smin(d, ell(x, y, z, 0, 1.44, 0, 0.200, 0.058, 0.100), 0.05);
  d = smin(d, ell(x, y, z, 0, 0.96, 0, 0.176, 0.09, 0.118), 0.05);
  return d;
}
function jacketF(x, y, z) {
  const shell = Math.abs(torsoF(x, y, z) - 0.018) - 0.011;
  const collar = Math.abs(ell(x, y, z, 0, 1.515, -0.004, 0.074, 0.05, 0.068) - 0.005) - 0.005;
  return Math.min(Math.max(shell, 0.80 - y, y - 1.50), collar);
}
function neckF(x, y, z) {
  return cap(x, y, z, [0, 1.40, 0], [0, 1.565, 0.0], 0.056, 0.046);
}
function pelvisF(x, y, z) {
  return ell(x, y, z, 0, 0.955, 0, 0.168, 0.07, 0.108) - 0.004;
}
function thighF(s) {
  return (x, y, z) => {
    const d = cap(x, y, z, [s * HIP_X, 0.90, 0], [s * ANKLE_X, 0.50, 0], 0.080, 0.060) - 0.003;
    return d;
  };
}
function shinF(s) {
  return (x, y, z) => {
    const d = cap(x, y, z, [s * ANKLE_X, 0.50, 0], [s * ANKLE_X, 0.10, 0], 0.058, 0.037) - 0.003;
    return smin(d, ell(x, y, z, s * ANKLE_X, 0.30, -0.018, 0.050, 0.085, 0.052) - 0.003, 0.03);
  };
}
function shoeF(s) {
  return (x, y, z) => ell(x, y, z, s * ANKLE_X, 0.036, 0.02, 0.046, 0.036, 0.12);
}
function soleF(s) {
  return (x, y, z) => ell(x, y, z, s * ANKLE_X, 0.011, 0.02, 0.050, 0.012, 0.128);
}
function sleeveUpperF(s) {
  return (x, y, z) => cap(x, y, z, [s * SHOULDER[0], SHOULDER[1], 0], [s * ELBOW_R[0], ELBOW_R[1], ELBOW_R[2]], 0.058, 0.043) - 0.008;
}
function sleeveLowerF(s) {
  return (x, y, z) => {
    const d = cap(x, y, z, [s * ELBOW_R[0], ELBOW_R[1], ELBOW_R[2]], [s * WRIST_R[0], WRIST_R[1], WRIST_R[2]], 0.042, 0.031) - 0.008;
    const cuff = Math.abs(cap(x, y, z, [s * WRIST_R[0], 0.93, WRIST_R[2]], [s * WRIST_R[0], 0.91, WRIST_R[2]], 0.040, 0.038)) - 0.004;
    return Math.min(d, cuff);
  };
}
function handF(s) {
  return (x, y, z) => {
    let d = ell(x, y, z, s * 0.235, 0.79, 0.03, 0.036, 0.075, 0.02);
    for (let k = 0; k < 4; k++) {
      const fx = s * 0.235 + (k - 1.5) * 0.0105 * (s < 0 ? -1 : 1);
      d = smin(d, cap(x, y, z, [fx, 0.81, 0.03], [fx, 0.725, 0.03], 0.0095, 0.008), 0.008);
    }
    d = smin(d, cap(x, y, z, [s * 0.225, 0.83, 0.035], [s * 0.21, 0.77, 0.05], 0.011, 0.009), 0.008);
    return d;
  };
}
function headF(x, y, z) {
  let d = ell(x, y, z, 0, 1.695, -0.012, 0.079, 0.108, 0.100);
  d = smin(d, ell(x, y, z, 0, 1.640, 0.030, 0.066, 0.060, 0.072), 0.03);
  d = smin(d, sph(x, y, z, 0, 1.597, 0.080, 0.026), 0.02);
  d = smin(d, ell(x, y, z, 0, 1.672, 0.072, 0.072, 0.030, 0.030), 0.02);
  d = smin(d, ell(x, y, z, 0, 1.706, 0.088, 0.050, 0.012, 0.014), 0.012);
  d = smin(d, cap(x, y, z, [0, 1.662, 0.085], [0, 1.620, 0.124], 0.014, 0.009), 0.012);
  d = smin(d, ell(x, y, z, 0, 1.623, 0.094, 0.024, 0.009, 0.012), 0.008);
  d = smin(d, ell(x, y, z, -0.080, 1.664, -0.005, 0.016, 0.030, 0.024), 0.01);
  d = smin(d, ell(x, y, z, 0.080, 1.664, -0.005, 0.016, 0.030, 0.024), 0.01);
  d = smax(d, -sph(x, y, z, EYE_L[0], EYE_L[1], EYE_L[2] + 0.002, 0.0135), 0.006);
  d = smax(d, -sph(x, y, z, EYE_R[0], EYE_R[1], EYE_R[2] + 0.002, 0.0135), 0.006);
  return d;
}
const hairLineY = (x, z) => 1.742 - 0.1 * clamp(-z / 0.1, 0, 1) - 0.02 * clamp((Math.abs(x) - 0.06) / 0.03, 0, 1);
function hairF(x, y, z) {
  const e = ell(x, y, z, HAIR_C[0], HAIR_C[1], HAIR_C[2], HAIR_R[0], HAIR_R[1], HAIR_R[2]);
  const shell = Math.abs(e - 0.006) - 0.006;
  return Math.max(shell, hairLineY(x, z) - y);
}
function eyeLidF(e, upper) {
  return (x, y, z) => {
    if (upper) {
      const lid = ell(x, y, z, e[0], e[1] + 0.004, e[2] - 0.002, 0.0175, 0.0135, 0.0165);
      return Math.max(lid, e[1] + 0.004 - y);
    }
    const lid = ell(x, y, z, e[0], e[1] - 0.006, e[2] - 0.002, 0.0165, 0.0105, 0.0160);
    return Math.max(lid, y - (e[1] - 0.006));
  };
}

// ---------- textures ----------
function irisTexture(THREE, col) {
  if (typeof document === 'undefined') return null;
  const S = 128;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const g = c.getContext('2d');
  if (!g) return null;
  const grd = g.createRadialGradient(S / 2, S / 2, S * 0.09, S / 2, S / 2, S / 2);
  grd.addColorStop(0, '#0c0805');
  grd.addColorStop(0.28, col);
  grd.addColorStop(0.78, '#7a6236');
  grd.addColorStop(1, '#2a1d12');
  g.fillStyle = grd;
  g.fillRect(0, 0, S, S);
  const r = rng(5);
  g.strokeStyle = 'rgba(255,236,200,0.12)';
  for (let i = 0; i < 70; i++) {
    const a = r() * TAU;
    g.beginPath();
    g.moveTo(S / 2 + Math.cos(a) * S * 0.12, S / 2 + Math.sin(a) * S * 0.12);
    g.lineTo(S / 2 + Math.cos(a + 0.05) * S * 0.46, S / 2 + Math.sin(a + 0.05) * S * 0.46);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Hair strands: ribbons that start on the hair shell and fall along it, plus a few flyaways.
function strandMesh(THREE, P, count, O, seed) {
  const r = rng(seed);
  const pos = [];
  const idx = [];
  const C = HAIR_C;
  const R = HAIR_R;
  let made = 0;
  let guard = 0;
  while (made < count && guard < count * 20) {
    guard++;
    const th = r() * TAU;
    const ph = Math.acos(1 - r() * 1.1);
    const sx = Math.sin(ph) * Math.cos(th);
    const sy = Math.cos(ph);
    const sz = Math.sin(ph) * Math.sin(th);
    const p = [C[0] + R[0] * sx, C[1] + R[1] * sy, C[2] + R[2] * sz];
    if (p[1] < hairLineY(p[0], p[2]) + 0.004) continue;
    let n = [sx / R[0], sy / R[1], sz / R[2]];
    const nl = Math.hypot(n[0], n[1], n[2]) || 1;
    n = n.map((v) => v / nl);
    const fly = r() < 0.08;
    const L = fly ? 0.03 + r() * 0.02 : 0.010 + r() * 0.016;
    const out = fly ? 0.9 : 0.12;
    let f = [n[0] * out + (r() - 0.5) * 0.25, n[1] * out - 0.35 + (r() - 0.5) * 0.2, n[2] * out + (r() - 0.5) * 0.25];
    const fl = Math.hypot(f[0], f[1], f[2]);
    f = f.map((v) => v / fl);
    let side = [n[1] * f[2] - n[2] * f[1], n[2] * f[0] - n[0] * f[2], n[0] * f[1] - n[1] * f[0]];
    const sl = Math.hypot(side[0], side[1], side[2]) || 1;
    side = side.map((v) => v / sl);
    const w = 0.0011 + r() * 0.0009;
    const base = pos.length / 3;
    const K = 5;
    for (let k = 0; k <= K; k++) {
      const s = (L * k) / K;
      const sway = Math.sin(k * 1.3 + made) * 0.002 * (k / K);
      const q = [p[0] + f[0] * s + n[0] * 0.002 * k / K + side[0] * sway, p[1] + f[1] * s + n[1] * 0.002 * k / K, p[2] + f[2] * s + n[2] * 0.002 * k / K + side[2] * sway];
      const ww = w * (1 - 0.7 * k / K);
      pos.push(q[0] - O[0] + side[0] * ww, q[1] - O[1] + side[1] * ww, q[2] - O[2] + side[2] * ww);
      pos.push(q[0] - O[0] - side[0] * ww, q[1] - O[1] - side[1] * ww, q[2] - O[2] - side[2] * ww);
    }
    for (let k = 0; k < K; k++) {
      const a = base + 2 * k;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    made++;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Photo projection shader, injected into a physical material. uMode 0 = skin (includes the face photo),
// uMode 1 = clothes (body photos only).
const PROJ_GLSL = `
uniform sampler2D uFront;
uniform sampler2D uBack;
uniform sampler2D uSide;
uniform sampler2D uFace;
uniform float uMode;
varying vec3 vRest;
varying vec3 vOn;
vec3 photoColour() {
  vec3 n = normalize(vOn);
  vec3 p = vRest;
  float wF = smoothstep(0.10, 0.60, n.z);
  float wB = smoothstep(0.10, 0.60, -n.z);
  float wS = smoothstep(0.25, 0.75, abs(n.x));
  float hm = uMode < 0.5 ? smoothstep(1.56, 1.59, p.y) : 0.0;
  vec3 cF = texture2D(uFront, vec2(0.50987 + p.x * 0.7010, 0.02574 + p.y * 0.52225)).rgb;
  vec3 cB = texture2D(uBack, vec2(0.51150 + p.x * 0.7023, 0.02328 + p.y * 0.52374)).rgb;
  vec3 cS = texture2D(uSide, vec2(0.53950 - p.z * 0.7037, 0.01901 + p.y * 0.52522)).rgb;
  vec3 cFace = texture2D(uFace, vec2(0.50987 + p.x * 4.6013, -5.1822 + p.y * 3.4307)).rgb;
  cF = mix(cF, cFace, hm);
  cS = mix(cS, cF, uMode);
  float wsum = wF + wB + wS + 0.02;
  return (cF * wF + cB * wB + cS * wS + cF * 0.02) / wsum;
}
`;

function photoMaterial(THREE, U, mode, opts) {
  const m = new THREE.MeshPhysicalMaterial(opts);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uFront = U.uFront;
    sh.uniforms.uBack = U.uBack;
    sh.uniforms.uSide = U.uSide;
    sh.uniforms.uFace = U.uFace;
    sh.uniforms.uMode = { value: mode };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aRest;\nvarying vec3 vRest;\nvarying vec3 vOn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = aRest;\nvOn = normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + PROJ_GLSL)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= photoColour();');
  };
  return m;
}

// ---------- poses ----------
function legSolve(dy, dz) {
  let d = Math.hypot(dy, dz);
  if (d > L1 + L2) {
    dy *= (L1 + L2) / d;
    dz *= (L1 + L2) / d;
    d = L1 + L2;
  }
  const a = Math.atan2(dz, dy);
  const cosP = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
  const thT = a - Math.acos(cosP);
  const Ky = L1 * Math.cos(thT);
  const Kz = L1 * Math.sin(thT);
  const sh = Math.atan2(dz - Kz, dy - Ky);
  const thigh = thT - Math.PI;
  const knee = sh - thT;
  return { thigh, knee, ankle: -(thigh + knee) };
}

function poseAt(name, t) {
  const ph = t * 1.7;
  if (name === 'crossed') {
    return {
      bob: -0.004, tilt: 0, chestX: 0.03, chestZ: 0, twist: 0, headYaw: 0,
      legs: [{ dz: 0, lift: 0 }, { dz: 0, lift: 0 }],
      arms: SIDES.map((s) => ({ sx: -0.5, sz: s * -0.55, el: -1.7, wr: 0.1 })),
    };
  }
  if (name === 'walk') {
    const legs = SIDES.map((s, i) => ({ dz: 0.11 * Math.sin(ph + i * Math.PI), lift: 0.045 * Math.max(0, Math.cos(ph + i * Math.PI)) }));
    return {
      bob: -0.006 - 0.005 * Math.cos(2 * ph), tilt: 0.03 * Math.sin(ph), chestX: 0.02, chestZ: 0, twist: 0.04 * Math.sin(ph), headYaw: 0,
      legs,
      arms: SIDES.map((s, i) => ({ sx: 0.3 * Math.sin(ph + i * Math.PI), sz: s * 0.04, el: -0.35, wr: 0 })),
    };
  }
  return {
    bob: -0.010 + 0.003 * Math.sin(t * 0.5), tilt: 0.025 + 0.008 * Math.sin(t * 0.5), chestX: 0, chestZ: -0.02, twist: 0, headYaw: 0,
    legs: [{ dz: 0, lift: 0 }, { dz: 0.05, lift: 0.03 }],
    arms: SIDES.map((s) => ({ sx: 0.03, sz: s * 0.04, el: -0.15, wr: 0 })),
  };
}

export function build(THREE, params = {}) {
  const phone = params.mode === 'phone';
  const hairCount = phone ? (params.phoneHair || 70) : (params.heroHair || 280);
  const stepBody = phone ? 0.014 : 0.010;
  const stepHead = phone ? 0.0060 : 0.0042;
  let current = POSE_NAMES.includes(params.pose) ? params.pose : 'relaxed';
  const look = params.lookAt || [0.5, 1.66, 2.6];

  // Textures: start with a 1x1 placeholder, then swap in the photos when they load.
  const placeholder = () => {
    const t = new THREE.DataTexture(new Uint8Array([200, 196, 190, 255]), 1, 1);
    t.needsUpdate = true;
    return t;
  };
  const U = { uFront: { value: placeholder() }, uBack: { value: placeholder() }, uSide: { value: placeholder() }, uFace: { value: placeholder() } };
  const loader = new THREE.TextureLoader();
  const load = (file, key) => {
    loader.load(new URL('../textures/' + file, import.meta.url).href, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      U[key].value = tex;
    });
  };
  load('man-photo-front.jpg', 'uFront');
  load('man-photo-back.jpg', 'uBack');
  load('man-photo-left.jpg', 'uSide');
  load('man-photo-face.jpg', 'uFace');

  const mSkin = photoMaterial(THREE, U, 0, {
    color: 0xffffff, roughness: 0.52, clearcoat: 0.06, clearcoatRoughness: 0.5,
    sheen: 0.25, sheenRoughness: 0.45, sheenColor: new THREE.Color(0.9, 0.62, 0.5),
  });
  const mCloth = photoMaterial(THREE, U, 1, { color: 0xffffff, roughness: 0.78, sheen: 0.15, sheenRoughness: 0.6 });
  const mSole = new THREE.MeshStandardMaterial({ color: 0xd9d4c9, roughness: 0.7 });
  const mHair = new THREE.MeshStandardMaterial({ color: params.hair || '#2b1f17', roughness: 0.55, side: THREE.DoubleSide });
  const mSclera = new THREE.MeshPhysicalMaterial({ color: 0xe9e4da, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 });
  const mIris = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: irisTexture(THREE, params.eyes || '#5b4a2e'), roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04 });

  const root = new THREE.Group();
  const mk = (parent, O) => {
    const g = new THREE.Group();
    const po = parent.userData.O;
    g.position.set(O[0] - po[0], O[1] - po[1], O[2] - po[2]);
    g.userData.O = O.slice();
    parent.add(g);
    return g;
  };
  const addSurface = (grp, F, box, step, mat) => {
    const m = new THREE.Mesh(surface(THREE, F, box, step, grp.userData.O), mat);
    grp.add(m);
    return m;
  };
  root.userData.O = [0, 0, 0];

  // Pelvis and legs.
  const pelvis = mk(root, [0, 0.9, 0]);
  addSurface(pelvis, pelvisF, [-0.2, 0.80, -0.14, 0.2, 1.02, 0.14], stepBody, mCloth);
  const legs = SIDES.map((s) => {
    const hip = mk(pelvis, [s * HIP_X, 0.9, 0]);
    addSurface(hip, thighF(s), [s * HIP_X - 0.10, 0.46, -0.10, s * HIP_X + 0.10, 0.96, 0.10], stepBody, mCloth);
    const knee = mk(hip, [s * ANKLE_X, 0.48, 0]);
    addSurface(knee, shinF(s), [s * ANKLE_X - 0.09, 0.07, -0.09, s * ANKLE_X + 0.09, 0.52, 0.09], stepBody, mCloth);
    const ank = mk(knee, [s * ANKLE_X, 0.08, 0]);
    addSurface(ank, shoeF(s), [s * ANKLE_X - 0.08, -0.01, -0.10, s * ANKLE_X + 0.08, 0.10, 0.17], stepBody, mCloth);
    addSurface(ank, soleF(s), [s * ANKLE_X - 0.08, -0.01, -0.12, s * ANKLE_X + 0.08, 0.03, 0.18], stepBody, mSole);
    return { hip, knee, ank };
  });

  // Chest, neck and jacket.
  const chest = mk(pelvis, CHEST);
  addSurface(chest, jacketF, [-0.25, 0.78, -0.16, 0.25, 1.56, 0.16], stepBody, mCloth);
  addSurface(chest, neckF, [-0.08, 1.38, -0.08, 0.08, 1.60, 0.08], stepHead, mSkin);

  // Arms: shoulder, elbow, wrist. Sleeves are jacket layers; hands are skin.
  const arms = SIDES.map((s) => {
    const sh = mk(chest, [s * SHOULDER[0], SHOULDER[1], 0]);
    addSurface(sh, sleeveUpperF(s), [s * SHOULDER[0] - 0.10, 1.10, -0.10, s * SHOULDER[0] + 0.10, 1.52, 0.10], stepBody, mCloth);
    const el = mk(sh, [s * ELBOW_R[0], ELBOW_R[1], ELBOW_R[2]]);
    addSurface(el, sleeveLowerF(s), [s * 0.225 - 0.08, 0.86, -0.08, s * 0.225 + 0.08, 1.16, 0.08], stepBody, mCloth);
    const wr = mk(el, [s * WRIST_R[0], WRIST_R[1], WRIST_R[2]]);
    addSurface(wr, handF(s), [s * 0.235 - 0.06, 0.69, -0.03, s * 0.235 + 0.06, 0.92, 0.09], stepHead, mSkin);
    return { sh, el, wr, s };
  });

  // Head: skin, hair shell, strands, eyes and lids.
  const head = mk(chest, HEAD_O);
  addSurface(head, headF, [-0.105, 1.55, -0.12, 0.105, 1.82, 0.13], stepHead, mSkin);
  addSurface(head, hairF, [-0.10, 1.62, -0.13, 0.10, 1.82, 0.12], stepHead * 0.9, mHair);
  head.add(new THREE.Mesh(strandMesh(THREE, null, hairCount, HEAD_O, params.seed || 11), mHair));
  const lidMeshes = [];
  const eyes = [EYE_L, EYE_R].map((E) => {
    const eg = mk(head, E);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 28, 20), mSclera);
    eg.add(ball);
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.0068, 32), mIris);
    iris.position.set(0, 0, 0.0124);
    eg.add(iris);
    const up = addSurface(eg, eyeLidF(E, true), [E[0] - 0.024, E[1] - 0.01, E[2] - 0.02, E[0] + 0.024, E[1] + 0.024, E[2] + 0.02], 0.0022, mSkin);
    const low = addSurface(eg, eyeLidF(E, false), [E[0] - 0.024, E[1] - 0.02, E[2] - 0.02, E[0] + 0.024, E[1] + 0.006, E[2] + 0.02], 0.0022, mSkin);
    lidMeshes.push(up);
    return { eg, up, low };
  });

  // Lighting: a soft key, a fill and a rim, as children of the group.
  const key = new THREE.DirectionalLight(0xfff1e0, 2.2);
  key.position.set(2.2, 3.0, 2.6);
  const fill = new THREE.DirectionalLight(0xdfe9ff, 0.7);
  fill.position.set(-2.5, 1.5, 1.8);
  const rim = new THREE.DirectionalLight(0xffffff, 1.4);
  rim.position.set(0.5, 2.5, -3.0);
  const grp = new THREE.Group();
  grp.add(root);
  grp.add(key, fill, rim);
  for (const l of [key, fill, rim]) grp.add(l.target);
  grp.add(new THREE.AmbientLight(0xffffff, 0.12));

  const rig = { pelvis, legs, chest, arms, head };
  const setPose = (name) => { if (POSE_NAMES.includes(name)) current = name; };
  grp.userData.setPose = setPose;
  grp.userData.poses = POSE_NAMES.slice();
  grp.userData.pose = () => current;
  grp.userData.rig = rig;
  grp.userData.meshes = lidMeshes;
  grp.userData.update = (t) => {
    const ps = poseAt(current, t);
    const br = Math.sin(t * 1.9);
    const pelvisY = 0.90 + ps.bob;
    pelvis.position.y = pelvisY;
    pelvis.rotation.z = ps.tilt;
    chest.rotation.set(ps.chestX, ps.twist, ps.chestZ);
    chest.scale.set(1, 1 + 0.004 * br, 1);
    legs.forEach((L, i) => {
      const sol = legSolve(0.08 + ps.legs[i].lift - pelvisY, ps.legs[i].dz);
      L.hip.rotation.x = sol.thigh;
      L.knee.rotation.x = sol.knee;
      L.ank.rotation.x = sol.ankle;
    });
    arms.forEach((A, i) => {
      const q = ps.arms[i];
      const sway = 0.01 * Math.sin(t * 1.1 + i);
      A.sh.rotation.set(q.sx + sway, 0, q.sz);
      A.el.rotation.set(q.el, 0, 0);
      A.wr.rotation.set(q.wr, 0, 0);
    });
    const tx = look[0] + 0.35 * Math.sin(t * 0.31);
    const ty = look[1] + 0.03 * Math.sin(t * 0.23);
    const tz = look[2];
    const yawLook = clamp(Math.atan2(tx, tz), -0.6, 0.6) * 0.5;
    const pitch = clamp(Math.atan2(ty - 1.68, Math.hypot(tx, tz)), -0.2, 0.2) * 0.3;
    head.rotation.set(-pitch, ps.headYaw + yawLook, 0);
    const bp = t % 4.3;
    const blink = bp < 0.16 ? Math.sin((Math.PI * bp) / 0.16) : 0;
    for (const e of eyes) {
      e.up.position.y = -blink * 0.0095;
      e.low.position.y = blink * 0.002;
    }
  };
  grp.userData.update(0);
  return grp;
}
