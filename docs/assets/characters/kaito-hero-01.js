// Kaito: original hero character, stylised toon shading with an inverted-hull outline.
// Original code, MIT. Imports nothing: THREE is passed in.

export const meta = {
  id: 'kaito-hero-01',
  name: 'Kaito, hero character',
  role: 'Characters',
  agent: 'Kaito',
  batch: 1,
  view: '3d',
  tags: ['character', 'toon', 'outline', 'hair', 'hero'],
  original: true,
  license: 'MIT',
  description: 'An original young hero with layered hair strands, a simple face, a jacket and trousers. Shaded with a 3-step toon ramp and an inked outline shell.',
  materials: ['MeshToonMaterial (3-step ramp)', 'Outline shell (inverted hull)', 'MeshBasicMaterial (eyes)'],
  sources: [],
  fonts: [],
  params: {
    skin: '#f2c7a5', hair: '#2b2e4f', jacket: '#3a4f8c', pants: '#262a3d', shoes: '#f0f0f0',
    steps: 3, outline: 0.016, seed: 3,
  },
  camera: { pos: [2.6, 1.9, 4.2], target: [0, 1.05, 0] },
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

function toonGradient(THREE, steps) {
  const data = new Uint8Array(steps);
  for (let i = 0; i < steps; i++) data[i] = Math.round(255 * (0.35 + 0.65 * (i / (steps - 1))));
  const tex = new THREE.DataTexture(data, steps, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function addOutline(THREE, mesh, thickness, color) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uThick: { value: thickness }, uColor: { value: new THREE.Color(color) } },
    vertexShader: 'uniform float uThick; void main(){ vec3 p = position + normal * uThick; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'uniform vec3 uColor;\nvoid main(){\n  gl_FragColor = vec4(uColor, 1.0);\n  #include <colorspace_fragment>\n}',
    side: THREE.BackSide,
  });
  mat.userData.outline = true;
  const shell = new THREE.Mesh(mesh.geometry, mat);
  shell.raycast = () => {};
  mesh.add(shell);
}

function taper(t) {
  return 1 - 0.9 * Math.pow(t, 0.8);
}

