// Hana: sakura petals drifting on the wind, with an energy burst and shock ring.
// Motion is computed in the vertex shader from a time uniform. Additive glow.
// Original code, MIT. Imports nothing: THREE is passed in.

export const meta = {
  id: 'hana-sakura-burst-01',
  name: 'Sakura wind and energy burst',
  role: 'VFX and particles',
  agent: 'Hana',
  batch: 1,
  view: '3d',
  tags: ['vfx', 'particles', 'additive', 'petals', 'burst', 'shock ring'],
  original: true,
  license: 'MIT',
  description: 'Petals fall and sway in a loop, while sparks burst from a centre point every half second with a fading ring. Additive blending gives a soft glow. Everything is drawn procedurally.',
  materials: ['ShaderMaterial (additive petals)', 'ShaderMaterial (additive sparks)', 'ShaderMaterial (additive ring)'],
  sources: [],
  fonts: [],
  params: {
    petals: 260, sparks: 220, pointScale: 230, fallSpeed: 0.12, spread: 6, height: 4.2,
    burstRate: 0.4, ringReach: 3.0, glow: 1.0,
    petalA: '#ffc2d6', petalB: '#ff7fa8', sparkColor: '#ffd38a', seed: 7,
  },
  camera: { pos: [0, 2.2, 7.5], target: [0, 1.6, 0] },
};

const VERT = `
attribute vec4 aSeed;
attribute float aSize;
attribute float aKind;
uniform float uTime;
uniform float uScale;
uniform float uSpeed;
uniform float uSpread;
uniform float uHeight;
uniform float uBurst;
varying float vKind;
varying float vAlpha;
void main() {
  vec3 p;
  float a;
  if (aKind < 0.5) {
    float ph = fract(aSeed.w + uTime * uSpeed * (0.7 + 0.6 * aSeed.x));
    float sway = sin(uTime * 1.6 + aSeed.y * 6.2831) * 0.5 + sin(uTime * 0.7 + aSeed.z * 6.2831) * 0.35;
    p = vec3((aSeed.x - 0.5) * uSpread + sway, uHeight * (1.0 - ph) - 0.6, (aSeed.z - 0.5) * uSpread * 0.7 + sin(uTime * 0.9 + aSeed.y * 6.2831) * 0.4);
    a = smoothstep(0.0, 0.08, ph) * (1.0 - smoothstep(0.85, 1.0, ph));
  } else {
    float ph = fract(aSeed.w + uTime * uBurst);
    vec3 dir = normalize(vec3(aSeed.x - 0.5, aSeed.y - 0.4, aSeed.z - 0.5) + vec3(0.0, 0.001, 0.0));
    float t = ph * 1.8;
    p = dir * t * 3.0 + vec3(0.0, -0.9 * t * t, 0.0);
    a = (1.0 - ph) * smoothstep(0.0, 0.04, ph);
  }
  vKind = aKind;
  vAlpha = a;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = aSize * uScale / max(0.2, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = `
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uSpark;
uniform float uGlow;
varying float vKind;
varying float vAlpha;
void main() {
  vec2 uv = gl_PointCoord * 2.0 - 1.0;
  float d = length(uv);
  vec3 col;
  float a;
  if (vKind < 0.5) {
    vec2 q = vec2(uv.x * 1.35, uv.y * 0.9 + 0.12);
    float e = length(q);
    float notch = smoothstep(0.0, 0.5, length(vec2(uv.x, uv.y - 0.55)));
    a = (1.0 - smoothstep(0.82, 0.98, e)) * (0.6 + 0.4 * notch) * vAlpha;
    col = mix(uColorA, uColorB, clamp(uv.y * 0.5 + 0.5, 0.0, 1.0));
  } else {
    float core = exp(-d * d * 9.0);
    a = core * vAlpha * uGlow;
    col = uSpark * (1.0 + core);
  }
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
}`;

const RING_VERT = 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const RING_FRAG = `
uniform float uA;
uniform vec3 uRing;
void main(){
  gl_FragColor = vec4(uRing, uA);
  #include <colorspace_fragment>
}`;

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clampInt = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(v)));

export function build(THREE, params = {}) {
  const P = { ...meta.params, ...params };
  const rnd = mulberry32(P.seed);
  const group = new THREE.Group();
  group.name = 'hana-vfx';

  const makeGeo = (n, kind) => {
    const g = new THREE.BufferGeometry();
    const seed = new Float32Array(n * 4);
    const size = new Float32Array(n);
    const kinds = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      seed.set([rnd(), rnd(), rnd(), rnd()], i * 4);
      size[i] = kind === 0 ? 0.6 + 0.6 * rnd() : 0.15 + 0.3 * rnd();
      kinds[i] = kind;
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    g.setAttribute('aKind', new THREE.BufferAttribute(kinds, 1));
    return g;
  };

  const makeMat = () => new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uScale: { value: P.pointScale },
      uSpeed: { value: P.fallSpeed },
      uSpread: { value: P.spread },
      uHeight: { value: P.height },
      uBurst: { value: P.burstRate },
      uColorA: { value: new THREE.Color(P.petalA) },
      uColorB: { value: new THREE.Color(P.petalB) },
      uSpark: { value: new THREE.Color(P.sparkColor) },
      uGlow: { value: P.glow },
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const mats = [];
  const petalMat = makeMat();
  const sparkMat = makeMat();
  mats.push(petalMat, sparkMat);
  const petals = new THREE.Points(makeGeo(clampInt(P.petals, 20, 900), 0), petalMat);
  petals.frustumCulled = false;
  petals.name = 'petals';
  const sparks = new THREE.Points(makeGeo(clampInt(P.sparks, 0, 900), 1), sparkMat);
  sparks.frustumCulled = false;
  sparks.name = 'sparks';
  group.add(petals, sparks);

  const ringMat = new THREE.ShaderMaterial({
    uniforms: { uA: { value: 1 }, uRing: { value: new THREE.Color(P.sparkColor) } },
    vertexShader: RING_VERT,
    fragmentShader: RING_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.36, 96), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.02;
  ring.name = 'shock-ring';
  ring.frustumCulled = false;
  group.add(ring);

  group.userData.update = (t) => {
    for (const m of mats) m.uniforms.uTime.value = t;
    const r = (t * P.burstRate) % 1;
    ring.scale.setScalar(0.4 + r * P.ringReach);
    ringMat.uniforms.uA.value = Math.pow(1 - r, 1.5) * P.glow;
  };
  group.userData.update(0);
  return group;
}
