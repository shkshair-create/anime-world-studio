// Man, ready-made 3D human base, batch 11. Original code, MIT. Imports nothing: THREE is passed in.
// The body is the MakeHuman base mesh (hm08, CC0), shaped with its young male macro target and scaled to 1.80 m.
// Licence fix (batch 13): the clothes, hair and eyebrows were AGPLv3 files and have been removed from this piece.
// Only the CC0 body is loaded now. The figure is unclothed until a CC0 replacement is fitted (see man-photoreal-fullbody-13).
// The binary parts, skeleton and manifest live in docs/assets/models/man-11/ and are loaded by preload().
// Rig: the MakeHuman default skeleton (163 bones, skin weights from the same CC0 source). Poses rotate bones.
// Eyes are small spheres on the eye bones with a canvas iris and a lid cap for the blink.
// Licences and attribution: docs/ASSET-LICENSES.md and docs/assets/models/man-11/LICENSE.txt.
// Limits: body and clothes colours are flat values picked from the reference photos, not photo textures.
// The face is the base face, not a projection of the close-up photo. Clothes fit is approximate.

export const meta = {
  id: 'man-photoreal-fullbody-11',
  name: 'Man, ready-made 3D human base, body only (batch 11, licence fix)',
  role: 'Characters',
  agent: 'Mei',
  batch: 11,
  view: '3d',
  tags: ['character', 'realistic', 'human', 'full body', 'rig', 'clothes', 'hair', 'poses', 'makehuman'],
  original: false,
  license: 'CC0 1.0 (MakeHuman body, see docs/ASSET-LICENSES.md)',
  description: 'A fictional adult man built on the free MakeHuman base body (CC0). Licence fix: the jacket, tee, jeans, sneakers, hair and eyebrows came from AGPLv3 files, so they were removed and this piece now shows the bare CC0 body only. Status: retired from the look, kept for reference; see man-photoreal-fullbody-13 for the replacement. Poses: relaxed, arms crossed, walking.',
  materials: [
    'MeshPhysicalMaterial (skin: skinned mesh with flat colour)',
    'MeshPhysicalMaterial (eyes: sclera, canvas iris, clear coat)',
  ],
  sources: ['MakeHuman base mesh hm08, skeleton and skin weights (CC0)', 'MakeHuman clothes, hair and eyebrow proxies (removed: AGPLv3, not CC0)'],
  fonts: [],
  presets: ['golden-hour', 'neon-night', 'overcast'],
  params: { pose: 'relaxed', lookAt: [0.4, 1.66, 2.6] },
  camera: { pos: [1.9, 1.25, 3.0], target: [0, 0.95, 0] },
  headViews: {
    'face-front': { label: 'Face front', pos: [0, 1.68, 0.9], target: [0, 1.66, 0] },
    'face-34': { label: 'Face 3/4', pos: [0.6, 1.70, 0.75], target: [0, 1.66, 0] },
    'face-profile': { label: 'Profile', pos: [0.9, 1.68, 0.0], target: [0, 1.66, 0] },
  },
};

const MODEL_DIR = '../models/man-11/';
let data = null;

// Loads the binary parts, skeleton and manifest once. The viewer awaits this before build().
export async function preload(THREE) {
  if (data) return;
  const base = new URL(MODEL_DIR, import.meta.url);
  const man = await (await fetch(new URL('manifest.json', base))).json();
  const skel = await (await fetch(new URL('skeleton.json', base))).json();
  const parts = [];
  for (const p of man.parts) {
    const buf = await (await fetch(new URL(p.file, base))).arrayBuffer();
    parts.push({ info: p, buf });
  }
  data = { man, skel, parts };
}

function partGeometry(THREE, p) {
  const { info, buf } = p;
  const N = info.vertices, T = info.triangles;
  const o1 = 0, o2 = N * 12, o3 = N * 24, o4 = N * 32, o5 = N * 40, o6 = N * 56;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf, o1, N * 3), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(buf, o2, N * 3), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(buf, o3, N * 2), 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(buf, o4, N * 4), 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(buf, o5, N * 4), 4));
  geo.setIndex(new THREE.BufferAttribute(new Uint32Array(buf, o6, T * 3), 1));
  geo.computeBoundingSphere();
  return geo;
}

function materialFor(THREE, info) {
  const color = new THREE.Color(info.color);
  if (info.kind === 'skin') {
    return new THREE.MeshPhysicalMaterial({ color, roughness: 0.6, sheen: 0.2, sheenColor: new THREE.Color('#ffd9c4') });
  }
  if (info.kind === 'hair') {
    return new THREE.MeshStandardMaterial({ color, roughness: 0.8, side: THREE.DoubleSide });
  }
  if (info.name === 'jacket') {
    return new THREE.MeshPhysicalMaterial({ color, roughness: 0.75, sheen: 0.35, sheenColor: new THREE.Color('#6d7aa8'), side: THREE.DoubleSide });
  }
  return new THREE.MeshStandardMaterial({ color, roughness: 0.85, side: THREE.DoubleSide });
}