export function build(THREE, params = {}) {
  const P = { ...meta.params, ...params };
  const rnd = mulberry32(P.seed);
  const steps = Math.min(4, Math.max(2, Math.round(P.steps)));
  const grad = toonGradient(THREE, steps);
  const toon = (hex) => new THREE.MeshToonMaterial({ color: new THREE.Color(hex), gradientMap: grad });
  const mats = {
    skin: toon(P.skin), hair: toon(P.hair), jacket: toon(P.jacket), pants: toon(P.pants), shoes: toon(P.shoes),
  };
  const hairStrand = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: grad });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#16162a' });
  const glintMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const mouthMat = new THREE.MeshBasicMaterial({ color: '#9b3b4f' });

  const g = new THREE.Group();
  g.name = 'kaito';
  const outlined = [];
  const part = (geo, mat, x, y, z, name, rot, outline = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    m.name = name;
    g.add(m);
    if (outline) outlined.push(m);
    return m;
  };

  // torso and hips (jacket, trousers)
  const torsoPts = [[0.001, 0], [0.2, 0.0], [0.27, 0.12], [0.285, 0.3], [0.255, 0.46], [0.215, 0.6], [0.16, 0.7], [0.095, 0.77], [0.001, 0.8]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  part(new THREE.LatheGeometry(torsoPts, 40), mats.jacket, 0, 0.95, 0, 'torso');
  part(new THREE.CylinderGeometry(0.26, 0.2, 0.2, 32), mats.pants, 0, 0.9, 0, 'hips');
  part(new THREE.TorusGeometry(0.12, 0.035, 14, 36), mats.jacket, 0, 1.74, 0, 'collar', [Math.PI / 2, 0, 0]);
  part(new THREE.CapsuleGeometry(0.09, 0.1, 6, 14), mats.skin, 0, 1.8, 0, 'neck');

  for (const s of [-1, 1]) {
    const side = s < 0 ? 'L' : 'R';
    part(new THREE.CapsuleGeometry(0.1, 0.62, 8, 16), mats.pants, s * 0.13, 0.5, 0, 'leg' + side);
    part(new THREE.BoxGeometry(0.2, 0.13, 0.36), mats.shoes, s * 0.13, 0.065, 0.06, 'shoe' + side);
    part(new THREE.CapsuleGeometry(0.085, 0.34, 8, 14), mats.jacket, s * 0.4, 1.42, 0, 'upperArm' + side, [0, 0, -s * 0.14]);
    part(new THREE.CapsuleGeometry(0.07, 0.36, 8, 14), mats.skin, s * 0.46, 1.1, 0.02, 'forearm' + side, [0, 0, -s * 0.12]);
    part(new THREE.SphereGeometry(0.085, 20, 16), mats.skin, s * 0.5, 0.9, 0.04, 'hand' + side);
    part(new THREE.SphereGeometry(0.05, 16, 12), mats.skin, s * 0.235, 1.97, 0, 'ear' + side);
  }

  // head, hair cap, face
  const head = part(new THREE.SphereGeometry(0.24, 48, 36), mats.skin, 0, 1.98, 0, 'head');
  head.scale.set(1, 1.08, 1);
  part(new THREE.SphereGeometry(0.255, 48, 28, 0, Math.PI * 2, 0, 1.0), mats.hair, 0, 2.02, -0.01, 'hairCap').scale.set(1.02, 1.08, 1.02);
  for (const s of [-1, 1]) {
    const eye = part(new THREE.SphereGeometry(0.05, 20, 16), eyeMat, s * 0.088, 1.99, 0.205, 'eye', null, false);
    eye.scale.set(0.9, 1.25, 0.35);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), glintMat);
    glint.position.set(0.012, 0.018, 0.012);
    eye.add(glint);
    part(new THREE.BoxGeometry(0.075, 0.018, 0.02), mats.hair, s * 0.088, 2.07, 0.218, 'brow', [0, 0, s * 0.12], false);
  }
  part(new THREE.BoxGeometry(0.05, 0.012, 0.012), mouthMat, 0, 1.915, 0.232, 'mouth', null, false);

  // hair strands: tapered tubes with a root-to-tip colour ramp
  const centre = new THREE.Vector3(0, 1.98, 0);
  const strandGeo = (curve, r0) => {
    const segs = 18;
    const radial = 6;
    const geo = new THREE.TubeGeometry(curve, segs, r0, radial, false);
    const pos = geo.attributes.position;
    const ring = radial + 1;
    const col = new Float32Array(pos.count * 3);
    const cen = new THREE.Vector3();
    const v = new THREE.Vector3();
    const c0 = new THREE.Color(P.hair);
    const c1 = new THREE.Color(P.hair).lerp(new THREE.Color('#ffffff'), 0.35);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const t = Math.min(Math.floor(i / ring) / segs, 1);
      curve.getPointAt(t, cen);
      v.fromBufferAttribute(pos, i).sub(cen).multiplyScalar(taper(t)).add(cen);
      pos.setXYZ(i, v.x, v.y, v.z);
      c.copy(c0).lerp(c1, t);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    return geo;
  };
  const addStrand = (curve, r0, name) => {
    const m = new THREE.Mesh(strandGeo(curve, r0), hairStrand);
    m.name = name;
    g.add(m);
    addOutline(THREE, m, 0.007, P.outlineColor || '#0b0c18');
    return m;
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // back and side hair falling to the shoulders
  for (let i = 0; i < 22; i++) {
    const az = Math.PI * 0.45 + (i / 21) * Math.PI * 1.1;
    const phi = 0.95 + rnd() * 0.5;
    const root = V(Math.sin(phi) * Math.sin(az), Math.cos(phi), Math.sin(phi) * Math.cos(az)).multiplyScalar(0.25).add(centre);
    const n = root.clone().sub(centre).normalize();
    const p1 = root.clone().addScaledVector(n, 0.05).add(V(0, -0.12, 0));
    const p2 = root.clone().addScaledVector(n, 0.1).add(V(0, -0.36, 0));
    const p3 = root.clone().addScaledVector(n, 0.06).add(V(0, -0.62 - 0.2 * rnd(), 0));
    addStrand(new THREE.CatmullRomCurve3([root, p1, p2, p3]), 0.022 + 0.008 * rnd(), 'strand' + i);
  }
  // bangs from the forehead
  for (let i = 0; i < 7; i++) {
    const az = -0.5 + (i / 6) * 1.0;
    const phi = 0.55 + rnd() * 0.15;
    const root = V(Math.sin(phi) * Math.sin(az), Math.cos(phi), Math.sin(phi) * Math.cos(az)).multiplyScalar(0.25).add(centre);
    const n = root.clone().sub(centre).normalize();
    const p1 = root.clone().addScaledVector(n, 0.05).add(V(0, -0.06, 0.05));
    const p2 = root.clone().addScaledVector(n, 0.03).add(V(0, -0.12, 0.1));
    const p3 = root.clone().add(V(0, -0.16, 0.11));
    addStrand(new THREE.CatmullRomCurve3([root, p1, p2, p3]), 0.018 + 0.006 * rnd(), 'bang' + i);
  }
  // ponytail with a few strands
  for (let i = 0; i < 8; i++) {
    const ox = (rnd() - 0.5) * 0.03;
    const oz = (rnd() - 0.5) * 0.03;
    const pts = [
      V(0, 2.12, -0.2), V(0, 2.0, -0.36), V(0.02, 1.8, -0.46), V(0.0, 1.55, -0.44), V(0.0, 1.32, -0.38),
    ].map((p) => p.add(V(ox, 0, oz)));
    addStrand(new THREE.CatmullRomCurve3(pts), 0.03 + 0.006 * rnd(), 'tail' + i);
  }

  for (const m of outlined) addOutline(THREE, m, P.outline, P.outlineColor || '#0b0c18');

  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
