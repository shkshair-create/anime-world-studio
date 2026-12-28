// Sora: lighting presets, soft shadows, reflective floor and camera looks.
// Original code, MIT. This file imports nothing: THREE and Reflector are passed in.

export const PRESET_IDS = ['golden-hour', 'neon-night', 'overcast'];

const PRESETS = {
  'golden-hour': {
    label: 'Golden hour',
    skyTop: 0x4a5fa8, skyMid: 0xffb27a, skyBottom: 0xff7a59,
    fog: 0xf0a77e, fogDensity: 0.011,
    hemi: { sky: 0xffd9b0, ground: 0x3a2a4a, intensity: 0.8 },
    sun: { color: 0xffc38a, intensity: 2.9, pos: [-14, 6, 9], radius: 4, size: 14 },
    lights: [],
    env: 0.9, exposure: 1.05, bloom: 0.3, ground: 0x6b5a52,
  },
  'neon-night': {
    label: 'Neon night',
    skyTop: 0x02010a, skyMid: 0x1a0b2e, skyBottom: 0x0b0418,
    fog: 0x0a0418, fogDensity: 0.02,
    hemi: { sky: 0x3a1d52, ground: 0x000000, intensity: 0.3 },
    sun: null,
    lights: [
      { color: 0xff3ca6, intensity: 70, pos: [-6, 3.2, 5], distance: 28 },
      { color: 0x37e6ff, intensity: 70, pos: [7, 3.2, -4], distance: 28 },
    ],
    env: 0.35, exposure: 1.1, bloom: 0.75, ground: 0x0d0a18,
  },
  overcast: {
    label: 'Overcast',
    skyTop: 0xc8d3de, skyMid: 0xdfe6ee, skyBottom: 0xa9b4c0,
    fog: 0xc9d2db, fogDensity: 0.008,
    hemi: { sky: 0xffffff, ground: 0x7c8691, intensity: 1.1 },
    sun: { color: 0xffffff, intensity: 0.9, pos: [4, 22, 6], radius: 16, size: 20 },
    lights: [],
    env: 1.0, exposure: 1.0, bloom: 0.2, ground: 0x8d969f,
  },
};

function clearStage(scene) {
  const stage = scene.userData.stage;
  if (stage) {
    for (const o of stage.objects) {
      scene.remove(o);
      o.traverse((c) => {
        if (c.geometry) c.geometry.dispose();
        if (c.material && c.material.dispose) c.material.dispose();
      });
      if (o.dispose) o.dispose();
    }
    for (const d of stage.disposers) d();
  }
  scene.userData.stage = null;
  scene.fog = null;
  scene.environment = null;
}