// Canvas iris: dark ring, brown body, bright catch-light free, for the eye discs.
function irisTexture(THREE, colour) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 20, 128, 128, 128);
  grd.addColorStop(0, '#1b0f07');
  grd.addColorStop(0.35, colour);
  grd.addColorStop(0.8, '#6b4a2a');
  grd.addColorStop(1, '#2a1a10');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const POSES = {
  relaxed: {
    'upperarm01.L': [0, 0, -0.75], 'upperarm01.R': [0, 0, 0.75],
    'lowerarm01.L': [0, 0, -0.15], 'lowerarm01.R': [0, 0, 0.15],
  },
  crossed: {
    'upperarm01.L': [-0.25, -1.05, -0.25], 'upperarm01.R': [0.25, 1.05, 0.25],
    'lowerarm01.L': [0, -1.7, -0.6], 'lowerarm01.R': [0, 1.7, 0.6],
  },
  walk: {
    'upperarm01.L': [0, 0, -0.75], 'upperarm01.R': [0, 0, 0.75],
  },
};

export function build(THREE, params = {}) {
  const group = new THREE.Group();
  group.userData.update = () => {};
  if (!data) return group;

  const { skel, parts } = data;
  const bones = skel.names.map((n) => {
    const b = new THREE.Bone();
    b.name = n;
    return b;
  });
  const H = skel.heads.map((h) => new THREE.Vector3(h[0], h[1], h[2]));
  skel.parents.forEach((p, i) => {
    if (p >= 0) {
      bones[i].position.copy(H[i]).sub(H[p]);
      bones[p].add(bones[i]);
    } else {
      bones[i].position.copy(H[i]);
      group.add(bones[i]);
    }
  });
  group.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  const byName = {};
  bones.forEach((b) => { byName[b.name] = b; });

  for (const p of parts) {
    const geo = partGeometry(THREE, p);
    const mesh = new THREE.SkinnedMesh(geo, materialFor(THREE, p.info));
    mesh.name = p.info.name;
    mesh.frustumCulled = false;
    group.add(mesh);
    mesh.bind(skeleton, new THREE.Matrix4());
  }

  // Eyes: white sphere, iris disc and pupil on the eye bones; a skin-coloured lid cap for the blink.
  const eyes = [];
  const sclera = new THREE.MeshPhysicalMaterial({ color: '#ece7e0', roughness: 0.15, clearcoat: 0.8 });
  const lidMat = new THREE.MeshStandardMaterial({ color: '#c08a6a', roughness: 0.6 });
  const irisMat = new THREE.MeshPhysicalMaterial({ map: irisTexture(THREE, params.eyes || '#5b4a2e'), roughness: 0.2, clearcoat: 1 });
  for (const side of ['L', 'R']) {
    const eb = byName['eye.' + side];
    if (!eb) continue;
    const r = 0.0125;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), sclera);
    eb.add(ball);
    const iris = new THREE.Mesh(new THREE.CircleGeometry(r * 0.42, 32), irisMat);
    iris.position.set(0, 0, r * 0.98);
    eb.add(iris);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(r * 1.06, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidMat);
    lid.rotation.x = -0.2;
    eb.add(lid);
    eyes.push({ lid, side });
  }

  const hair = params.hair || null;
  void hair;

  const setPose = (name) => {
    const pose = POSES[name] || POSES.relaxed;
    group.userData.pose = name;
    for (const n of Object.keys(pose)) {
      const b = byName[n];
      if (b) b.quaternion.setFromEuler(new THREE.Euler(...pose[n], 'XYZ'));
    }
  };
  group.userData.setPose = setPose;
  setPose(params.pose || 'relaxed');

  const headBone = byName.head;
  const neckBone = byName.neck01;
  group.userData.update = (t) => {
    const pose = group.userData.pose || 'relaxed';
    // Breathing and weight shift on the spine and pelvis.
    const br = Math.sin(t * 1.6);
    if (byName.spine03) byName.spine03.rotation.x = 0.012 * br;
    if (byName.spine01) byName.spine01.rotation.x = 0.006 * br;
    if (byName.pelvis) byName.pelvis.rotation.z = 0.01 * Math.sin(t * 0.45);
    // Walk: legs and arms swing in opposite phase.
    if (pose === 'walk') {
      const s = Math.sin(t * 2.2);
      if (byName['upperleg01.L']) byName['upperleg01.L'].rotation.set(0.35 * s, 0, 0);
      if (byName['upperleg01.R']) byName['upperleg01.R'].rotation.set(-0.35 * s, 0, 0);
      if (byName['lowerleg01.L']) byName['lowerleg01.L'].rotation.set(Math.max(0, -s) * 0.6, 0, 0);
      if (byName['lowerleg01.R']) byName['lowerleg01.R'].rotation.set(Math.max(0, s) * 0.6, 0, 0);
      if (byName['upperarm01.L']) byName['upperarm01.L'].rotation.set(-0.3 * s, 0, -0.75);
      if (byName['upperarm01.R']) byName['upperarm01.R'].rotation.set(0.3 * s, 0, 0.75);
    }
    // Head looks toward the look-at point (small angles).
    const la = params.lookAt || [0.4, 1.66, 2.6];
    const yaw = Math.max(-0.6, Math.min(0.6, Math.atan2(la[0], la[2]) * 0.5));
    const pitch = Math.max(-0.3, Math.min(0.3, Math.atan2(la[1] - 1.66, la[2]) * 0.4));
    if (neckBone) neckBone.rotation.set(pitch * 0.4, yaw * 0.4, 0);
    if (headBone) headBone.rotation.set(pitch * 0.6 + 0.02 * Math.sin(t * 0.3), yaw * 0.6, 0);
    // Blink about every 3.5 s, 0.15 s long.
    const ph = (t % 3.5) / 3.5;
    const closed = ph > 0.955 && ph < 0.995;
    for (const e of eyes) {
      const target = closed ? 1.45 : -0.2;
      e.lid.rotation.x += (target - e.lid.rotation.x) * 0.5;
    }
  };
  return group;
}
