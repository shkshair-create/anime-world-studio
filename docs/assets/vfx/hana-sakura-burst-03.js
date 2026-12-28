// Hana: sakura petals and exhaust smoke, batch 3. Original code, MIT. Imports nothing: THREE is passed in.
// Batch 3 fixes: wider, softer smoke that fades as it rises; the heat-haze band sits at the pipe exit of a
// car-sized stand-in body, so the smoke and haze come from a car-sized emitter. Haze is still an overlay, not refraction.
// Hero mode (desktop): 420 petals, 160 smoke puffs. Phone mode (lighter): 140 petals, 48 puffs.

export const meta = {
  id: 'hana-sakura-burst-03',
  name: 'Sakura petals, wide exhaust smoke and heat haze',
  role: 'VFX',
  agent: 'Hana',
  batch: 3,
  view: '3d',
  tags: ['vfx', 'particles', 'petals', 'smoke', 'heat haze', 'shader', 'bloom'],
  original: true,
  license: 'MIT',
  description: 'Batch 3 Hana. Petals spin and fade with distance. Exhaust smoke is wider and softer, fades as it rises, and comes from the rear of a car-sized stand-in body. A heat-haze shimmer sits at the pipe exit. The haze is a moving overlay, not real refraction. Hero mode on desktop, lighter mode on phones.',
  materials: ['ShaderMaterial (petal points, spin, depth fade, normal blending)', 'ShaderMaterial (smoke puffs, soft points)', 'ShaderMaterial (heat-haze shimmer plane)'],
  sources: [],
  fonts: [],
  pbr: {
    maps: {},
  },
  presets: ['golden-hour', 'overcast'],
  params: { petalA: '#ffc2d6', petalB: '#ff7fa8', smoke: '#cfd3dc', seed: 7, mode: 'hero' },
  camera: { pos: [3.6, 2.2, 4.4], target: [0, 1.4, 0] },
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

const PETAL_VS = `
attribute float aSize;
attribute float aPhase;
attribute float aSpin;
attribute vec3 aStart;
uniform float uTime;
uniform float uScale;
uniform float uFall;
uniform float uHeight;
uniform float uFadeNear;
uniform float uFadeFar;
varying float vAng;
varying float vA;
varying float vDepth;
varying vec3 vCol;
void main(){
  vec3 p = aStart;
  p.y = mod(p.y - uTime * uFall, uHeight);
  p.x += sin(uTime * 0.8 + aPhase) * 0.25;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float dist = max(0.5, -mv.z);
  gl_PointSize = clamp(aSize * uScale / dist, 2.0, 22.0);
  gl_Position = projectionMatrix * mv;
  vAng = aPhase + uTime * aSpin;
  vDepth = smoothstep(uFadeNear, uFadeNear + 1.5, dist) * (1.0 - smoothstep(uFadeFar - 3.0, uFadeFar, dist));
  vA = 0.92;
  vCol = color;
}`;
const PETAL_FS = `
varying float vAng;
varying float vA;
varying float vDepth;
varying vec3 vCol;
void main(){
  vec2 p = gl_PointCoord - 0.5;
  float c = cos(vAng); float s = sin(vAng);
  p = mat2(c, -s, s, c) * p;
  float d = length(p * vec2(1.0, 1.7));
  float shape = smoothstep(0.5, 0.36, d);
  float a = shape * vA * vDepth;
  if (a < 0.02) discard;
  gl_FragColor = vec4(vCol * 0.8, a);
}`;

const SMOKE_VS = `
attribute float aSize;
attribute float aPhase;
attribute vec3 aDrift;
uniform float uTime;
uniform float uScale;
uniform float uRate;
uniform vec3 uOrigin;
uniform float uHeight;
varying float vA;
void main(){
  float age = fract(uTime * uRate + aPhase);
  vec3 p = uOrigin + aDrift * age + vec3(sin(age * 6.0 + aPhase * 10.0) * 0.05 * age, age * uHeight, 0.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float dist = max(0.5, -mv.z);
  gl_PointSize = clamp(aSize * (0.3 + 1.2 * age) * uScale / dist, 1.0, 64.0);
  gl_Position = projectionMatrix * mv;
  vA = (1.0 - age) * (1.0 - age) * smoothstep(0.0, 0.08, age);
}`;
const SMOKE_FS = `
uniform vec3 uColor;
uniform float uOpacity;
varying float vA;
void main(){
  vec2 p = gl_PointCoord - 0.5;
  float a = exp(-dot(p, p) * 9.0) * vA * uOpacity;
  if (a < 0.003) discard;
  gl_FragColor = vec4(uColor, a);
}`;

const HAZE_VS = `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const HAZE_FS = `
uniform float uTime;
uniform float uOpacity;
varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main(){
  vec2 q = vUv * vec2(3.0, 5.0) + vec2(0.0, -uTime * 0.6);
  float shimmer = n(q) * 0.6 + n(q * 2.3 + 4.0) * 0.4;
  float edge = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x) * smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.6, vUv.y);
  float a = smoothstep(0.55, 0.9, shimmer) * edge * uOpacity;
  if (a < 0.003) discard;
  gl_FragColor = vec4(vec3(1.0), a);
}`;

export function build(THREE, params = {}) {
  const P = { ...meta.params, ...params };
  const rnd = mulberry32(P.seed);
  const phone = P.mode === 'phone' || (typeof globalThis.matchMedia === 'function' && globalThis.matchMedia('(max-width: 700px), (pointer: coarse)').matches);
  const petalN = phone ? 140 : 420;
  const puffN = phone ? 48 : 160;

  const g = new THREE.Group();
  g.name = 'hana-02';
  g.userData.label = phone
    ? 'Mode: phone (lighter). 140 petals, 48 smoke puffs, car-sized stand-in.'
    : 'Mode: hero (desktop). 420 petals, 160 smoke puffs, car-sized stand-in.';

  // Petals: positions are fixed at start, the shader moves them with time.
  const pos = new Float32Array(petalN * 3);
  const start = new Float32Array(petalN * 3);
  const size = new Float32Array(petalN);
  const phase = new Float32Array(petalN);
  const spin = new Float32Array(petalN);
  const col = new Float32Array(petalN * 3);
  const cA = new THREE.Color(P.petalA); const cB = new THREE.Color(P.petalB);
  const c = new THREE.Color();
  for (let i = 0; i < petalN; i++) {
    start[i * 3] = (rnd() - 0.5) * 6;
    start[i * 3 + 1] = rnd() * 4.2;
    start[i * 3 + 2] = (rnd() - 0.5) * 6;
    size[i] = 6 + rnd() * 10;
    phase[i] = rnd() * Math.PI * 2;
    spin[i] = (rnd() - 0.5) * 2.4;
    c.copy(cA).lerp(cB, rnd());
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  petalGeo.setAttribute('aStart', new THREE.BufferAttribute(start, 3));
  petalGeo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  petalGeo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  petalGeo.setAttribute('aSpin', new THREE.BufferAttribute(spin, 1));
  petalGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const petalMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uScale: { value: phone ? 160 : 220 }, uFall: { value: 0.072 },
      uHeight: { value: 4.2 }, uFadeNear: { value: 2.5 }, uFadeFar: { value: 14 },
    },
    vertexShader: PETAL_VS, fragmentShader: PETAL_FS,
    vertexColors: true, transparent: true, depthWrite: false,
  });
  const petals = new THREE.Points(petalGeo, petalMat);
  petals.name = 'petals';
  g.add(petals);

  // Exhaust: a chrome pipe stub at the origin, pointing back along -x, with smoke rising from it.
  const pipeMat = new THREE.MeshStandardMaterial({ name: 'chrome exhaust pipe', color: 0xdfe3ea, metalness: 1, roughness: 0.1 });
  // Car-sized stand-in body: its rear end is at the pipe, so the smoke comes from a car-sized emitter.
  const carMat = new THREE.MeshPhysicalMaterial({ name: 'stand-in car paint', color: 0x8a1f2c, metalness: 0.3, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.12 });
  const standIn = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.9, 1.7), carMat);
  standIn.position.set(-1.8, 0.55, 0);
  standIn.name = 'car-sized stand-in';
  g.add(standIn);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.3, phone ? 12 : 24), pipeMat);
  pipe.rotation.z = Math.PI / 2;
  pipe.position.set(0, 0.25, 0);
  pipe.name = 'exhaustPipe';
  g.add(pipe);

  const sPos = new Float32Array(puffN * 3);
  const sDrift = new Float32Array(puffN * 3);
  const sSize = new Float32Array(puffN);
  const sPhase = new Float32Array(puffN);
  for (let i = 0; i < puffN; i++) {
    sPos[i * 3] = 0; sPos[i * 3 + 1] = 0; sPos[i * 3 + 2] = 0;
    sDrift[i * 3] = 0.45 + (rnd() - 0.5) * 0.5;
    sDrift[i * 3 + 1] = 0;
    sDrift[i * 3 + 2] = (rnd() - 0.5) * 0.4;
    sSize[i] = 34 + rnd() * 34;
    sPhase[i] = rnd();
  }
  const smokeGeo = new THREE.BufferGeometry();
  smokeGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  smokeGeo.setAttribute('aDrift', new THREE.BufferAttribute(sDrift, 3));
  smokeGeo.setAttribute('aSize', new THREE.BufferAttribute(sSize, 1));
  smokeGeo.setAttribute('aPhase', new THREE.BufferAttribute(sPhase, 1));
  const smokeMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uScale: { value: phone ? 160 : 220 }, uRate: { value: 0.22 },
      uOrigin: { value: new THREE.Vector3(0, 0.3, 0) }, uHeight: { value: 2.6 },
      uColor: { value: new THREE.Color(P.smoke) }, uOpacity: { value: 0.42 },
    },
    vertexShader: SMOKE_VS, fragmentShader: SMOKE_FS,
    transparent: true, depthWrite: false,
  });
  const smoke = new THREE.Points(smokeGeo, smokeMat);
  smoke.name = 'exhaustSmoke';
  g.add(smoke);

  // Heat haze: a shimmering band above the pipe. Overlay only, no refraction.
  const hazeMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0.22 } },
    vertexShader: HAZE_VS, fragmentShader: HAZE_FS,
    transparent: true, depthWrite: false,
  });
  const haze = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.4), hazeMat);
  haze.position.set(0.25, 0.8, 0);
  haze.rotation.y = Math.PI / 2;
  haze.name = 'heatHaze';
  g.add(haze);

  g.userData.update = (t) => {
    petalMat.uniforms.uTime.value = t;
    smokeMat.uniforms.uTime.value = t;
    hazeMat.uniforms.uTime.value = t;
  };
  return g;
}

export function titleCard() {
  return '<svg viewBox="0 0 400 120"><rect width="400" height="120" fill="#14151d"/><text x="20" y="48" fill="#ffd6e4" font-size="22" font-family="sans-serif">Petals and exhaust smoke</text><text x="20" y="80" fill="#c9cfe0" font-size="14" font-family="sans-serif">Spin, depth fade, smoke and a heat shimmer.</text></svg>';
}
