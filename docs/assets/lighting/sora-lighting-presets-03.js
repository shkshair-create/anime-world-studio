// Sora: lighting presets, batch 3. Fixes from batch 2: the floor is larger and fades into fog (no visible
// corner), the sky dome is larger so the horizon stays smooth, and the test set has a soft-shadow pillar and a
// hard-shadow pillar side by side under a sharp lamp, so the difference shows in one frame.
// Original code, MIT. This file imports nothing: THREE and Reflector are passed in.
// The viewer uses applyPreset for every piece. Batch 1 used sora-presets.js and batch 2 used sora-lighting-presets-02.js; both stay as they were.

export const PRESET_IDS = ['golden-hour', 'neon-night', 'overcast'];

// Each preset sets the sky colours, fog, light, exposure, bloom and the defaults for
// shadow softness (0 = sharp, 1 = very soft) and floor blur (0 = mirror, 1 = very blurred).
const PRESETS = {
  'golden-hour': {
    label: 'Golden hour',
    skyTop: 0x4a5fa8, skyMid: 0xffb27a, skyBottom: 0xff7a59,
    fog: 0xf0a77e, fogDensity: 0.011,
    hemi: { sky: 0xffd9b0, ground: 0x3a2a4a, intensity: 0.8 },
    sun: { color: 0xffc38a, intensity: 2.9, pos: [-14, 6, 9], size: 14 },
    lights: [],
    env: 0.9, exposure: 1.05, bloom: 0.3, ground: 0x6b5a52,
    softness: 0.45, floorBlur: 0.25, floorReflect: 0.4,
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
    env: 0.35, exposure: 1.1, bloom: 0.5, ground: 0x0d0a18,
    softness: 0.2, floorBlur: 0.1, floorReflect: 0.6,
  },
  overcast: {
    label: 'Overcast',
    skyTop: 0xc8d3de, skyMid: 0xdfe6ee, skyBottom: 0xa9b4c0,
    fog: 0xc9d2db, fogDensity: 0.008,
    hemi: { sky: 0xffffff, ground: 0x7c8691, intensity: 1.1 },
    sun: { color: 0xffffff, intensity: 0.9, pos: [4, 22, 6], size: 20 },
    lights: [],
    env: 1.0, exposure: 1.0, bloom: 0.15, ground: 0x8d969f,
    softness: 0.9, floorBlur: 0.6, floorReflect: 0.25,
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

// Floor reflection: samples the mirrored render several times, so rougher floors look blurrier.
// blur (0 to 1) sets the spread; reflect (0 to 1) sets how much of the mirror image shows.
const BlurReflectorShader = {
  name: 'SoraBlurReflector',
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    blur: { value: 0.0 },
    reflect: { value: 0.4 },
  },
  vertexShader: `
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    uniform float blur;
    uniform float reflect;
    varying vec4 vUv;
    void main() {
      vec2 uv = vUv.xy / vUv.w;
      vec2 o = vec2(blur * 0.006, blur * 0.006);
      vec3 acc = texture2D(tDiffuse, uv).rgb * 0.2;
      acc += texture2D(tDiffuse, uv + vec2(o.x, 0.0)).rgb * 0.1;
      acc += texture2D(tDiffuse, uv - vec2(o.x, 0.0)).rgb * 0.1;
      acc += texture2D(tDiffuse, uv + vec2(0.0, o.y)).rgb * 0.1;
      acc += texture2D(tDiffuse, uv - vec2(0.0, o.y)).rgb * 0.1;
      acc += texture2D(tDiffuse, uv + o).rgb * 0.1;
      acc += texture2D(tDiffuse, uv - o).rgb * 0.1;
      acc += texture2D(tDiffuse, uv + vec2(o.x, -o.y)).rgb * 0.1;
      acc += texture2D(tDiffuse, uv + vec2(-o.x, o.y)).rgb * 0.1;
      vec3 c = mix(color, acc, reflect);
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

// Sets up sky, fog, environment light, sun or neon lights, a floor with blurred reflections and soft shadows.
// opts: { renderer, Reflector, softness, floorBlur, floorReflect }. Each option, when given, overrides the preset.
export function applyPreset(THREE, scene, name, opts = {}) {
  const p = PRESETS[name] || PRESETS['golden-hour'];
  clearStage(scene);
  const stage = { objects: [], disposers: [] };
  const add = (o) => { scene.add(o); stage.objects.push(o); return o; };

  // One continuous sky function: no branch at the horizon, so there is no visible kink.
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
        float k = smoothstep(-0.35, 0.7, h);
        vec3 c = mix(bottom, top, k);
        c = mix(c, mid, exp(-h * h * 14.0));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(320, 48, 24), skyMat);
  dome.frustumCulled = false;
  dome.renderOrder = -1;
  add(dome);

  scene.fog = new THREE.FogExp2(p.fog, p.fogDensity);

  if (opts.renderer) {
    const pmrem = new THREE.PMREMGenerator(opts.renderer);
    const envScene = new THREE.Scene();
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), skyMat));
    const rt = pmrem.fromScene(envScene, 0.02);
    scene.environment = rt.texture;
    scene.environmentIntensity = p.env;
    stage.disposers.push(() => { rt.dispose(); pmrem.dispose(); });
  }

  add(new THREE.HemisphereLight(p.hemi.sky, p.hemi.ground, p.hemi.intensity));

  // Shadow softness: the shadow filter radius runs from 1 (sharp) to 12 (very soft).
  const softness = typeof opts.softness === 'number' ? opts.softness : p.softness;
  if (p.sun) {
    const s = new THREE.DirectionalLight(p.sun.color, p.sun.intensity);
    s.position.set(...p.sun.pos);
    s.castShadow = true;
    s.shadow.mapSize.set(2048, 2048);
    const h = p.sun.size;
    Object.assign(s.shadow.camera, { left: -h, right: h, top: h, bottom: -h, near: 1, far: 90 });
    s.shadow.camera.updateProjectionMatrix();
    s.shadow.radius = 1 + 11 * Math.min(1, Math.max(0, softness));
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
    const geo = new THREE.PlaneGeometry(300, 300);
    const shader = {
      ...BlurReflectorShader,
      uniforms: THREE.UniformsUtils.clone(BlurReflectorShader.uniforms),
    };
    const blur = Math.min(1, Math.max(0, typeof opts.floorBlur === 'number' ? opts.floorBlur : p.floorBlur));
    const reflect = Math.min(1, Math.max(0, typeof opts.floorReflect === 'number' ? opts.floorReflect : p.floorReflect));
    shader.uniforms.blur.value = blur;
    shader.uniforms.reflect.value = reflect;
    const floor = new opts.Reflector(geo, { textureWidth: 1024, textureHeight: 1024, color: p.ground, clipBias: 0.003, shader });
    floor.rotation.x = -Math.PI / 2;
    add(floor);
    const shade = new THREE.Mesh(geo, new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.35 }));
    shade.rotation.x = -Math.PI / 2;
    shade.position.y = 0.003;
    shade.receiveShadow = true;
    add(shade);
  }

  scene.userData.stage = stage;
  return { label: p.label, exposure: p.exposure, bloom: p.bloom, softness, floorBlur: p.floorBlur };
}

export const meta = {
  id: 'sora-lighting-presets-03',
  name: 'Lighting test set: smooth horizon, soft vs hard shadow',
  role: 'Lighting',
  agent: 'Sora',
  batch: 3,
  view: '3d',
  tags: ['lighting', 'shadows', 'soft vs hard', 'reflections', 'sky', 'roughness test', 'camera looks'],
  original: true,
  license: 'MIT',
  description: 'Batch 3 test stage: a row of spheres from mirror-smooth to fully rough, a chrome ball, a gold ring, a satin knot, a matte cube, a cyan prism and a grey card, under three original lighting presets. The floor is larger and fades into fog, so there is no corner. A soft-shadow pillar and a hard-shadow pillar sit side by side.',
  materials: ['Standard (roughness ladder)', 'Physical (satin knot, sheen)', 'Shader sky dome (continuous, no horizon kink)', 'Blurred mirror floor'],
  sources: [],
  fonts: [],
  pbr: {
    maps: {},
  },
  presets: PRESET_IDS,
  params: { accent: '#ff7fa8', shadowSoftness: 0.45, floorBlur: 0.25, floorReflect: 0.4 },
  camera: { pos: [6.2, 3.4, 6.6], target: [0, 1.0, 0] },
};

export function build(THREE, params = {}) {
  const P = { ...meta.params, ...params };
  const g = new THREE.Group();
  g.name = 'sora-lighting-test-set-03';
  g.userData.label = 'Mode: hero (desktop). Phone shows the same scene; the shadow map is not reduced yet.';

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.7, 0.3, 80),
    new THREE.MeshStandardMaterial({ color: 0xe9e4f2, roughness: 0.55 }),
  );
  base.position.y = 0.15;
  g.add(base);

  // Roughness ladder: five spheres from mirror (0) to fully rough (1), all dielectric.
  for (let i = 0; i < 5; i++) {
    const r = i / 4;
    const s = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 48, 32),
      new THREE.MeshStandardMaterial({ name: 'roughness ladder spheres', color: new THREE.Color(P.accent), roughness: r, metalness: 0 }),
    );
    s.position.set(-1.9 + i * 0.5, 0.42, 1.55);
    g.add(s);
  }

  // Chrome ball (metal, smooth) and gold ring (metal, a little rough).
  const chrome = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 64, 48),
    new THREE.MeshStandardMaterial({ name: 'chrome ball metal', color: 0xffffff, metalness: 1, roughness: 0.06 }),
  );
  chrome.position.set(-1.15, 0.9, 0.1);
  g.add(chrome);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.09, 36, 96),
    new THREE.MeshStandardMaterial({ name: 'gold ring metal', color: 0xd9a441, metalness: 1, roughness: 0.22 }),
  );
  ring.position.set(-1.0, 0.56, -1.05);
  ring.rotation.x = Math.PI / 2.4;
  g.add(ring);

  // Satin knot (Physical, sheen and clear coat).
  const knot = new THREE.Mesh(
    new THREE.TorusKnotGeometry(0.4, 0.14, 220, 28),
    new THREE.MeshPhysicalMaterial({ name: 'satin knot', color: 0xd66a8a, metalness: 0.0, roughness: 0.38, sheen: 0.6, sheenColor: new THREE.Color(0xffd6e4), sheenRoughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.14 }),
  );
  knot.position.set(0.5, 1.0, -0.5);
  g.add(knot);

  // Matte cube and cyan prism (dielectric, two roughness levels).
  const cube = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.5, 0.5),
    new THREE.MeshStandardMaterial({ color: 0xf6f0e6, roughness: 0.9 }),
  );
  cube.position.set(-0.2, 0.55, 1.2);
  cube.rotation.set(0.2, 0.6, 0);
  g.add(cube);
  const prism = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 1.4, 0.7),
    new THREE.MeshStandardMaterial({ color: 0x58e1ff, roughness: 0.25, metalness: 0.0 }),
  );
  prism.position.set(1.45, 0.85, 0.5);
  prism.rotation.y = 0.5;
  g.add(prism);

  // Neutral grey card (18 percent) to judge exposure.
  const card = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x777777, roughness: 0.8 }),
  );
  card.rotation.x = -Math.PI / 2;
  card.position.set(1.9, 0.31, -1.2);
  g.add(card);

  // Soft vs hard: two pillars side by side. The sun (set by the preset) gives the soft shadow, because its
  // shadow radius follows the softness control. A sharp lamp gives the hard shadow on the right.
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xdfe3ea, roughness: 0.5 });
  const softPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.5, 40), pillarMat);
  softPillar.position.set(-3.1, 0.75, -2.2);
  g.add(softPillar);
  const hardPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.5, 40), pillarMat);
  hardPillar.position.set(3.0, 0.75, -2.4);
  g.add(hardPillar);
  const lamp = new THREE.SpotLight(0xffffff, 9, 0, 0.42, 0.08, 2);
  lamp.position.set(4.6, 4.4, -4.6);
  lamp.target.position.set(3.0, 0, -2.4);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.radius = 1;
  lamp.shadow.bias = -0.0005;
  lamp.name = 'hard shadow lamp';
  g.add(lamp);
  g.add(lamp.target);
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  lampBulb.position.copy(lamp.position);
  g.add(lampBulb);

  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
