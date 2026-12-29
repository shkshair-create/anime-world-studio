// Man, full body with textured skin, hair, clothes and eyes, batch 13. Original code, MIT. Imports nothing: THREE is passed in.
// The body is the MakeHuman base mesh (hm08 pack, CC0) with its young male macro target, scaled to 1.80 m, with the MakeHuman skeleton and skin weights (CC0).
// The skin colour is projected from a reference close-up photo onto one fixed UV atlas (smooth blend to a neutral skin colour outside the face).
// Hair, eyebrows, jacket, tee, jeans and sneakers are CC0 hm08 assets (short02, eyebrow001, casualsuit05/06, shoes05), re-tinted to the photo colours.
// No AGPL file is used (see docs/ASSET-LICENSES.md and docs/assets/models/man-13/LICENSE.txt).
// Eyes: sclera sphere, iris disc cut from the photo, glossy cornea dome, a lid cap that blinks, and a lash row drawn in code.
// The binary parts, skeleton, textures and manifest live in docs/assets/models/man-13/ and are loaded by preload().

export const meta = {
  id: 'man-photoreal-fullbody-13',
  name: 'Man, full body with textured skin, hair and clothes (batch 13)',
  role: 'Characters',
  agent: 'Mei',
  batch: 13,
  view: '3d',
  tags: ['character', 'realistic', 'human', 'head', 'face', 'rig', 'hair', 'clothes', 'eyes', 'poses', 'makehuman'],
  original: false,
  license: 'CC0 1.0 (MakeHuman base body, hm08 hair, brows and clothes, see docs/ASSET-LICENSES.md)',
  description: 'A fictional adult man on the free MakeHuman base body (CC0). Batch 13 adds a photo-based skin texture on the head, short hair, brows, a navy jacket, a white tee, blue jeans and white sneakers, all CC0 assets re-tinted to the reference photo. The eyes have a photo iris, a glossy cornea and a blinking lid. Status: partial, see the batch notes for what still looks fake. Poses: relaxed. Idle: breathing, weight shift, blinking and a head that looks at the viewer.',
  materials: [
    'MeshPhysicalMaterial (skin: UV atlas with albedo, pore normal and roughness maps)',
    'MeshStandardMaterial (hair, brows, clothes: textured CC0 parts with normal maps where present)',
    'MeshPhysicalMaterial (eyes: sclera, photo iris, clearcoat cornea, lid cap)',
  ],
  sources: ['MakeHuman base mesh, macro target, skeleton and skin weights (CC0)', 'MakeHuman hm08 assets: short02, eyebrow001, male_casualsuit05, male_casualsuit06, shoes05 (CC0)'],
  fonts: [],
  presets: ['overcast', 'golden-hour', 'neon-night'],
  params: { pose: 'relaxed', lookAt: [0.4, 1.66, 2.6] },
  camera: { pos: [1.9, 1.25, 3.0], target: [0, 0.95, 0] },
  headViews: {
    'face-front': { label: 'Face front', pos: [0, 1.68, 0.9], target: [0, 1.66, 0] },
    'face-close': { label: 'Face close-up', pos: [0, 1.68, 0.5], target: [0, 1.66, 0] },
    'face-34': { label: 'Face 3/4', pos: [0.6, 1.70, 0.75], target: [0, 1.66, 0] },
    'face-profile': { label: 'Profile', pos: [0.9, 1.68, 0.0], target: [0, 1.66, 0] },
  },
};

const MODEL_DIR = '../models/man-13/';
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
  data = { man, skel, parts, base };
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

function loadTex(THREE, file, srgb) {
  const tex = new THREE.TextureLoader().load(new URL(file, data.base).href);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function materialFor(THREE, info) {
  const opts = {};
  if (info.texture) opts.map = loadTex(THREE, info.texture, true);
  if (info.normal) opts.normalMap = loadTex(THREE, info.normal, false);
  if (info.kind === 'skin') {
    if (info.roughness) opts.roughnessMap = loadTex(THREE, info.roughness, false);
    return new THREE.MeshPhysicalMaterial({
      ...opts, color: '#ffffff', roughness: 1.0, metalness: 0, normalScale: new THREE.Vector2(0.45, 0.45),
      sheen: 0.25, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffd6c2'), clearcoat: 0.04, clearcoatRoughness: 0.5,
    });
  }
  if (info.kind === 'hair') {
    return new THREE.MeshStandardMaterial({ ...opts, color: '#ffffff', roughness: 0.6, alphaTest: 0.5, side: THREE.DoubleSide });
  }
  if (info.kind === 'cloth') {
    return new THREE.MeshStandardMaterial({ ...opts, color: '#ffffff', roughness: 0.82, side: THREE.DoubleSide });
  }
  return new THREE.MeshStandardMaterial({ ...opts, color: '#ffffff', roughness: 0.8, side: THREE.DoubleSide });
}

// Iris disc: the photo crop cut to a circle, the iris edge filling the disc.
function irisTexture(THREE, url) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#2a1a10';
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const img = new Image();
  img.onload = () => {
    g.save();
    g.beginPath();
    g.arc(128, 128, 128, 0, Math.PI * 2);
    g.clip();
    // The crop is 68 px wide and the iris radius is 26 px: scale so the iris edge meets the disc edge.
    const s = 128 / 98;
    g.translate(128, 128);
    g.scale(s, s);
    g.drawImage(img, -128, -128, 256, 256);
    g.restore();
    tex.needsUpdate = true;
  };
  img.src = url;
  return tex;
}

// The figure is turned 180 degrees about y in the build, so each pose rotation is mirrored: x and z flip sign.
const mirrorRot = ([x, y, z]) => [-x, y, -z];

