// Mei: material library of eight PBR and toon materials on a sphere grid.
// Original code, MIT. Imports nothing: THREE is passed in.

export const meta = {
  id: 'mei-material-library-01',
  name: 'Material library: eight surfaces',
  role: 'Materials',
  agent: 'Mei',
  batch: 1,
  view: '3d',
  tags: ['materials', 'pbr', 'toon', 'metal', 'glass', 'fabric', 'emissive'],
  original: true,
  license: 'MIT',
  description: 'Eight test spheres showing brushed metal, chrome, glass, car paint, velvet fabric, a toon skin, a neon glow and a cel-shaded gold. Use it to check how a surface reacts to light.',
  materials: [
    'Brushed steel (Physical, anisotropy)',
    'Chrome (Standard, metalness 1)',
    'Glass (Physical, transmission)',
    'Car paint (Physical, clearcoat)',
    'Velvet (Physical, sheen)',
    'Skin (Toon, 3-step ramp)',
    'Neon (Standard, emissive)',
    'Cel gold (Toon, 4-step ramp)',
  ],
  sources: [],
  fonts: [],
  params: { glowColor: '#33ffd6', accentColor: '#e6b84a', seed: 5 },
  camera: { pos: [0, 1.5, 6.4], target: [0, 0.6, 0] },
};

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

export function createMaterials(THREE, params = {}) {
  const P = { ...meta.params, ...params };
  const grad3 = toonGradient(THREE, 3);
  const grad4 = toonGradient(THREE, 4);
  return [
    { name: meta.materials[0], material: new THREE.MeshPhysicalMaterial({ color: '#b8c2cc', metalness: 1, roughness: 0.35, anisotropy: 0.8 }) },
    { name: meta.materials[1], material: new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 1, roughness: 0.06 }) },
    { name: meta.materials[2], material: new THREE.MeshPhysicalMaterial({ color: '#dff6ff', metalness: 0, roughness: 0.02, transmission: 1, thickness: 0.6, ior: 1.5 }) },
    { name: meta.materials[3], material: new THREE.MeshPhysicalMaterial({ color: '#1d6fa3', metalness: 0.6, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04 }) },
    { name: meta.materials[4], material: new THREE.MeshPhysicalMaterial({ color: '#6b2d5c', roughness: 0.9, sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ff9ccc') }) },
    { name: meta.materials[5], material: new THREE.MeshToonMaterial({ color: '#f3c6a4', gradientMap: grad3 }) },
    { name: meta.materials[6], material: new THREE.MeshStandardMaterial({ color: '#101418', emissive: new THREE.Color(P.glowColor), emissiveIntensity: 2.5, roughness: 0.4 }) },
    { name: meta.materials[7], material: new THREE.MeshToonMaterial({ color: new THREE.Color(P.accentColor), gradientMap: grad4 }) },
  ];
}

export function build(THREE, params = {}) {
  const group = new THREE.Group();
  group.name = 'mei-materials';
  const geo = new THREE.SphereGeometry(0.5, 64, 48);
  const list = createMaterials(THREE, params);
  list.forEach((entry, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const m = new THREE.Mesh(geo, entry.material);
    m.position.set((col - 1.5) * 1.35, 1.25 - row * 1.35, 0);
    m.name = entry.name;
    m.userData.materialName = entry.name;
    group.add(m);
  });
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 0.18, 3.4),
    new THREE.MeshStandardMaterial({ color: 0xe6e1ee, roughness: 0.7 }),
  );
  plinth.position.set(0, -0.1, 0.2);
  group.add(plinth);
  group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return group;
}
