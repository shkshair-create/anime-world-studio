// Man, full body with smooth skin colour, closed clothes, drawn hair and brows, and drawn eyes, batch 13 (rebuild). Original code, MIT. Imports nothing: THREE is passed in.
// The body is the MakeHuman base mesh (CC0) with its young male macro target, scaled to 1.80 m, with the MakeHuman skeleton and skin weights (CC0).
// The skin colour is one colour per vertex, taken from a reference close-up photo on the face and blended to a neutral skin colour elsewhere. No UV atlas is used for colour, so there are no island seams.
// Jacket, trousers and sneakers are closed shells made from the body surface with thickness. Hair and eyebrows are strands grown from the body. All of this is generated in code, not taken from another pack.
// No AGPL file is used (see docs/ASSET-LICENSES.md and docs/assets/models/man-13/LICENSE.txt).
// Eyes: a sclera sphere with faint veins, a procedural iris (radial fibres, limbal ring, pupil) on a spherical cap, a clearcoat cornea, a skin lid cap that blinks, and a thin lash line.
// The binary parts, colour files, skeleton and manifest live in docs/assets/models/man-13/ and are loaded by preload().

export const meta = {
  id: 'man-photoreal-fullbody-13',
  name: 'Man, full body with smooth skin, closed clothes and drawn eyes (batch 13)',
  role: 'Characters',
  agent: 'Mei',
  batch: 13,
  view: '3d',
  tags: ['character', 'realistic', 'human', 'head', 'face', 'rig', 'hair', 'clothes', 'eyes', 'poses', 'makehuman'],
  original: false,
  license: 'CC0 1.0 (MakeHuman base body, see docs/ASSET-LICENSES.md). Clothes, hair and brows are generated in this project.',
  description: 'A fictional adult man on the free MakeHuman base body (CC0). Skin colour is smooth per vertex from a reference photo. Clothes are closed shells: a navy jacket, blue trousers and white sneakers. Hair and brows are drawn strands. Eyes have a procedural iris, a clearcoat cornea and a blinking lid. Status: partial. The clothes are closed and the skin is smooth, but the face still reads as a 3D model, the eyes still look like balls on the face, and the trousers still read as a skirt from the front. Not realistic yet. Poses: relaxed. Idle: breathing, weight shift, blinking and a head that looks at the viewer.',
  materials: [
    'MeshPhysicalMaterial (skin: vertex colour, grain map, roughness map)',
    'MeshStandardMaterial (clothes: vertex colour, double sided)',
    'MeshStandardMaterial (hair and brows: vertex colour, strands)',
    'MeshPhysicalMaterial (eyes: sclera with veins, procedural iris, clearcoat cornea, lid cap)',
  ],
  sources: ['MakeHuman base mesh, macro target, skeleton and skin weights (CC0)', 'Clothes, hair and brows generated in this project from the body surface'],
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

// Loads the binary parts, their colour files, skeleton and manifest once. The viewer awaits this before build().
export async function preload(THREE) {
  if (data) return;
  const base = new URL(MODEL_DIR, import.meta.url);
  const man = await (await fetch(new URL('manifest.json', base))).json();
  const skel = await (await fetch(new URL('skeleton.json', base))).json();
  const parts = [];
  for (const p of man.parts) {
    const buf = await (await fetch(new URL(p.file, base))).arrayBuffer();
    const col = p.colours ? await (await fetch(new URL(p.colours, base))).arrayBuffer() : null;
    parts.push({ info: p, buf, col });
  }
  data = { man, skel, parts, base };
}

function partGeometry(THREE, p) {
  const { info, buf, col } = p;
  const N = info.vertices, T = info.triangles;
  const o1 = 0, o2 = N * 12, o3 = N * 24, o4 = N * 32, o5 = N * 40, o6 = N * 56;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf, o1, N * 3), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(buf, o2, N * 3), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(buf, o3, N * 2), 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(buf, o4, N * 4), 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(buf, o5, N * 4), 4));
  geo.setIndex(new THREE.BufferAttribute(new Uint32Array(buf, o6, T * 3), 1));
  if (col) geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col, 0, N * 3), 3));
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
  const vc = !!info.colours;
  const base = { color: '#ffffff', vertexColors: vc };
  if (info.kind === 'skin') {
    const opts = { ...base };
    if (info.texture) opts.map = loadTex(THREE, info.texture, false);
    if (info.roughness) opts.roughnessMap = loadTex(THREE, info.roughness, false);
    return new THREE.MeshPhysicalMaterial({
      ...opts, roughness: 1.0, metalness: 0,
      sheen: 0.25, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffd6c2'), clearcoat: 0.04, clearcoatRoughness: 0.5,
    });
  }
  if (info.kind === 'hair') {
    return new THREE.MeshStandardMaterial({ ...base, roughness: 0.55, side: THREE.DoubleSide });
  }
  if (info.kind === 'cloth') {
    return new THREE.MeshStandardMaterial({ ...base, roughness: 0.82, side: THREE.DoubleSide });
  }
  return new THREE.MeshStandardMaterial({ ...base, roughness: 0.8, side: THREE.DoubleSide });
}

