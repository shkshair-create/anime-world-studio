// Ryu: original sports car "Tora GT" (fictional shape, no real brand). Original code, MIT.
// Imports nothing: THREE is passed in.

export const meta = {
  id: 'ryu-sports-car-01',
  name: 'Tora GT, sports car',
  role: 'Vehicles',
  agent: 'Ryu',
  batch: 1,
  view: '3d',
  tags: ['vehicle', 'car', 'clearcoat', 'glass', 'wheels', 'lights'],
  original: true,
  license: 'MIT',
  description: 'A fictional two-seat sports car with a clear-coated body, tinted glass cabin, five-spoke rims, and lit headlights and tail lights. Shape and name are original.',
  materials: ['MeshPhysicalMaterial (clearcoat paint)', 'MeshPhysicalMaterial (tinted glass)', 'MeshPhysicalMaterial (rims)', 'MeshStandardMaterial (tyres, lights)'],
  sources: [],
  fonts: [],
  params: {
    paint: '#d7263d', glass: '#1b2a3a', rim: '#c9d1db', clearcoat: 1, paintRoughness: 0.32,
  },
  camera: { pos: [4.4, 1.9, 5.6], target: [0, 0.6, 0] },
};

function extrudeAlongLength(THREE, points, width, bevel) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  shape.splineThru(points.slice(1).map(([x, y]) => new THREE.Vector2(x, y)));
  shape.closePath();
  const depth = width;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 5,
    curveSegments: 28,
    steps: 1,
  });
  geo.translate(0, 0, -depth / 2);
  geo.rotateY(-Math.PI / 2); // shape x (length) becomes world z, width becomes world x
  geo.computeVertexNormals();
  return geo;
}

export function build(THREE, params = {}) {
  const P = { ...meta.params, ...params };
  const g = new THREE.Group();
  g.name = 'tora-gt';

  const paint = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(P.paint), metalness: 0.35, roughness: P.paintRoughness,
    clearcoat: P.clearcoat, clearcoatRoughness: 0.04,
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(P.glass), roughness: 0.05, metalness: 0, transparent: true, opacity: 0.6,
    clearcoat: 1, clearcoatRoughness: 0.02,
  });
  const rim = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(P.rim), metalness: 1, roughness: 0.22 });
  const tyre = new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.85 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x15161c, roughness: 0.6 });
  const headLight = new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xfff1c2, emissiveIntensity: 2.2 });
  const tailLight = new THREE.MeshStandardMaterial({ color: 0xff2a3d, emissive: 0xff2a3d, emissiveIntensity: 1.6 });

  // body: side profile extruded across the width, with a rounded bevel
  const bodyProfile = [
    [-2.2, 0.42], [-2.15, 0.62], [-1.9, 0.74], [-1.1, 0.82], [-0.2, 0.86], [0.6, 0.84],
    [1.2, 0.74], [1.9, 0.58], [2.22, 0.46], [2.25, 0.4], [2.0, 0.36], [-1.9, 0.36], [-2.18, 0.36],
  ];
  const body = new THREE.Mesh(extrudeAlongLength(THREE, bodyProfile, 1.7, 0.12), paint);
  body.name = 'body';
  g.add(body);

  // glass cabin
  const cabinProfile = [[-1.05, 0.8], [-0.55, 1.2], [0.35, 1.22], [0.95, 0.82], [-1.05, 0.8]];
  const cabin = new THREE.Mesh(extrudeAlongLength(THREE, cabinProfile, 1.3, 0.0), glass);
  cabin.name = 'cabin';
  g.add(cabin);

  // grille and light units
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.05), trim);
  grille.position.set(0, 0.5, 2.22);
  g.add(grille);
  for (const s of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.06), headLight);
    hl.position.set(s * 0.6, 0.62, 2.2);
    g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.06), tailLight);
    tl.position.set(s * 0.6, 0.62, -2.2);
    g.add(tl);
  }

  // wheels: tyre, lathe rim and five spokes, axis along x
  const rimProfile = [
    [0.0, -0.14], [0.18, -0.14], [0.2, -0.12], [0.2, 0.12], [0.18, 0.14], [0.0, 0.14],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const rimGeo = new THREE.LatheGeometry(rimProfile, 40);
  rimGeo.rotateZ(Math.PI / 2);
  const tyreGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.28, 48);
  tyreGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.05, 0.19, 0.04);
  for (const [x, z] of [[-0.92, 1.42], [0.92, 1.42], [-0.92, -1.4], [0.92, -1.4]]) {
    const wheel = new THREE.Group();
    wheel.position.set(x, 0.33, z);
    wheel.name = 'wheel';
    const t = new THREE.Mesh(tyreGeo, tyre);
    wheel.add(t);
    const r = new THREE.Mesh(rimGeo, rim);
    r.position.x = Math.sign(x) * 0.02;
    wheel.add(r);
    for (let k = 0; k < 5; k++) {
      const spoke = new THREE.Mesh(spokeGeo, rim);
      const a = (k / 5) * Math.PI * 2;
      spoke.position.set(Math.sign(x) * 0.12, Math.cos(a) * 0.1, Math.sin(a) * 0.1);
      spoke.rotation.x = -a;
      wheel.add(spoke);
    }
    g.add(wheel);
  }

  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
