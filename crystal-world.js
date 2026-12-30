/* Hazel Xu · Unified Three.js crystal cosmos & keepsake gem halo
   One WebGL2 context shared across opening and hero; reparented canvas.
   Gracefully falls back to original 2D cosmos if WebGL2 is unavailable. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
const $ = (s, r = document) => r.querySelector(s);
let chromeEnv = null;

function motionOff() {
  if (reducedMq.matches) return true;
  const intro = $('#flowerIntro');
  const b = intro && !intro.hidden ? $('#flowerMotion') : $('#motion');
  return b ? b.getAttribute('aria-pressed') === 'true' : false;
}

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.22, 'rgba(255,255,255,0.88)');
  gr.addColorStop(0.5, 'rgba(235,215,255,0.28)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function pmremFromCanvas(renderer, c) {
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromEquirectangular(tex);
  tex.dispose(); pmrem.dispose();
  return rt.texture;
}

function buildGlassEnv(renderer) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#070512'; g.fillRect(0, 0, 1024, 512);
  const bars = [
    [80, 70, 22, 260, '#ffffff'], [130, 110, 8, 200, '#ffd1ec'],
    [280, 40, 170, 20, '#ffffff'], [330, 80, 100, 10, '#8eeeff'],
    [470, 120, 20, 240, '#ffffff'], [505, 150, 8, 180, '#c9a8ff'],
    [680, 50, 140, 18, '#ffe2a8'], [740, 90, 14, 220, '#ffffff'],
    [890, 110, 20, 220, '#a8ecff'], [930, 70, 10, 160, '#ffb3df']
  ];
  for (const [x, y, w, h, col] of bars) {
    g.fillStyle = col; g.fillRect(x, y, w, h);
  }
  return pmremFromCanvas(renderer, c);
}

function buildChromeEnv(renderer) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 1024, 512);
  bg.addColorStop(0, '#4b358f');
  bg.addColorStop(0.22, '#e06fb8');
  bg.addColorStop(0.48, '#74d8ea');
  bg.addColorStop(0.72, '#f5be7e');
  bg.addColorStop(1, '#6044ad');
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 512);
  const stripes = [
    [90, 0, 28, 512, '#ffffff'], [260, 0, 18, 512, '#ffb2e2'], [410, 0, 36, 512, '#c8f6ff'],
    [590, 0, 18, 512, '#fff0b8'], [770, 0, 32, 512, '#ffffff'], [930, 0, 20, 512, '#d4c4ff']
  ];
  for (const [x, y, w, h, col] of stripes) {
    g.fillStyle = col; g.globalAlpha = 0.7; g.fillRect(x, y, w, h);
  }
  g.globalAlpha = 1;
  return pmremFromCanvas(renderer, c);
}

function makeGlassMaterial(hex = 0xf6f0ff, mode = 'glass') {
  if (mode === 'chrome') {
    const m = new THREE.MeshPhysicalMaterial({
      color: hex, metalness: 0.88, roughness: 0.12,
      iridescence: 1.0, iridescenceIOR: 1.4, iridescenceThicknessRange: [180, 620],
      clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.5
    });
    if (chromeEnv) m.envMap = chromeEnv;
    return m;
  }
  return new THREE.MeshPhysicalMaterial({
    color: hex, metalness: 0.06, roughness: 0.06,
    transmission: 0.84, thickness: 1.2, ior: 1.48,
    iridescence: 1.0, iridescenceIOR: 1.45, iridescenceThicknessRange: [170, 620],
    clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.6,
    specularIntensity: 1.1
  });
}

function makeStarField(count) {
  const pos = new Float32Array(count * 3);
  const scale = new Float32Array(count);
  const phase = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const palette = ['#ffffff', '#ffd9f1', '#c8ecff', '#ffe7b8', '#d9c7ff'].map(h => new THREE.Color(h));
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 34;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 20;
    pos[i * 3 + 2] = -15 + Math.random() * 18;
    scale[i] = 0.45 + Math.pow(Math.random(), 2.2) * 2.2;
    phase[i] = Math.random() * Math.PI * 2;
    const col = palette[(Math.random() * palette.length) | 0];
    colors[i * 3] = col.r; colors[i * 3 + 1] = col.g; colors[i * 3 + 2] = col.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aScale', new THREE.BufferAttribute(scale, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  return new THREE.Points(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPixelRatio: { value: 1 } },
    vertexShader: `
      attribute float aScale; attribute float aPhase; attribute vec3 aColor;
      uniform float uTime; uniform float uPixelRatio;
      varying vec3 vColor; varying float vTw;
      void main(){
        vColor = aColor;
        vTw = 0.58 + 0.42 * sin(uTime * 1.7 + aPhase);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aScale * uPixelRatio * (110.0 / max(2.0, -mv.z)) * (0.75 + 0.25 * vTw);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 vColor; varying float vTw;
      void main(){
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float d = length(p);
        if(d > 1.0) discard;
        float core = exp(-d*d*20.0);
        float glow = exp(-d*d*5.0) * 0.28;
        float a = (core + glow) * (0.30 + 0.28 * vTw);
        gl_FragColor = vec4(mix(vColor, vec3(1.0), core), clamp(a, 0.0, 1.0));
      }`
  }));
}

function boot() {
  const intro = $('#flowerIntro');
  const heroSpace = $('#heroSpace');
  if (!intro || !heroSpace) return;

  // Shared canvas + one WebGL2 context for the entire page
  const canvas = document.createElement('canvas');
  canvas.id = 'crystalCosmos';
  canvas.setAttribute('aria-hidden', 'true');
  let gl;
  try { gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true }); } catch (_) { return; }
  if (!gl) return;

  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const glassEnv = buildGlassEnv(renderer);
  chromeEnv = buildChromeEnv(renderer);
  const starTex = glowTexture();

  /* ----- Intro scene ----- */
  const iScene = new THREE.Scene();
  iScene.environment = glassEnv;
  const iCam = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
  iCam.position.set(0, 0, 13.5);
  iScene.add(new THREE.AmbientLight(0xd8ccff, 0.35));
  const keyL = new THREE.PointLight(0xffc2e6, 10, 30, 1.6); keyL.position.set(-5, 6, 7); iScene.add(keyL);
  const rimL = new THREE.PointLight(0x8ae6ff, 12, 32, 1.6); rimL.position.set(6, 3, 5); iScene.add(rimL);

  const nebulaMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uMouse: { value: new THREE.Vector2() }, uFade: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform float uTime; uniform float uFade; uniform vec2 uMouse; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float noise(vec2 p){
        vec2 i = floor(p), f = fract(p);
        vec2 u = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1.,0.)), u.x), mix(hash(i+vec2(0.,1.)), hash(i+vec2(1.,1.)), u.x), u.y);
      }
      float fbm(vec2 p){
        float v = 0.0, a = 0.5;
        mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
        for(int i=0;i<5;i++){ v += a * noise(p); p = r * p * 2.03; a *= 0.5; }
        return v;
      }
      void main(){
        vec2 uv = vUv;
        vec2 p = (uv - 0.5) * vec2(2.4, 1.6);
        float t = uTime * 0.035;
        vec2 q = vec2(fbm(p + vec2(t, -t*0.6)), fbm(p + vec2(4.2, 1.3) - t));
        float f = fbm(p * 1.4 + q * 1.9);
        vec3 col = vec3(0.003, 0.005, 0.020);
        col = mix(col, vec3(0.048, 0.016, 0.13), smoothstep(0.28, 0.85, f) * 0.9);
        col = mix(col, vec3(0.006, 0.052, 0.082), smoothstep(0.42, 0.9, q.y) * 0.55);
        col = mix(col, vec3(0.095, 0.010, 0.050), smoothstep(0.55, 0.95, q.x) * 0.48);
        float halo = exp(-dot(p - vec2(0.0, 0.08), p - vec2(0.0, 0.08)) * 2.6);
        col += vec3(0.042, 0.024, 0.095) * halo;
        vec2 mp = (uMouse * 0.5) * vec2(2.0, 1.2);
        col += vec3(0.016, 0.010, 0.032) * exp(-dot(p - mp, p - mp) * 3.0);
        float sp = pow(noise(uv * 320.0), 38.0);
        col += vec3(0.45, 0.4, 0.65) * sp * 0.55;
        col *= mix(0.28, 1.05, smoothstep(1.45, 0.35, length(p * vec2(0.8, 1.1))));
        gl_FragColor = vec4(col * uFade, 1.0);
      }`
  });
  const nebula = new THREE.Mesh(new THREE.PlaneGeometry(58, 32), nebulaMat);
  nebula.position.z = -18;
  iScene.add(nebula);

  const stars = makeStarField(520);
  stars.material.uniforms.uPixelRatio.value = 1;
  iScene.add(stars);

  const orbitGroup = new THREE.Group();
  iScene.add(orbitGroup);
  const glassMats = [makeGlassMaterial(0xf8f2ff), makeGlassMaterial(0xffe6f4), makeGlassMaterial(0xe2f7ff), makeGlassMaterial(0xfff0da)];
  const chromeMats = [makeGlassMaterial(0xffffff, 'chrome'), makeGlassMaterial(0xffd8f0, 'chrome'), makeGlassMaterial(0xd8f6ff, 'chrome')];

  function makeOrbit(radius, ratio, rx, ry, rz, col, opacity) {
    const g = new THREE.Group();
    g.rotation.set(rx, ry, rz);
    const rg = new THREE.TorusGeometry(radius, 0.013, 8, 220);
    rg.scale(1, ratio, 1);
    g.add(new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity })));
    orbitGroup.add(g);
    return { group: g, radius, ratio };
  }
  const orbits = [
    makeOrbit(5.6, 0.52, 1.12, 0.25, -0.24, 0xb497ff, 0.55),
    makeOrbit(6.6, 0.46, 1.28, -0.28, 0.34, 0x86dcff, 0.42)
  ];

  const iCrystals = [];
  const beadGeos = [new THREE.SphereGeometry(0.16, 32, 32), new THREE.OctahedronGeometry(0.2, 0), new THREE.TorusGeometry(0.19, 0.05, 10, 24)];
  for (let i = 0; i < 14; i++) {
    const oi = i % 2;
    const m = new THREE.Mesh(beadGeos[i % 3], i % 3 === 1 ? chromeMats[i % 3] : glassMats[i % 4]);
    orbits[oi].group.add(m);
    m.userData = { orbitIdx: oi, angle: (i / 7) * Math.PI * 2 + oi * 0.4, speed: (oi ? -0.09 : 0.11) + (i % 3) * 0.012, spin: 0 };
    iCrystals.push(m);
  }
  const anchors = [
    { pos: [-6.0, 2.25, 0.4], type: 'sphere', r: 0.42 },
    { pos: [6.1, 2.1, 0.6], type: 'sphere', r: 0.4 },
    { pos: [-5.8, -1.85, 0.5], type: 'sphere', r: 0.34 },
    { pos: [5.9, -1.95, 0.4], type: 'torus', r: 0.44 },
    { pos: [-3.7, 3.45, -0.6], type: 'gem', r: 0.28 },
    { pos: [3.8, 3.35, -0.8], type: 'gem', r: 0.26 }
  ];
  anchors.forEach((sp, i) => {
    const geo = sp.type === 'sphere' ? new THREE.SphereGeometry(sp.r, 48, 48)
      : sp.type === 'torus' ? new THREE.TorusGeometry(sp.r, sp.r * 0.24, 16, 48)
      : new THREE.IcosahedronGeometry(sp.r, 0);
    const m = new THREE.Mesh(geo, chromeMats[i % chromeMats.length]);
    m.position.set(...sp.pos);
    m.userData = { anchor: true, base: new THREE.Vector3(...sp.pos), phase: i * 1.5, speed: 0.45 + i * 0.05, spin: 0 };
    orbitGroup.add(m);
    iCrystals.push(m);
  });

  // Burst particles
  const maxBurst = 360;
  const bPos = new Float32Array(maxBurst * 3);
  const bCol = new Float32Array(maxBurst * 3);
  for (let i = 0; i < maxBurst; i++) bPos[i * 3 + 1] = -999;
  const bGeo = new THREE.BufferGeometry();
  bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  bGeo.setAttribute('color', new THREE.BufferAttribute(bCol, 3));
  const burstPoints = new THREE.Points(bGeo, new THREE.PointsMaterial({
    size: 0.34, map: starTex, vertexColors: true, transparent: true, opacity: 0.95,
    depthWrite: false, blending: THREE.AdditiveBlending
  }));
  burstPoints.frustumCulled = false;
  iScene.add(burstPoints);
  const bParts = Array.from({ length: maxBurst }, () => ({ life: 0, vx: 0, vy: 0, vz: 0 }));
  let bCursor = 0;
  const bPalette = ['#ffe8a8', '#ffb8e6', '#9feaff', '#d8b8ff', '#ffffff'].map(h => new THREE.Color(h));
  function emitBurst(origin, count = 42) {
    for (let k = 0; k < count; k++) {
      const i = bCursor++ % maxBurst;
      const p = bParts[i];
      bPos[i * 3] = origin.x; bPos[i * 3 + 1] = origin.y; bPos[i * 3 + 2] = origin.z;
      const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
      const sp = 1.5 + Math.random() * 3.8;
      p.vx = Math.sin(ph) * Math.cos(th) * sp; p.vy = Math.sin(ph) * Math.sin(th) * sp; p.vz = Math.cos(ph) * sp;
      p.life = 1;
      const col = bPalette[(Math.random() * bPalette.length) | 0];
      bCol[i * 3] = col.r; bCol[i * 3 + 1] = col.g; bCol[i * 3 + 2] = col.b;
    }
    bGeo.attributes.color.needsUpdate = true;
  }


  /* ----- Simplified Nocturne-inspired particle morph: Galaxy -> Lorenz -> Daylily ----- */
  const MP_N = 7400;
  const MP_CORE = 6000;
  const mpGeo = new THREE.BufferGeometry();
  const mpPos = new Float32Array(MP_N * 3);
  const mpCol = new Float32Array(MP_N * 3);
  const mpSize = new Float32Array(MP_N);
  const mpSeed = new Float32Array(MP_N * 4);
  for (let i = 0; i < MP_N; i++) {
    mpSize[i] = i < MP_CORE ? (0.75 + Math.random() * 1.45) : (0.5 + Math.random() * 0.85);
    mpSeed[i * 4] = Math.random(); mpSeed[i * 4 + 1] = Math.random();
    mpSeed[i * 4 + 2] = Math.random(); mpSeed[i * 4 + 3] = Math.random();
  }
  mpGeo.setAttribute('position', new THREE.BufferAttribute(mpPos, 3));
  mpGeo.setAttribute('color', new THREE.BufferAttribute(mpCol, 3));
  mpGeo.setAttribute('aSize', new THREE.BufferAttribute(mpSize, 1));
  const mpMat = new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 1 }, uTime: { value: 0 } },
    vertexShader: `
      attribute float aSize; attribute vec3 color;
      varying vec3 vColor; uniform float uTime;
      void main(){
        vColor = color;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float tw = 0.82 + 0.18 * sin(uTime * 2.1 + position.x * 3.7 + position.y * 2.9);
        gl_PointSize = aSize * tw * (30.0 / max(4.0, -mv.z));
      }`,
    fragmentShader: `
      varying vec3 vColor; uniform float uOpacity;
      void main(){
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float d2 = dot(p, p);
        if (d2 > 1.0) discard;
        float a = exp(-d2 * 3.2) * 0.46 + exp(-d2 * 14.0) * 0.34;
        gl_FragColor = vec4(vColor, a * uOpacity);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const morphPoints = new THREE.Points(mpGeo, mpMat);
  morphPoints.frustumCulled = false;
  morphPoints.renderOrder = 4;
  iScene.add(morphPoints);
  // Soft nebula cloud texture (pure radial mist, no spikes)
  const cloudCv = document.createElement('canvas'); cloudCv.width = 128; cloudCv.height = 128;
  const cctx = cloudCv.getContext('2d');
  const grd = cctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,0.55)'); grd.addColorStop(0.35, 'rgba(255,255,255,0.22)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  cctx.fillStyle = grd; cctx.fillRect(0, 0, 128, 128);
  const mistTex = new THREE.CanvasTexture(cloudCv);

  // Opening: large soft nebula mist particles clustered along lily petals (revealed as lily forms)
  const MN = 340;
  const mGeo = new THREE.BufferGeometry();
  const mPos = new Float32Array(MN * 3), mCol = new Float32Array(MN * 3), mSize = new Float32Array(MN);
  for (let i = 0; i < MN; i++) {
    mSize[i] = 3.6 + Math.random() * 4.4;
    const c = i % 3;
    mCol[i * 3] = c === 0 ? 0.42 : (c === 1 ? 0.52 : 0.26);
    mCol[i * 3 + 1] = c === 0 ? 0.28 : (c === 1 ? 0.20 : 0.26);
    mCol[i * 3 + 2] = c === 0 ? 0.72 : (c === 1 ? 0.48 : 0.56);
  }
  mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
  mGeo.setAttribute('color', new THREE.BufferAttribute(mCol, 3));
  mGeo.setAttribute('aSize', new THREE.BufferAttribute(mSize, 1));
  const mMat = new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 0 } },
    vertexShader: `attribute float aSize; attribute vec3 color; varying vec3 vColor;
      void main(){ vColor = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
      gl_PointSize = aSize * (110.0 / max(4.0, -mv.z)); }`,
    fragmentShader: `varying vec3 vColor; uniform float uOpacity;
      void main(){ vec2 p = gl_PointCoord * 2.0 - 1.0; float d2 = dot(p, p); if (d2 > 1.0) discard;
      gl_FragColor = vec4(vColor, exp(-d2 * 2.4) * 0.16 * uOpacity); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const lilyMist = new THREE.Points(mGeo, mMat);
  lilyMist.frustumCulled = false;
  lilyMist.renderOrder = 3;
  lilyMist.visible = false;
  iScene.add(lilyMist);

  // Hero: soft nebula cloud sprites behind/around petals on pale paper (subtle pigment wash)
  const hCloudGroup = new THREE.Group();
  const hCloudCols = [0xcbb8ee, 0xecc8de, 0xbcccec, 0xd5c3f2, 0xf0d3e2, 0xc3d4f0];
  for (let k = 0; k < 6; k++) {
    const a = k * (Math.PI / 3) + 0.55;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: mistTex, color: hCloudCols[k], transparent: true, opacity: 0.42,
      depthWrite: false, blending: THREE.NormalBlending
    }));
    sp.position.set(Math.cos(a) * 2.55, Math.sin(a) * 2.35, -0.6);
    sp.scale.set(3.6, 3.6, 1);
    hCloudGroup.add(sp);
  }


  const easeOutCubic = x => 1 - Math.pow(1 - x, 3);
  const easeInOutCubic = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const clamp01 = x => Math.max(0, Math.min(1, x));
  const mixN = (a, b, t) => a + (b - a) * t;

  // Initial scattered star dust positions
  const scatterArr = new Float32Array(MP_N * 3);
  for (let i = 0; i < MP_N; i++) {
    scatterArr[i * 3] = (mpSeed[i * 4] - 0.5) * 26;
    scatterArr[i * 3 + 1] = (mpSeed[i * 4 + 1] - 0.5) * 17;
    scatterArr[i * 3 + 2] = (mpSeed[i * 4 + 2] - 0.5) * 10 - 2;
  }

  // Galaxy positions in tilted spiral disk, colors in linear space
  const galArr = new Float32Array(MP_N * 3);
  const galCol = new Float32Array(MP_N * 3);
  for (let i = 0; i < MP_N; i++) {
    const u1 = mpSeed[i * 4], u2 = mpSeed[i * 4 + 1], u3 = mpSeed[i * 4 + 2];
    const arm = i % 3;
    const r = Math.pow(u1, 0.92) * 4.7 + 0.12;
    const spread = 0.14 + r * 0.08;
    const a = arm * (Math.PI * 2 / 3) + r * 1.18 + (u2 - 0.5) * spread * 1.9;
    let x = Math.cos(a) * r + (u3 - 0.5) * 0.35;
    let z = Math.sin(a) * r + (mpSeed[i * 4 + 3] - 0.5) * 0.35;
    let y = (u3 - 0.5) * (0.55 * Math.exp(-r * 0.35) + 0.12);
    // Tilt galaxy disk around X for oblique view
    const tilt = 0.82, ct = Math.cos(tilt), st = Math.sin(tilt);
    const y2 = y * ct - z * st, z2 = y * st + z * ct;
    galArr[i * 3] = x; galArr[i * 3 + 1] = y2; galArr[i * 3 + 2] = z2;
    const coreGlow = Math.exp(-r * 0.7);
    galCol[i * 3] = mixN(0.18, 0.78, coreGlow) + (i % 9 === 0 ? 0.22 : 0);
    galCol[i * 3 + 1] = mixN(0.24, 0.56, coreGlow);
    galCol[i * 3 + 2] = mixN(0.62, 0.58, coreGlow);
  }

  // Precompute Lorenz attractor orbit path via RK4 (sigma=10, rho=28, beta=8/3)
  const LORENZ_L = 30000;
  const lorenzArr = new Float32Array(LORENZ_L * 3);
  const lorenzCol = new Float32Array(MP_N * 3);
  (() => {
    let x = 0.1, y = 0, z = 0;
    const sig = 10, rho = 28, bet = 8 / 3, h = 0.0045;
    const step = (x, y, z) => [
      sig * (y - x), x * (rho - z) - y, x * y - bet * z
    ];
    const deriv = (px, py, pz, dt) => {
      const k1 = step(px, py, pz);
      const k2 = step(px + k1[0] * dt / 2, py + k1[1] * dt / 2, pz + k1[2] * dt / 2);
      const k3 = step(px + k2[0] * dt / 2, py + k2[1] * dt / 2, pz + k2[2] * dt / 2);
      const k4 = step(px + k3[0] * dt, py + k3[1] * dt, pz + k3[2] * dt);
      return [px + dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
              py + dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
              pz + dt / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2])];
    };
    for (let k = 0; k < 4000; k++) [x, y, z] = deriv(x, y, z, h);
    for (let k = 0; k < LORENZ_L; k++) {
      [x, y, z] = deriv(x, y, z, h);
      lorenzArr[k * 3] = x * 0.18;
      lorenzArr[k * 3 + 1] = (z - 27) * 0.158;
      lorenzArr[k * 3 + 2] = y * 0.075;
    }
  })();
  for (let i = 0; i < MP_N; i++) {
    const u = mpSeed[i * 4];
    // Left wing cool lavender-silver, right wing champagne-lilac
    const warm = u;
    lorenzCol[i * 3] = mixN(0.62, 1.12, warm);
    lorenzCol[i * 3 + 1] = mixN(0.54, 0.92, warm);
    lorenzCol[i * 3 + 2] = mixN(1.15, 0.72, warm);
  }

  // Lily target points sampled from original PNG, aligned to #bloomCanvas screen rect
  const lilyArr = new Float32Array(MP_N * 3);
  const lilyCol = new Float32Array(MP_N * 3);
  let lilyReady = false;
  for (let i = 0; i < MP_N; i++) { lilyArr[i * 3] = 0; lilyArr[i * 3 + 1] = 0; lilyArr[i * 3 + 2] = 0; lilyCol[i * 3] = 0.9; lilyCol[i * 3 + 1] = 0.82; lilyCol[i * 3 + 2] = 1.05; }

  function unprojectIntroToZ(sx, sy, zPlane) {
    const r = intro.getBoundingClientRect();
    const nx = ((sx - r.left) / Math.max(1, r.width)) * 2 - 1;
    const ny = -((sy - r.top) / Math.max(1, r.height)) * 2 + 1;
    const v = new THREE.Vector3(nx, ny, 0.5).unproject(iCam);
    const d = v.sub(iCam.position).normalize();
    const dist = (zPlane - iCam.position.z) / d.z;
    return iCam.position.clone().addScaledVector(d, dist);
  }

  function computeLilyTargets() {
    const bc = document.getElementById('bloomCanvas');
    if (!bc || !bc.width || !bc.height) return;
    try {
      const W = 170, H = 136;
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(bc, 0, 0, W, H);
      const data = ctx.getImageData(0, 0, W, H).data;
      const pool = [];
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const k = (y * W + x) * 4;
          if (data[k + 3] > 95) pool.push([x, y, data[k], data[k + 1], data[k + 2]]);
        }
      }
      if (pool.length < 500) return;
      const r = bc.getBoundingClientRect();
      if (r.width < 10 || r.height < 10) return;
      const tmpC = new THREE.Color();
      for (let i = 0; i < MP_N; i++) {
        const p = pool[Math.floor(mpSeed[i * 4] * pool.length) % pool.length];
        const sx = r.left + ((p[0] + 0.5) / W) * r.width + (mpSeed[i * 4 + 1] - 0.5) * 1.6;
        const sy = r.top + ((p[1] + 0.5) / H) * r.height + (mpSeed[i * 4 + 2] - 0.5) * 1.6;
        const zz = (mpSeed[i * 4 + 3] - 0.5) * 0.5;
        const wp = unprojectIntroToZ(sx, sy, zz);
        lilyArr[i * 3] = wp.x; lilyArr[i * 3 + 1] = wp.y; lilyArr[i * 3 + 2] = wp.z;
        tmpC.setRGB(p[2] / 255, p[3] / 255, p[4] / 255, THREE.SRGBColorSpace);
        lilyCol[i * 3] = Math.min(0.95, tmpC.r * 0.95 + 0.24);
        lilyCol[i * 3 + 1] = Math.min(0.9, tmpC.g * 0.9 + 0.16);
        lilyCol[i * 3 + 2] = Math.min(1.05, tmpC.b * 1.0 + 0.36);
      }
      lilyReady = true;
    } catch (_) {}
  }

  const bloomCanvasEl = document.getElementById('bloomCanvas');
  let seqStart = performance.now(), seqDone = false, seqActive = false, seqStatic = false;
  const centerOffset = new THREE.Vector3();

  function setLilyHandoffOpacity(op) {
    if (op === null) intro.style.removeProperty('--mp-lily-op');
    else intro.style.setProperty('--mp-lily-op', String(Math.max(0, Math.min(1, op))));
  }

  function endMorphSeq(restoreOnly) {
    seqDone = true; seqActive = false;
    morphPoints.visible = false;
    lilyMist.visible = false;
    intro.classList.remove('es-particle-stage');
    orbitGroup.visible = false;
    nebulaMat.uniforms.uFade.value = 1.0;
    setLilyHandoffOpacity(null);
  }

  function startMorphSeq() {
    seqStatic = true;
    seqDone = true;
    seqActive = false;
    morphPoints.visible = false;
    lilyMist.visible = false;
    orbitGroup.visible = false;
    nebulaMat.uniforms.uFade.value = 0.62;
  }

  function updateMorph(s, t, nowMs) {
    seqDone = true; seqActive = false;
    morphPoints.visible = false;
    lilyMist.visible = false;
    return;
    if (seqDone) return;
    if (s < 0) s = 0;
    if (motionOff()) { s = 8.0; t = 0; seqActive = false; }
    const dc = daylilyCenterWorld(nowMs);
    const galaxyCx = dc.x, galaxyCy = dc.y;
    const off = motionOff();
    const shapeScale = iCam.aspect < 0.85 ? 0.72 : (iCam.aspect < 1.15 ? 0.88 : 1.0);
    for (let i = 0; i < MP_N; i++) {
      const i3 = i * 3;
      let x, y, z;
      if (s < 2.6) {
        const g = easeOutCubic(clamp01(s / 1.4));
        const rot = s * 0.26, cr = Math.cos(rot), sr = Math.sin(rot);
        const gx = galArr[i3] * cr - galArr[i3 + 2] * sr;
        const gz = galArr[i3] * sr + galArr[i3 + 2] * cr;
        x = mixN(scatterArr[i3], gx * shapeScale + galaxyCx, g);
        y = mixN(scatterArr[i3 + 1], galArr[i3 + 1] * shapeScale + galaxyCy, g);
        z = mixN(scatterArr[i3 + 2], gz, g);
        mpCol[i3] = galCol[i3]; mpCol[i3 + 1] = galCol[i3 + 1]; mpCol[i3 + 2] = galCol[i3 + 2];
      } else if (s < 5.8) {
        const m = easeInOutCubic(clamp01((s - 2.6) / 1.3));
        const gTime = 2.6 + (s - 2.6) * (1 - m);
        const rot = gTime * 0.26, cr = Math.cos(rot), sr = Math.sin(rot);
        const gx = galArr[i3] * cr - galArr[i3 + 2] * sr;
        const gz = galArr[i3] * sr + galArr[i3 + 2] * cr;
        const flowT = 2.6 + (s - 2.6);
        const idx = ((i * 13 + Math.floor((flowT - 2.6) * 1050)) % LORENZ_L) * 3;
        const lx = lorenzArr[idx] * shapeScale + galaxyCx, ly = lorenzArr[idx + 1] * shapeScale + galaxyCy + 0.55, lz = lorenzArr[idx + 2];
        const side = lx - galaxyCx < 0 ? 0 : 1;
        const br = 0.75 + mpSeed[i * 4 + 1] * 0.5;
        const lcR = side === 0 ? 0.30 : 0.74, lcG = side === 0 ? 0.23 : 0.51, lcB = side === 0 ? 0.72 : 0.22;
        x = mixN(gx * shapeScale + galaxyCx, lx, m);
        y = mixN(galArr[i3 + 1] * shapeScale + galaxyCy, ly, m);
        z = mixN(gz, lz, m);
        mpCol[i3] = mixN(galCol[i3], lcR * br, m);
        mpCol[i3 + 1] = mixN(galCol[i3 + 1], lcG * br, m);
        mpCol[i3 + 2] = mixN(galCol[i3 + 2], lcB * br, m);
      } else {
        const m = easeInOutCubic(clamp01((s - 5.8) / 1.3));
        const flowT = 5.8 + (s - 5.8) * (1 - m);
        const idx = ((i * 13 + Math.floor((flowT - 2.6) * 1050)) % LORENZ_L) * 3;
        const lx = lorenzArr[idx] * shapeScale + galaxyCx, ly = lorenzArr[idx + 1] * shapeScale + galaxyCy + 0.55, lz = lorenzArr[idx + 2];
        const side = lx - galaxyCx < 0 ? 0 : 1;
        const br = 0.75 + mpSeed[i * 4 + 1] * 0.5;
        const lcR = side === 0 ? 0.30 : 0.74, lcG = side === 0 ? 0.23 : 0.51, lcB = side === 0 ? 0.72 : 0.22;
        if (i < MP_CORE) {
          const ph1 = mpSeed[i * 4 + 1] * 18, ph2 = mpSeed[i * 4 + 2] * 18, ph3 = mpSeed[i * 4 + 3] * 24;
          const dx = Math.sin(t * 0.62 + ph1) * 0.032, dy = Math.cos(t * 0.58 + ph2) * 0.032;
          const twk = 0.84 + 0.28 * Math.sin(t * 1.9 + ph3);
          x = mixN(lx, lilyArr[i3] + dx, m);
          y = mixN(ly, lilyArr[i3 + 1] + dy, m);
          z = mixN(lz, lilyArr[i3 + 2], m);
          mpCol[i3] = mixN(lcR * br, lilyCol[i3] * twk, m);
          mpCol[i3 + 1] = mixN(lcG * br, lilyCol[i3 + 1] * twk, m);
          mpCol[i3 + 2] = mixN(lcB * br, lilyCol[i3 + 2] * twk, m);
        } else {
          // Nebula mist halo swirling around the daylily
          const spd = 0.05 + mpSeed[i * 4 + 1] * 0.05;
          const ang = mpSeed[i * 4] * Math.PI * 2 + (off ? 0 : t) * spd;
          const rad = (3.1 + mpSeed[i * 4 + 2] * 4.3) * shapeScale;
          const hx = galaxyCx + Math.cos(ang) * rad;
          const hy = galaxyCy + 0.48 + Math.sin(ang) * rad * 0.66;
          const hz = (mpSeed[i * 4 + 3] - 0.5) * 2.6 - 0.4;
          x = mixN(lx, hx, m); y = mixN(ly, hy, m); z = mixN(lz, hz, m);
          mpCol[i3] = mixN(lcR * br * 0.6, 0.34, m);
          mpCol[i3 + 1] = mixN(lcG * br * 0.6, 0.28, m);
          mpCol[i3 + 2] = mixN(lcB * br * 0.6, 0.52, m);
        }
      }

      // Soft mouse gravity & swirl offset (displacement field, always stable)
      const mdx = mouseWorld.x - x, mdy = mouseWorld.y - y;
      const d2 = mdx * mdx + mdy * mdy;
      const pull = mouseStrength * Math.exp(-d2 / 4.2);
      x += mdx * pull * 0.15 - mdy * pull * 0.12;
      y += mdy * pull * 0.15 + mdx * pull * 0.12;

      // Click ripple impulse
      if (rippleT >= 0) {
        const age = (nowMs - rippleT) / 1000;
        if (age < 2.2) {
          const cx = x - ripplePos.x, cy = y - ripplePos.y;
          const cd = Math.sqrt(cx * cx + cy * cy) + 0.001;
          const ring = Math.exp(-Math.pow(cd - age * 5.2, 2) / 0.55) * (1 - age / 2.2);
          x += (cx / cd) * ring * 0.85;
          y += (cy / cd) * ring * 0.85;
        }
      }

      mpPos[i3] = x; mpPos[i3 + 1] = y; mpPos[i3 + 2] = z;
    }
    mpGeo.attributes.position.needsUpdate = true;
    mpGeo.attributes.color.needsUpdate = true;
    mpMat.uniforms.uTime.value = t;

    // Update surrounding nebula mist cloud positions along lily silhouette
    const mistFade = easeInOutCubic(clamp01((s - 6.2) / 1.4));
    lilyMist.visible = mistFade > 0.001;
    mMat.uniforms.uOpacity.value = mistFade;
    for (let m = 0; m < MN; m++) {
      const src = ((m * 17) % MP_CORE) * 3;
      const spread = 0.32 + (m % 7) * 0.05;
      const jx = (mpSeed[(m % MP_CORE) * 4] - 0.5) * spread * 2.2;
      const jy = (mpSeed[(m % MP_CORE) * 4 + 1] - 0.5) * spread * 2.2;
      const mFloat = mMat.uniforms.uOpacity.value;
      const mixAmt = easeInOutCubic(clamp01((s - 5.8) / 1.3));
      const lIdx = ((m * 37 + Math.floor(s * 500)) % LORENZ_L + LORENZ_L) % LORENZ_L;
      const lxM = lorenzArr[lIdx * 3] + galaxyCx;
      const lyM = lorenzArr[lIdx * 3 + 1] + galaxyCy + 0.55;
      mPos[m * 3] = mixN(lxM, lilyArr[src] + jx + Math.sin(t * 0.4 + m) * 0.08, mixAmt);
      mPos[m * 3 + 1] = mixN(lyM, lilyArr[src + 1] + jy + Math.cos(t * 0.38 + m) * 0.08, mixAmt);
      mPos[m * 3 + 2] = lilyArr[src + 2] - 0.4;
    }
    mGeo.attributes.position.needsUpdate = true;

    // Persist as a living nebula lily (lily is part of the nebula)
    const bgRamp = easeInOutCubic(clamp01((s - 5.8) / 1.6));
    nebulaMat.uniforms.uFade.value = mixN(0.38, 0.76, bgRamp);
    mpMat.uniforms.uOpacity.value = 1.0;
    if (motionOff()) seqStatic = true;
  }

  let mouseWorld = new THREE.Vector3(0, 0, 0), mouseStrength = 0, rippleT = -99999;
  const ripplePos = new THREE.Vector3();
  let cachedDaylilyCenter = null, cachedDaylilyAt = 0;
  function daylilyCenterWorld(nowMs) {
    if (!cachedDaylilyCenter || nowMs - cachedDaylilyAt > 2000) {
      const dEl = document.getElementById('daylily');
      const r = dEl ? dEl.getBoundingClientRect() : intro.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height * 0.5;
      cachedDaylilyCenter = unprojectIntroToZ(cx, cy, 0);
      cachedDaylilyAt = nowMs;
    }
    return cachedDaylilyCenter;
  }

  function handoffToFlight() {
    if (!morphPoints.visible && !intro.classList.contains('es-particle-stage')) return;
    intro.classList.remove('es-particle-stage');
    setLilyHandoffOpacity(null);
    morphPoints.visible = false;
    lilyMist.visible = false;
    seqDone = true; seqActive = false;
    orbitGroup.visible = false;
    nebulaMat.uniforms.uFade.value = 1.0;
    if (mode === 'intro') { renderer.setClearColor(0x070a1c, 1); composer.render(); }
  }
  new MutationObserver(() => {
    if (intro.hidden) return;
    if (intro.dataset.stage && intro.dataset.stage !== 'closed') handoffToFlight();
  }).observe(intro, { attributes: true, attributeFilter: ['data-stage'] });

  intro.addEventListener('pointermove', e => {
    if (!seqActive || intro.hidden) { mouseStrength = 0; return; }
    mouseWorld.copy(unprojectIntroToZ(e.clientX, e.clientY, 0));
    mouseStrength = 1.0;
  }, { passive: true });
  intro.addEventListener('pointerleave', () => { mouseStrength = 0; }, { passive: true });
  intro.addEventListener('pointerdown', e => {
    if (!seqActive || intro.hidden || motionOff()) return;
    ripplePos.copy(unprojectIntroToZ(e.clientX, e.clientY, 0));
    rippleT = performance.now();
  });

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(iScene, iCam));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(1024, 768), 0.32, 0.45, 0.9));
  composer.addPass(new OutputPass());

  /* ----- Hero scene (rendered with the same renderer once intro hidden) ----- */
  let heroWrap = $('#heroCrystalWrap');
  if (!heroWrap) {
    heroWrap = document.createElement('div');
    heroWrap.id = 'heroCrystalWrap';
    heroWrap.setAttribute('aria-hidden', 'true');
    heroSpace.insertBefore(heroWrap, heroSpace.firstChild);
  }

  const hScene = new THREE.Scene();
  hScene.environment = glassEnv;
  const hCam = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
  hCam.position.set(0, 0, 11);
  hScene.add(new THREE.AmbientLight(0xffffff, 0.9));
  const hp1 = new THREE.PointLight(0xff9ad4, 10, 20, 1.6); hp1.position.set(-3, 4, 5); hScene.add(hp1);
  const hp2 = new THREE.PointLight(0x7fe2ff, 12, 20, 1.6); hp2.position.set(4, 2, 4); hScene.add(hp2);
  const hGroup = new THREE.Group();
  hScene.add(hGroup);

  // Pure stardust around avatar: fine sparkling grains + delicate 4-point twinkling stars
  const HN = 56;
  const hNGeo = new THREE.BufferGeometry();
  const hNPos = new Float32Array(HN * 3), hNCol = new Float32Array(HN * 3), hNSize = new Float32Array(HN), hNPh = new Float32Array(HN);
  const stardustPal = [[0.52,0.38,0.86], [0.84,0.48,0.64], [0.42,0.62,0.88], [0.80,0.60,0.28], [0.62,0.46,0.86]];
  const placedPts = [];
  for (let i = 0; i < HN; i++) {
    let x = 0, y = 0, ok = false;
    for (let tries = 0; tries < 80 && !ok; tries++) {
      const ang = Math.random() * Math.PI * 2;
      const r = 1.45 + Math.random() * 3.3;
      x = Math.cos(ang) * r * 1.12; y = Math.sin(ang) * r * 0.86;
      ok = true;
      for (const q of placedPts) { if (Math.hypot(x - q[0], y - q[1]) < 1.15) { ok = false; break; } }
    }
    placedPts.push([x, y]);
    const z = (Math.random() - 0.5) * 1.6;
    hNPos[i * 3] = x; hNPos[i * 3 + 1] = y; hNPos[i * 3 + 2] = z;
    const c = stardustPal[i % stardustPal.length];
    hNCol[i * 3] = c[0]; hNCol[i * 3 + 1] = c[1]; hNCol[i * 3 + 2] = c[2];
    hNSize[i] = (i % 5 === 0 ? 4.2 : 2.4) + Math.random() * 1.4;
    hNPh[i] = Math.random() * 100;
  }
  hNGeo.setAttribute('position', new THREE.BufferAttribute(hNPos, 3));
  hNGeo.setAttribute('color', new THREE.BufferAttribute(hNCol, 3));
  hNGeo.setAttribute('aSize', new THREE.BufferAttribute(hNSize, 1));
  hNGeo.setAttribute('aPh', new THREE.BufferAttribute(hNPh, 1));
  const hNMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPtr: { value: new THREE.Vector3(0, 0, 0) }, uVel: { value: new THREE.Vector2(0, 0) } },
    vertexShader: `
      attribute float aSize; attribute vec3 color; attribute float aPh;
      varying vec3 vColor; varying float vA; uniform float uTime; uniform vec3 uPtr; uniform vec2 uVel;
      void main(){
        vec3 p = position;
        float sp = 0.32 + fract(aPh) * 0.34;
        p.x += cos(uTime * sp + aPh) * 0.30;
        p.y += sin(uTime * sp * 1.2 + aPh * 1.7) * 0.32;
        p.z += sin(uTime * 0.22 + aPh) * 0.15;
        vec2 dv = p.xy - uPtr.xy;
        float fall = exp(-dot(dv, dv) * 0.38);
        float uvm = length(uVel);
        p.xy += (uVel * 0.9 + vec2(-dv.y, dv.x) * 0.16 * uvm) * fall;
        float tw = pow(0.5 + 0.5 * sin(uTime * (1.1 + fract(aPh) * 1.6) + aPh * 3.0), 2.2);
        vA = 0.48 + 0.42 * tw;
        vColor = color;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * (1.0 + 0.35 * tw) * (13.0 / max(4.0, -mv.z));
      }`,
    fragmentShader: `
      varying vec3 vColor; varying float vA;
      void main(){
        float d = length(gl_PointCoord * 2.0 - 1.0);
        if (d > 1.0) discard;
        float core = exp(-d*d*8.0);
        float a = smoothstep(1.0, 0.0, d) * vA * 0.78;
        gl_FragColor = vec4(vColor, a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.NormalBlending
  });
  const hNebula = new THREE.Points(hNGeo, hNMat);
  hNebula.frustumCulled = false;
  hNebula.visible = false;
  hGroup.add(hNebula);

  // 36 crisp 4-point star glints twinkling around the polaroid
  const GN = 10;
  const gGeo = new THREE.BufferGeometry();
  const gPos = new Float32Array(GN * 3), gPh = new Float32Array(GN), gSize = new Float32Array(GN), gCol = new Float32Array(GN * 3);
  const glintPal = [[0.44,0.32,0.70], [0.68,0.54,0.30], [0.62,0.42,0.56], [0.38,0.44,0.72]];
  for (let i = 0; i < GN; i++) {
    const a = (i / GN) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
    const r = 1.85 + Math.random() * 3.2;
    gPos[i * 3] = Math.cos(a) * r; gPos[i * 3 + 1] = Math.sin(a) * r * 0.82; gPos[i * 3 + 2] = (Math.random() - 0.5) * 1.4;
    gPh[i] = Math.random() * 20; gSize[i] = 9 + Math.random() * 7;
    const c = glintPal[i % glintPal.length];
    gCol[i * 3] = c[0]; gCol[i * 3 + 1] = c[1]; gCol[i * 3 + 2] = c[2];
  }
  gGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
  gGeo.setAttribute('aPh', new THREE.BufferAttribute(gPh, 1));
  gGeo.setAttribute('aSize', new THREE.BufferAttribute(gSize, 1));
  gGeo.setAttribute('color', new THREE.BufferAttribute(gCol, 3));
  const gMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      attribute float aPh; attribute float aSize; attribute vec3 color;
      varying float vTw; varying vec3 vColor; uniform float uTime;
      void main(){
        vTw = pow(0.5 + 0.5 * sin(uTime * 1.3 + aPh), 3.0);
        vColor = color;
        vec3 p = position;
        p.y += sin(uTime * 0.45 + aPh) * 0.14;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * (0.3 + 0.9 * vTw) * (13.5 / max(4.0, -mv.z));
      }`,
    fragmentShader: `
      varying float vTw; varying vec3 vColor;
      void main(){
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float d = length(p);
        float spx = exp(-abs(p.y) * 14.0) * exp(-abs(p.x) * 2.4);
        float spy = exp(-abs(p.x) * 14.0) * exp(-abs(p.y) * 2.4);
        float core = exp(-d * d * 22.0);
        float a = (core + spx * 0.85 + spy * 0.85) * vTw;
        if (a < 0.02) discard;
        gl_FragColor = vec4(vColor, a * 0.9);
      }`,
    transparent: true, depthWrite: false, blending: THREE.NormalBlending
  });
  const hGlints = new THREE.Points(gGeo, gMat);
  hGlints.frustumCulled = false;
  hGlints.visible = false;
  hGroup.add(hGlints);

  const hStarGeo = new THREE.BufferGeometry();
  const hn = 70, hp = new Float32Array(hn * 3);
  for (let i = 0; i < hn; i++) {
    hp[i * 3] = (Math.random() - 0.5) * 10; hp[i * 3 + 1] = (Math.random() - 0.5) * 7; hp[i * 3 + 2] = -1.5 + Math.random() * 2;
  }
  hStarGeo.setAttribute('position', new THREE.BufferAttribute(hp, 3));
  const hStars = new THREE.Points(hStarGeo, new THREE.PointsMaterial({
    size: 0.07, map: starTex, color: 0x9a86c4, transparent: true, opacity: 0.35,
    blending: THREE.NormalBlending, depthWrite: false
  }));
  hStars.visible = false;
  hGroup.add(hStars);

  /* ----- Unified layout, mode switching & single master loop ----- */
  let mode = 'intro';
  const ptr = new THREE.Vector2(), smoothPtr = new THREE.Vector2();
  let hPtrX = 0, hPtrY = 0;
  const raycaster = new THREE.Raycaster();
  let hovered = null, hoverTick = 0;

  function placeInIntro() {
    if (canvas.parentElement !== intro) intro.insertBefore(canvas, intro.firstChild);
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3;display:block;';
    renderer.setClearColor(0x070a1c, 1);
    mode = 'intro';
    resizeCurrent(true);
    intro.dataset.nebulaPainted = '';
    startMorphSeq();
    orbitGroup.visible = false;
  }
  function placeInHero() {
    endMorphSeq(true);
    if (canvas.parentElement !== heroWrap) heroWrap.appendChild(canvas);
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;display:block;';
    mode = 'hero';
    resizeCurrent(true);
  }
  function resizeCurrent(force = false) {
    const host = mode === 'intro' ? intro : heroWrap;
    const r = host.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (!force && canvas.width === w && canvas.height === h) return;
    renderer.setSize(w, h, false);
    if (mode === 'intro') {
      composer.setSize(w, h);
      iCam.aspect = w / h;
      iCam.position.z = w / h < 0.85 ? 17.5 : 13.5;
      iCam.updateProjectionMatrix();
    } else {
      hCam.aspect = w / h;
      hCam.updateProjectionMatrix();
    }
  }

  placeInIntro();
  addEventListener('resize', () => resizeCurrent(true), { passive: true });

  let hClientX = -999, hClientY = -999, hPtrMovedAt = 0, lastLPx = null, lastLPy = null, heroVx = 0, heroVy = 0;
  window.addEventListener('pointermove', e => {
    hClientX = e.clientX; hClientY = e.clientY; hPtrMovedAt = performance.now();
    if (!intro.hidden) ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  }, { passive: true });

  const topEl = $('#top');
  if (topEl) topEl.addEventListener('pointermove', e => {
    const r = topEl.getBoundingClientRect();
    hPtrX = (e.clientX - r.left) / r.width - 0.5;
    hPtrY = (e.clientY - r.top) / r.height - 0.5;
  }, { passive: true });

  window.addEventListener('pointermove', () => {
    if (intro.hidden || mode !== 'intro' || motionOff() || !orbitGroup.visible) return;
    const now = performance.now();
    if (now - hoverTick < 100) return;
    hoverTick = now;
    raycaster.setFromCamera(ptr, iCam);
    const hits = raycaster.intersectObjects(iCrystals, false);
    hovered = hits.length ? hits[0].object : null;
  }, { passive: true });

  intro.addEventListener('pointerdown', e => {
    if (intro.hidden || motionOff() || mode !== 'intro') return;
    const r = intro.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, iCam);
    const hits = raycaster.intersectObjects(iCrystals, false);
    const dir = raycaster.ray.direction.clone();
    const tHit = (0 - raycaster.ray.origin.z) / dir.z;
    const pt = raycaster.ray.origin.clone().add(dir.multiplyScalar(tHit));
    if (hits.length) { hits[0].object.userData.spin += 0.18; emitBurst(hits[0].object.getWorldPosition(new THREE.Vector3()), 56); }
    else if (!e.target.closest('button, a')) emitBurst(pt, 36);
  });

  const portraitEl = $('#portrait');
  let raf = 0, last = 0, t = 0;

  function tick(now) {
    raf = requestAnimationFrame(tick);
    if (document.hidden) { last = now; return; }

    const want = intro.hidden ? 'hero' : 'intro';
    if (want !== mode) {
      if (want === 'hero') placeInHero(); else placeInIntro();
    }

    // During petal flight (opening visible but animating): yield main thread completely
    if (mode === 'intro' && intro.dataset.stage && intro.dataset.stage !== 'closed') {
      handoffToFlight();
      last = now; return;
    }

    resizeCurrent(false);
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    const off = motionOff();
    if (!off) t += dt;

    if (mode === 'intro') {
      if (intro.dataset.nebulaPainted === '1') {
        const szKey = canvas.width + 'x' + canvas.height;
        if (intro.dataset.nebulaSize === szKey) { last = now; return; }
        delete intro.dataset.nebulaPainted;
      }
      smoothPtr.lerp(ptr, 0.06);
      nebulaMat.uniforms.uTime.value = t;
      nebulaMat.uniforms.uMouse.value.copy(smoothPtr);
      if (!seqDone && !seqStatic) updateMorph((now - seqStart) / 1000, t, now);
      stars.material.uniforms.uTime.value = t;
      orbitGroup.rotation.y = smoothPtr.x * 0.14;
      orbitGroup.rotation.z = smoothPtr.y * -0.08;
      for (const m of iCrystals) {
        const u = m.userData;
        if (!off) { m.rotation.x += dt * (0.28 + u.spin * 4); m.rotation.y += dt * (0.4 + u.spin * 5); }
        u.spin *= 0.94;
        const target = (m === hovered ? 1.38 : 1) + Math.min(0.5, u.spin * 1.4);
        m.scale.lerp(new THREE.Vector3(target, target, target), 0.14);
        if (u.anchor) m.position.y = u.base.y + Math.sin(t * u.speed + u.phase) * 0.18;
        else {
          const o = orbits[u.orbitIdx];
          const a = u.angle + (off ? 0 : t * u.speed);
          m.position.set(Math.cos(a) * o.radius, Math.sin(a) * o.radius * o.ratio, 0);
        }
      }
      let alive = false;
      for (let i = 0; i < maxBurst; i++) {
        const p = bParts[i];
        if (p.life <= 0) continue;
        alive = true; p.life -= dt * 0.8;
        bPos[i * 3] += p.vx * dt; bPos[i * 3 + 1] += p.vy * dt; bPos[i * 3 + 2] += p.vz * dt;
        p.vx *= 0.975; p.vy *= 0.975; p.vz *= 0.975;
        if (p.life <= 0) bPos[i * 3 + 1] = -999;
      }
      if (alive) bGeo.attributes.position.needsUpdate = true;
      iCam.position.x += (smoothPtr.x * 0.55 - iCam.position.x) * 0.05;
      iCam.position.y += (smoothPtr.y * 0.35 - iCam.position.y) * 0.05;
      iCam.lookAt(0, 0.05, 0);
      renderer.setClearColor(0x070a1c, 1);
      if (intro.dataset.nebulaPainted !== '1') {
        composer.render();
        intro.dataset.nebulaPainted = '1';
        intro.dataset.nebulaSize = canvas.width + 'x' + canvas.height;
      }
    } else {
      // Hero mode: only render while hero is inside viewport
      const hr = heroSpace.getBoundingClientRect();
      if (hr.bottom < 0 || hr.top > innerHeight || hr.height < 2) return;
      const vTmp = new THREE.Vector3(), dTmp = new THREE.Vector3();
      const unproj = (sx, sy, zPlane, out) => {
        const wr = heroWrap.getBoundingClientRect();
        const nx = ((sx - wr.left) / Math.max(1, wr.width)) * 2 - 1;
        const ny = -((sy - wr.top) / Math.max(1, wr.height)) * 2 + 1;
        vTmp.set(nx, ny, 0.5).unproject(hCam);
        dTmp.copy(vTmp).sub(hCam.position).normalize();
        const dist = (zPlane - hCam.position.z) / (dTmp.z || -1);
        return out.copy(hCam.position).addScaledVector(dTmp, dist);
      };
      hCam.position.x += (hPtrX * 0.32 - hCam.position.x) * 0.08;
      hCam.position.y += (hPtrY * 0.22 - hCam.position.y) * 0.08;
      hCam.lookAt(0, 0, 0);
      hCam.updateMatrixWorld();
      hGroup.rotation.set(0, 0, 0);
      hGroup.position.set(0, 0, 0);
      hNMat.uniforms.uTime.value = t;
      gMat.uniforms.uTime.value = t;
      hGroup.scale.setScalar(Math.min(1, Math.max(0.5, hCam.aspect * 1.25)));
      if (!off) hGroup.rotation.set(0, 0, t * 0.028 + hPtrX * 0.05);
      if (portraitEl) {
        const pr = portraitEl.getBoundingClientRect();
        if (pr.width > 10) {
          const pcx = pr.left + pr.width / 2, pcy = pr.top + pr.height / 2;
          unproj(pcx, pcy, 0, hGroup.position);
        }
      }
      hGroup.updateMatrixWorld(true);
      if (!off && hClientX > -900 && performance.now() - hPtrMovedAt < 200) {
        const wPos = unproj(hClientX, hClientY, 0, new THREE.Vector3());
        const lPos = hGroup.worldToLocal(wPos);
        if (lastLPx !== null) {
          const dx = lPos.x - lastLPx, dy = lPos.y - lastLPy;
          heroVx = Math.max(-0.9, Math.min(0.9, heroVx * 0.5 + dx * 0.5));
          heroVy = Math.max(-0.9, Math.min(0.9, heroVy * 0.5 + dy * 0.5));
        }
        lastLPx = lPos.x; lastLPy = lPos.y;
        hNMat.uniforms.uPtr.value.set(lPos.x, lPos.y, 0);
      } else {
        lastLPx = null;
      }
      heroVx *= 0.90; heroVy *= 0.90;
      hNMat.uniforms.uVel.value.set(heroVx, heroVy);
      renderer.setClearColor(0x000000, 0);
      renderer.clear(true, true, false);
    }
  }

  raf = requestAnimationFrame(tick);
}

try { boot(); } catch (_) { /* Original 2D cosmos & CSS bubbles remain as fallback */ }