// Sets up sky, fog, environment light, sun or neon lights, a mirror-like floor and soft shadows.
// opts: { renderer, Reflector }. Without a renderer the environment step is skipped.
export function applyPreset(THREE, scene, name, opts = {}) {
  const p = PRESETS[name] || PRESETS['golden-hour'];
  clearStage(scene);
  const stage = { objects: [], disposers: [] };
  const add = (o) => { scene.add(o); stage.objects.push(o); return o; };

  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      top: { value: new THREE.Color(p.skyTop) },
      mid: { value: new THREE.Color(p.skyMid) },
      bottom: { value: new THREE.Color(p.skyBottom) },
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; varying vec3 vDir;
      void main(){
        float h = vDir.y;
        vec3 c = h > 0.0 ? mix(mid, top, smoothstep(0.0, 0.6, h)) : mix(mid, bottom, smoothstep(0.0, 0.2, -h));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 16), skyMat);
  dome.frustumCulled = false;
  dome.renderOrder = -1;
  add(dome);

  scene.fog = new THREE.FogExp2(p.fog, p.fogDensity);

  if (opts.renderer) {
    const pmrem = new THREE.PMREMGenerator(opts.renderer);
    const envScene = new THREE.Scene();
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), skyMat));
    const rt = pmrem.fromScene(envScene, 0.02);
    scene.environment = rt.texture;
    scene.environmentIntensity = p.env;
    stage.disposers.push(() => { rt.dispose(); pmrem.dispose(); });
  }

  add(new THREE.HemisphereLight(p.hemi.sky, p.hemi.ground, p.hemi.intensity));

  if (p.sun) {
    const s = new THREE.DirectionalLight(p.sun.color, p.sun.intensity);
    s.position.set(...p.sun.pos);
    s.castShadow = true;
    s.shadow.mapSize.set(2048, 2048);
    const h = p.sun.size;
    Object.assign(s.shadow.camera, { left: -h, right: h, top: h, bottom: -h, near: 1, far: 90 });
    s.shadow.camera.updateProjectionMatrix();
    s.shadow.radius = p.sun.radius;
    s.shadow.bias = -0.0004;
    s.shadow.normalBias = 0.02;
    s.target.position.set(0, 0.5, 0);
    add(s);
    add(s.target);
  }

  for (const l of p.lights) {
    const pl = new THREE.PointLight(l.color, l.intensity, l.distance, 2);
    pl.position.set(...l.pos);
    add(pl);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), new THREE.MeshBasicMaterial({ color: l.color }));
    bulb.position.copy(pl.position);
    add(bulb);
  }

  if (opts.Reflector) {
    const geo = new THREE.PlaneGeometry(60, 60);
    const floor = new opts.Reflector(geo, { textureWidth: 1024, textureHeight: 1024, color: p.ground, clipBias: 0.003 });
    floor.rotation.x = -Math.PI / 2;
    add(floor);
    const shade = new THREE.Mesh(geo, new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.35 }));
    shade.rotation.x = -Math.PI / 2;
    shade.position.y = 0.003;
    shade.receiveShadow = true;
    add(shade);
  }

  scene.userData.stage = stage;
  return { label: p.label, exposure: p.exposure, bloom: p.bloom };
}

export const meta = {
  id: 'sora-lighting-presets-01',
  name: 'Lighting presets: golden hour, neon night, overcast',
  role: 'Lighting',
  agent: 'Sora',
  batch: 1,
  view: '3d',
  tags: ['lighting', 'shadows', 'reflections', 'sky', 'camera looks'],
  original: true,
  license: 'MIT',
  description: 'A small stage with a chrome ball, a satin knot and blocks, shown under three original lighting presets. Each preset has its own sky, fog, soft shadows and a mirror-like floor.',
  materials: ['Standard', 'Physical', 'Shader sky dome', 'Reflective floor'],
  sources: [],
  fonts: [],
  presets: PRESET_IDS,
  params: { accent: '#ff7fa8' },
  camera: { pos: [6.2, 3.4, 6.6], target: [0, 1.0, 0] },
};

export function build(THREE, params = {}) {
  const P = { ...meta.params, ...params };
  const g = new THREE.Group();
  g.name = 'sora-lighting-showcase';

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(2.4, 2.5, 0.3, 72),
    new THREE.MeshStandardMaterial({ color: 0xe9e4f2, roughness: 0.55 }),
  );
  base.position.y = 0.15;
  g.add(base);

  const chrome = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 64, 48),
    new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.06 }),
  );
  chrome.position.set(-1.15, 0.9, 0.25);
  g.add(chrome);

  const knot = new THREE.Mesh(
    new THREE.TorusKnotGeometry(0.42, 0.15, 220, 28),
    new THREE.MeshPhysicalMaterial({ color: new THREE.Color(P.accent), metalness: 0.1, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.12 }),
  );
  knot.position.set(0.25, 1.0, -0.4);
  g.add(knot);

  const prism = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 1.4, 0.7),
    new THREE.MeshStandardMaterial({ color: 0x58e1ff, roughness: 0.25, metalness: 0.0 }),
  );
  prism.position.set(1.25, 0.85, 0.55);
  prism.rotation.y = 0.5;
  g.add(prism);

  const cube = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.5, 0.5),
    new THREE.MeshStandardMaterial({ color: 0xf6f0e6, roughness: 0.7 }),
  );
  cube.position.set(-0.2, 0.55, 1.2);
  cube.rotation.set(0.2, 0.6, 0);
  g.add(cube);

  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