const POSES = {
  relaxed: {
    'upperarm01.L': [0, 0, -0.75], 'upperarm01.R': [0, 0, 0.75],
    'lowerarm01.L': [0, 0, -0.15], 'lowerarm01.R': [0, 0, 0.15],
  },
};

export function build(THREE, params = {}) {
  const group = new THREE.Group();
  group.userData.update = () => {};
  if (!data) return group;

  const { skel, parts, man, base } = data;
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

  // Eyes, built on the eye bones. Radius and offsets come from the manifest (metres).
  const eyes = [];
  const E = man.eyes;
  const r = E.eyeRadius;
  const sclera = new THREE.MeshPhysicalMaterial({ color: E.sclera, roughness: 0.2, clearcoat: 0.9, clearcoatRoughness: 0.08 });
  const lidMat = new THREE.MeshStandardMaterial({ color: '#d2a58c', roughness: 0.6, side: THREE.DoubleSide });
  const lashMat = new THREE.MeshStandardMaterial({ color: '#17110d', roughness: 0.7 });
  const eyeOff = man.eyeOffset;
  for (const side of ['L', 'R']) {
    const eb = byName['eye.' + side];
    if (!eb) continue;
    const o = eyeOff[side];
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(o[0], o[1], o[2]);
    eb.add(eyeGroup);

    const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), sclera);
    eyeGroup.add(ball);

    const irisMat = new THREE.MeshPhysicalMaterial({
      map: irisTexture(THREE, new URL(`iris_${side}.jpg`, base).href),
      roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.04,
    });
    const iris = new THREE.Mesh(new THREE.CircleGeometry(E.irisRadius, 48), irisMat);
    iris.position.set(0, 0, r * 0.99 + 0.0005);
    eyeGroup.add(iris);

    // Glossy cornea: a faint clear dome over the iris.
    const cornea = new THREE.Mesh(
      new THREE.SphereGeometry(r * 1.03, 32, 12, 0, Math.PI * 2, 0, 0.5),
      new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.12, depthWrite: false })
    );
    cornea.rotation.x = Math.PI / 2;
    eyeGroup.add(cornea);

    // Upper lid: a skin cap whose rim sits about 30 degrees above the eye centre; rotating it by about 1.05 rad closes the eye.
    const lidGroup = new THREE.Group();
    eyeGroup.add(lidGroup);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(r * 1.06, 32, 14, 0, Math.PI * 2, 0, 1.05), lidMat);
    lidGroup.add(lid);

    // Lashes along the upper rim (drawn, not an asset): a thin arc plus short dark strands pointing up and out.
    const R = r * 1.08;
    const arc = [];
    for (let i = 0; i <= 12; i++) {
      const a = -0.95 + (1.9 * i) / 12;
      arc.push(new THREE.Vector3(R * Math.sin(1.0) * Math.sin(a), R * Math.cos(1.0), R * Math.sin(1.0) * Math.cos(a)));
    }
    const curve = new THREE.CatmullRomCurve3(arc);
    lidGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, r * 0.05, 6, false), lashMat));
    for (let i = 0; i <= 10; i++) {
      const a = -0.85 + (1.7 * i) / 10;
      const pos = new THREE.Vector3(R * Math.sin(1.0) * Math.sin(a), R * Math.cos(1.0), R * Math.sin(1.0) * Math.cos(a));
      const dir = pos.clone().normalize().add(new THREE.Vector3(0, 0.55, 0)).normalize();
      const len = r * (0.32 + 0.1 * Math.cos(a * 1.5));
      const strand = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.012, r * 0.04, len, 5), lashMat);
      strand.position.copy(pos).addScaledVector(dir, len * 0.5);
      strand.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      lidGroup.add(strand);
    }
    eyes.push({ lid: lidGroup, side });
  }

  const setPose = (name) => {
    const pose = POSES[name] || POSES.relaxed;
    group.userData.pose = name;
    for (const n of Object.keys(pose)) {
      const b = byName[n];
      if (b) b.quaternion.setFromEuler(new THREE.Euler(...mirrorRot(pose[n]), 'XYZ'));
    }
  };
  group.userData.setPose = setPose;
  setPose(params.pose || 'relaxed');

  const headBone = byName.head;
  const neckBone = byName.neck01;
  group.userData.update = (t) => {
    // Breathing and weight shift on the spine and pelvis.
    const br = Math.sin(t * 1.6);
    if (byName.spine03) byName.spine03.rotation.x = 0.012 * br;
    if (byName.spine01) byName.spine01.rotation.x = 0.006 * br;
    if (byName.pelvis) byName.pelvis.rotation.z = 0.01 * Math.sin(t * 0.45);
    // Head looks toward the look-at point (small angles).
    const la = params.lookAt || [0.4, 1.66, 2.6];
    const yaw = Math.max(-0.6, Math.min(0.6, Math.atan2(la[0], la[2]) * 0.5));
    const pitch = Math.max(-0.3, Math.min(0.3, Math.atan2(la[1] - 1.66, la[2]) * 0.4));
    if (neckBone) neckBone.rotation.set(pitch * 0.4, yaw * 0.4, 0);
    if (headBone) headBone.rotation.set(pitch * 0.6 + 0.02 * Math.sin(t * 0.3), yaw * 0.6, 0);
    // Blink about every 3.5 s, about 0.15 s long.
    const ph = (t % 3.5) / 3.5;
    const closed = ph > 0.955 && ph < 0.995;
    for (const e of eyes) {
      const target = closed ? 1.05 : 0.0;
      e.lid.rotation.x += (target - e.lid.rotation.x) * 0.5;
    }
  };
  return group;
}