// Procedural iris: a base colour from the reference photo, radial fibres, a collarette ring, a dark limbal ring and a pupil.
function irisTexture(THREE, rgb) {
  const S = 512, R = S / 2, cx = S / 2;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const [br, bg, bb] = rgb;
  const mix = (k, a = 1) => `rgba(${Math.min(255, Math.round(br * k))},${Math.min(255, Math.round(bg * k))},${Math.min(255, Math.round(bb * k))},${a})`;
  const grad = g.createRadialGradient(cx, cx, 0, cx, cx, R);
  grad.addColorStop(0, mix(1.7));
  grad.addColorStop(0.5, mix(1.0));
  grad.addColorStop(1, mix(0.55));
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) {
    const a = rnd() * Math.PI * 2;
    const r0 = R * (0.24 + rnd() * 0.08);
    const r1 = R * (0.86 + rnd() * 0.12);
    const bend = (rnd() - 0.5) * 0.12;
    g.strokeStyle = mix(0.5 + rnd() * 0.9, 0.22 + rnd() * 0.3);
    g.lineWidth = 1 + rnd() * 2.2;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * r0, cx + Math.sin(a) * r0);
    g.quadraticCurveTo(cx + Math.cos(a + bend) * (r0 + r1) / 2, cx + Math.sin(a + bend) * (r0 + r1) / 2, cx + Math.cos(a) * r1, cx + Math.sin(a) * r1);
    g.stroke();
  }
  g.strokeStyle = mix(1.4, 0.35);
  g.lineWidth = 10;
  g.beginPath(); g.arc(cx, cx, R * 0.5, 0, Math.PI * 2); g.stroke();
  const limb = g.createRadialGradient(cx, cx, R * 0.84, cx, cx, R);
  limb.addColorStop(0, 'rgba(20,13,9,0)');
  limb.addColorStop(0.85, 'rgba(20,13,9,0.85)');
  limb.addColorStop(1, 'rgba(12,8,6,1)');
  g.fillStyle = limb;
  g.beginPath(); g.arc(cx, cx, R, 0, Math.PI * 2); g.fill();
  const pup = g.createRadialGradient(cx, cx, 0, cx, cx, R * 0.44);
  pup.addColorStop(0, 'rgba(4,3,2,1)');
  pup.addColorStop(0.82, 'rgba(6,4,3,1)');
  pup.addColorStop(1, 'rgba(6,4,3,0)');
  g.fillStyle = pup;
  g.beginPath(); g.arc(cx, cx, R * 0.44, 0, Math.PI * 2); g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Sclera: off-white with a few faint red veins.
function scleraTexture(THREE, hex) {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = hex;
  g.fillRect(0, 0, S, S);
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 140; i++) {
    let x = rnd() * S, y = rnd() * S;
    const a = rnd() * Math.PI * 2;
    g.strokeStyle = `rgba(170,70,70,${0.05 + rnd() * 0.08})`;
    g.lineWidth = 0.5 + rnd() * 0.8;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      x += Math.cos(a + (rnd() - 0.5) * 1.2) * 14;
      y += Math.sin(a + (rnd() - 0.5) * 1.2) * 14;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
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

  const { skel, parts, man } = data;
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
  const sclera = new THREE.MeshPhysicalMaterial({
    map: scleraTexture(THREE, E.sclera), roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.12,
  });
  const lidMat = new THREE.MeshStandardMaterial({ color: '#d2a58c', roughness: 0.6, side: THREE.DoubleSide });
  const lashMat = new THREE.MeshStandardMaterial({ color: '#17110d', roughness: 0.7 });
  const eyeOff = man.eyeOffset;
  const irisRGB = E.irisColour || [49, 41, 40];
  const irisMap = irisTexture(THREE, irisRGB);
  const irisMat = new THREE.MeshPhysicalMaterial({ map: irisMap, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04 });
  for (const side of ['L', 'R']) {
    const eb = byName['eye.' + side];
    if (!eb) continue;
    const o = eyeOff[side];
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(o[0], o[1], o[2]);
    eb.add(eyeGroup);

    const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 24), sclera);
    eyeGroup.add(ball);

    // Iris: a spherical cap on the front of the eyeball, UVs projected from the cap so the iris pattern is radial.
    const capAngle = Math.asin(Math.min(0.95, E.irisRadius / r)) * 1.04;
    const cap = new THREE.SphereGeometry(r * 1.003, 48, 12, 0, Math.PI * 2, 0, capAngle);
    const pos = cap.attributes.position;
    const uv = cap.attributes.uv;
    const ir = E.irisRadius;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, 0.5 + pos.getX(i) / (2 * ir * 1.04), 0.5 + pos.getY(i) / (2 * ir * 1.04));
    }
    const iris = new THREE.Mesh(cap, irisMat);
    iris.rotation.x = Math.PI / 2;
    eyeGroup.add(iris);

    // Glossy cornea: a faint clear dome over the iris.
    const cornea = new THREE.Mesh(
      new THREE.SphereGeometry(r * 1.01, 32, 12, 0, Math.PI * 2, 0, capAngle * 1.1),
      new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.1, depthWrite: false })
    );
    cornea.rotation.x = Math.PI / 2;
    eyeGroup.add(cornea);

    // Upper lid: a skin cap whose rim sits about 30 degrees above the eye centre; rotating it by about 1.05 rad closes the eye.
    const lidGroup = new THREE.Group();
    eyeGroup.add(lidGroup);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(r * 1.06, 32, 14, 0, Math.PI * 2, 0, 1.05), lidMat);
    lidGroup.add(lid);

    // Thin lash line along the upper rim (drawn, not an asset).
    const R = r * 1.07;
    const arc = [];
    for (let i = 0; i <= 14; i++) {
      const a = -0.95 + (1.9 * i) / 14;
      arc.push(new THREE.Vector3(R * Math.sin(1.0) * Math.sin(a), R * Math.cos(1.0), R * Math.sin(1.0) * Math.cos(a)));
    }
    const curve = new THREE.CatmullRomCurve3(arc);
    lidGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 28, r * 0.022, 6, false), lashMat));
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
