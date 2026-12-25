/*
 * The Anvee house: loads the baked model, owns the renderer and draws one frame on request.
 *
 *   const house = await createHouse(canvas, { quality: 'high' | 'low' });
 *   Object.assign(house.state, { fov, mood, doors, ... });   // see `state` below for everything it takes
 *   house.render(timeSeconds);
 *   house.dispose();
 *
 * Coordinates in this file are the model's own (x east, y into the house, z up) and are
 * converted with `at()`; three.js itself is y-up.
 */
import {
  AdditiveBlending,
  BackSide,
  ClampToEdgeWrapping,
  Color,
  DoubleSide,
  FrontSide,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedMesh,
  LatheGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  NoColorSpace,
  PerspectiveCamera,
  PlaneGeometry,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {
  BOWL_FRAG,
  BOWL_VERT,
  DIYA,
  DIYA_DEFINES,
  FLAME_FRAG,
  FLAME_VERT,
  FRAG_FLOOR,
  FRAG_SKY,
  FRAG_SURFACE,
  HALO_FRAG,
  HALO_VERT,
  SHAFT_FRAG,
  SHAFT_VERT,
  SKY_VERT,
  VERT,
  sharedUniforms,
} from './shaders.js';
import { FABRICS, MOODS, PAINTS } from './looks.js';

export const at = (x, y, z) => new Vector3(x, z, -y);
/** A file of the baked house. The version keeps the model and its light from being cached separately. */
const file = (name) => `/house/${name}?v=${import.meta.env.HOUSE_VERSION}`;
const lin = (hex) => new Color(hex); // three converts sRGB hex to linear working space

async function fetchModel(signal) {
  const res = await fetch(file('house.bin'), { signal });
  if (!res.ok) throw new Error(`house model: ${res.status}`);
  const raw = await res.arrayBuffer();
  const head = new Uint8Array(raw, 0, 2);
  if (head[0] !== 0x1f || head[1] !== 0x8b) return raw; // already unpacked by the server
  return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

async function fetchTexture(url, { repeat = false, mips = true, aniso = 1, flipY = false } = {}) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  const bmp = await createImageBitmap(await res.blob(), {
    ...(flipY && { imageOrientation: 'flipY' }), // left out otherwise: older browsers reject the default's name
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  });
  const t = new Texture(bmp);
  t.flipY = false; // ImageBitmaps ignore the unpack flag, orientation is set above
  t.colorSpace = NoColorSpace; // shaders decode colour themselves
  t.wrapS = t.wrapT = repeat ? RepeatWrapping : ClampToEdgeWrapping;
  t.generateMipmaps = mips;
  t.minFilter = mips ? LinearMipmapLinearFilter : LinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}

/** Lamp positions with halo size and room, in model space. */
const HALOS = [
  [-3.3, 4.35, 2.35, 1.15],
  [-3.0, 4.75, 2.02, 0.85],
  [-3.55, 4.8, 1.86, 0.7],
  [-1.72, 6.55, 1.56, 0.95],
  [3.1, 10.75, 2.5, 0.7],
  [2.5, 10.75, 2.5, 0.7],
  [3.7, 10.75, 2.5, 0.7],
  [3.95, 10.5, 1.44, 0.45],
  [-4.18, 15.6, 2.14, 1.0],
  [-4.18, 17.25, 2.2, 1.0],
  [-4.18, 18.9, 2.14, 1.0],
  [-4.18, 15.76, 0.81, 0.26],
  [-4.18, 17.41, 0.81, 0.26],
  [-4.18, 19.06, 0.81, 0.26],
  [-1.45, 21.75, 0.2, 0.6],
  [-1.72, 22.15, 0.14, 0.45],
  [1.55, 21.95, 0.18, 0.55],
];
const STRINGS = [
  [[-1.7, 20.95, 3.5], [-1.75, 23.8, 3.12], 0.34, 9],
  [[1.7, 20.95, 3.5], [1.75, 23.8, 3.12], 0.34, 9],
  [[-1.75, 23.95, 3.12], [-4.4, 26.2, 2.7], 0.3, 8],
  [[1.75, 23.95, 3.12], [4.4, 26.2, 2.7], 0.3, 8],
];

export async function createHouse(canvas, { quality = 'high', dpr = 1, signal } = {}) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: true,
    depth: true,
    stencil: false,
    powerPreference: 'high-performance',
  });
  if (!gl) throw Object.assign(new Error('WebGL 2 is not available'), { code: 'NO_WEBGL' });
  const renderer = new WebGLRenderer({ canvas, context: gl, antialias: true });
  renderer.autoClear = false;
  renderer.info.autoReset = false;
  const low = quality === 'low';
  const res = low ? 1024 : 2048;
  const aniso = Math.min(low ? 4 : 8, renderer.capabilities.getMaxAnisotropy());

  const scene = new Scene();
  const root = new Group();
  scene.add(root);
  const camera = new PerspectiveCamera(40, 1, 0.05, 120);
  const U = sharedUniforms();
  U.uEnvHi.value = new Color();
  U.uEnvLo.value = new Color();
  U.uEnvWin.value = new Color();
  U.uBalance.value = new Vector3(1, 1, 1);
  const LM = {
    arch: { uLA: { value: null }, uLB: { value: null }, uSA: { value: 1 }, uSB: { value: 1 } },
    furn: { uLA: { value: null }, uLB: { value: null }, uSA: { value: 1 }, uSB: { value: 1 } },
  };
  const light = {}; // mood -> { arch, furn }
  let meta = null;
  let dead = false;
  const trash = [];

  /* ---- assets: geometry, surfaces and the first light arrive together; other times of day stream in after */
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const loadLight = async (mood) => {
    if (light[mood]) return light[mood];
    const [arch, furn] = await Promise.all(
      ['arch', 'furn'].map((a) => fetchTexture(file(`${a}-${mood}-${res}.avif`), { mips: false })),
    );
    if (dead) {
      arch.dispose();
      furn.dispose();
      throw new Error('disposed');
    }
    trash.push(arch, furn);
    renderer.initTexture(arch);
    renderer.initTexture(furn);
    light[mood] = { arch, furn };
    return light[mood];
  };
  const tex = (n, o) => fetchTexture(file(`${n}.avif`), { repeat: true, aniso, ...o });
  const [model, metaJson, wood, boucle, terrazzo, rug, leaves, rangoli, plaster] = await Promise.all([
    fetchModel(signal).then((b) => loader.parseAsync(b, '')),
    fetch(file('meta.json')).then((r) => r.json()),
    tex('wood'),
    tex('boucle'),
    tex('terrazzo'),
    tex('rug', { repeat: false }),
    tex('leaves', { repeat: false, flipY: true }),
    tex('rangoli', { repeat: false }),
    tex('plaster'),
    loadLight('morning'),
  ]);
  meta = metaJson;
  trash.push(wood, boucle, terrazzo, rug, leaves, rangoli, plaster);
  const rang = { value: 0 };

  /* ---- materials */
  const reflectRT = new WebGLRenderTarget(4, 4, {
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
    generateMipmaps: true,
    depthBuffer: true,
  });
  trash.push(reflectRT);
  const F = { uReflect: { value: reflectRT.texture }, uReflectOn: { value: 1 } };
  const tints = Object.fromEntries(Object.entries(PAINTS).map(([k, hex]) => [k, { value: lin(hex) }]));
  const fabric = { value: lin(FABRICS.kesar) };
  const mats = [];
  const mat = (atlas, defines, extra = {}, opts = {}) => {
    const m = new ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: opts.frag ?? FRAG_SURFACE,
      defines,
      uniforms: {
        ...U,
        ...LM[atlas],
        uTex: { value: null },
        uGoboTex: { value: leaves },
        uTint: { value: new Color(1, 1, 1) },
        ...extra,
      },
      side: opts.side ?? FrontSide,
      vertexColors: Boolean(opts.color),
    });
    mats.push(m);
    return m;
  };
  const cache = new Map();
  const pick = (atlas, part, cls, key) => {
    const id = [atlas, cls, key, part.startsWith('facade'), part === 'floor_front'].join();
    if (cache.has(id)) return cache.get(id);
    const front = part === 'facade';
    const make = {
      paint: () =>
        mat(
          atlas,
          { PAINT: 1, ...(front ? { GOBO: 1 } : {}) },
          { uTint: tints[key] ?? tints.living, uTex: { value: plaster } },
        ),
      floor: () =>
        mat(
          atlas,
          part === 'floor_front' ? { GOBO: 1, RANGOLI: 1, ...DIYA_DEFINES } : {},
          { ...F, uTex: { value: terrazzo }, uRangTex: { value: rangoli }, uRang: rang },
          { frag: FRAG_FLOOR },
        ),
      wood: () => mat(atlas, { WOOD: 1 }, { uTex: { value: wood } }, { color: true }),
      soft: () => mat(atlas, { SOFT: 1 }, { uTex: { value: boucle } }, { color: true }),
      fabric: () => mat(atlas, { FABRIC: 1 }, { uTex: { value: boucle }, uTint: fabric }),
      rug: () => mat(atlas, { RUG: 1 }, { uTex: { value: rug } }),
      matte: () => mat(atlas, { MATTE: 1 }, {}, { color: true }),
      metal: () => mat(atlas, { METAL: 1 }),
      linen: () => mat(atlas, { LINEN: 1, DRAPE: 1 }, { uTint: { value: lin('#efe6d8') } }, { side: DoubleSide }),
      leaf: () => mat(atlas, { LEAF: 1, SWAY: 1 }, {}, { side: DoubleSide }),
      glow: () => mat(atlas, { GLOW: 1 }),
      cut: () => mat(atlas, { CUT: 1 }, { uTint: { value: new Color('#3a1431').convertLinearToSRGB() } }),
    }[cls];
    const m = make();
    cache.set(id, m);
    return m;
  };

  /* ---- scene graph: one mesh per part, doors and swing on pivots */
  const parts = [];
  const pivots = {
    door_l: { p: at(-1.1, 0.5, 0) },
    door_r: { p: at(1.1, 0.5, 0) },
    swing: { p: at(0, 23.9, 2.96) },
  };
  for (const v of Object.values(pivots)) {
    v.g = new Group();
    v.g.position.copy(v.p);
    v.i = new Group();
    v.i.position.copy(v.p).negate();
    v.g.add(v.i);
    root.add(v.g);
  }
  for (const node of [...model.scene.children]) {
    const [atlas, part, cls, key] = (node.userData.name ?? node.name).split('|');
    node.material = pick(atlas, part, cls, key);
    node.matrixAutoUpdate = false;
    node.updateMatrix();
    node.geometry.computeBoundingSphere();
    if (cls === 'floor') node.renderOrder = 5;
    (pivots[part]?.i ?? root).add(node);
    parts.push({ node, part, cls });
  }
  const show = (test) =>
    parts.forEach((p) => {
      p.node.visible = test(p);
    });

  /* ---- sky */
  const S = {
    uZen: { value: new Color() },
    uHor: { value: new Color() },
    uGround: { value: new Color() },
    uSunCol: { value: new Color() },
    uSunDir: { value: new Vector3(0, 1, 0) },
    uStars: { value: 0 },
    uMoon: { value: 0 },
    uTime: U.uTime,
    uExposure: U.uExposure,
  };
  const skyMat = new ShaderMaterial({
    vertexShader: SKY_VERT,
    fragmentShader: FRAG_SKY,
    uniforms: S,
    side: BackSide,
    depthWrite: false,
  });
  const sky = new Mesh(new SphereGeometry(60, 32, 20), skyMat);
  sky.frustumCulled = false;
  sky.renderOrder = 9;
  scene.add(sky);
  trash.push(skyMat, sky.geometry);

  /* ---- halos + string lights (one instanced draw) */
  const pts = [],
    cols = [];
  HALOS.forEach(([x, y, z, r]) => {
    const p = at(x, y, z);
    pts.push(p.x, p.y, p.z, r);
    cols.push(1, 0.55, 0.22);
  });
  STRINGS.forEach(([a, b, sag, n]) => {
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const p = at(
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        a[2] + (b[2] - a[2]) * t - sag * 4 * t * (1 - t),
      );
      pts.push(p.x, p.y, p.z, 0.2, p.x, p.y, p.z, 0.035);
      cols.push(0.75, 0.4, 0.16, 6, 4.4, 2.8);
    }
  });
  const quad = new PlaneGeometry(2, 2);
  const haloGeo = new InstancedBufferGeometry();
  haloGeo.index = quad.index;
  haloGeo.setAttribute('position', quad.attributes.position);
  haloGeo.setAttribute('aHalo', new InstancedBufferAttribute(new Float32Array(pts), 4));
  haloGeo.setAttribute('aCol', new InstancedBufferAttribute(new Float32Array(cols), 3));
  haloGeo.instanceCount = pts.length / 4;
  const haloMat = new ShaderMaterial({
    vertexShader: HALO_VERT,
    fragmentShader: HALO_FRAG,
    uniforms: { uPower: { value: 0 }, uTime: U.uTime },
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const halos = new Mesh(haloGeo, haloMat);
  halos.frustumCulled = false;
  halos.renderOrder = 20;
  scene.add(halos);
  trash.push(haloGeo, haloMat, quad);

  /* ---- sun shafts: slices of each window pushed along the light */
  const shaftGroup = (windows, x, dir) => {
    const n = low ? 9 : 16,
      off = [];
    windows.forEach((y) => {
      for (let i = 0; i < n; i++) {
        const k = (i + 0.35) / n;
        const l = k * 4.6;
        off.push(x + dir.x * l, dir.y * l, -y + dir.z * l, k);
      }
    });
    const g = new InstancedBufferGeometry();
    g.index = quad.index;
    g.setAttribute('position', quad.attributes.position);
    g.setAttribute('aOff', new InstancedBufferAttribute(new Float32Array(off), 4));
    g.instanceCount = off.length / 4;
    const m = new ShaderMaterial({
      vertexShader: SHAFT_VERT,
      fragmentShader: SHAFT_FRAG,
      uniforms: { uCol: { value: new Color('#ffd7a6') }, uPower: { value: 0 } },
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    });
    const mesh = new Mesh(g, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = 15;
    scene.add(mesh);
    trash.push(g, m);
    return { mesh, m, n };
  };
  const shafts = {
    living: shaftGroup([2.45, 5.15], 2.6, new Vector3(-0.8, -0.454, -0.39)),
    office: shaftGroup([9.15, 11.85], -2.6, new Vector3(0.714, -0.588, -0.38)),
  };

  /* ---- dust in the morning sun */
  const nd = low ? 90 : 170,
    dp = new Float32Array(nd * 3);
  for (let i = 0; i < nd; i++) {
    const a = (i * 0.61803) % 1,
      b = (i * 0.41421) % 1,
      c = (i * 0.73205) % 1;
    const p = at(-4.6 + 6.8 * a, 1.2 + 5.4 * b, 0.3 + 2.6 * c);
    dp.set([p.x, p.y, p.z], i * 3);
  }
  const dg = new InstancedBufferGeometry();
  dg.index = quad.index;
  dg.setAttribute('position', quad.attributes.position);
  dg.setAttribute('aP', new InstancedBufferAttribute(dp, 3));
  dg.instanceCount = nd;
  const dustMat = new ShaderMaterial({
    vertexShader: /* glsl */ `attribute vec3 aP; uniform float uTime; varying vec2 vQ; varying float vA; void main(){ vQ = position.xy; float s = dot(aP, vec3(3.1,1.7,2.3)); vec3 p = aP + vec3(sin(uTime*.17 + s), sin(uTime*.11 + s*2.)*.7, cos(uTime*.13 + s*1.3))*.32; vA = .35 + .65*pow(.5 + .5*sin(uTime*.6 + s*9.), 3.); vec4 mv = viewMatrix*vec4(p, 1.); mv.xy += position.xy*.011; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: /* glsl */ `varying vec2 vQ; varying float vA; uniform float uPower; void main(){ gl_FragColor = vec4(vec3(1.,.86,.66)*vA*uPower*smoothstep(1., .2, length(vQ)), 1.); }`,
    uniforms: { uTime: U.uTime, uPower: { value: 0 } },
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const dust = new Mesh(dg, dustMat);
  dust.frustumCulled = false;
  dust.renderOrder = 16;
  scene.add(dust);
  trash.push(dg, dustMat);

  /* ---- diyas: clay bowls and flames around the rangoli. In `root`, so the floor reflects them */
  const lamps = new Group();
  lamps.visible = false;
  root.add(lamps);
  const profile = [
    [0, 0],
    [0.03, 0],
    [0.053, 0.014],
    [0.06, 0.032],
    [0.053, 0.031],
    [0.032, 0.016],
    [0, 0.014],
  ].map(([x, y]) => new Vector2(x, y));
  const bowlGeo = new LatheGeometry(profile, 20);
  const bowlMat = new ShaderMaterial({
    vertexShader: BOWL_VERT,
    fragmentShader: BOWL_FRAG,
    uniforms: { uDiya: U.uDiya, uExposure: U.uExposure },
    side: DoubleSide,
  });
  const bowls = new InstancedMesh(bowlGeo, bowlMat, DIYA.count);
  const flame = new Float32Array(DIYA.count * 4);
  for (let i = 0; i < DIYA.count; i++) {
    const a = (i / DIYA.count) * Math.PI * 2,
      x = Math.cos(a) * DIYA.ring,
      z = DIYA.z + Math.sin(a) * DIYA.ring;
    bowls.setMatrixAt(i, new Matrix4().makeTranslation(x, 0.001, z));
    flame.set([x, 0.07, z, i], i * 4);
  }
  const flameGeo = new InstancedBufferGeometry();
  flameGeo.index = quad.index;
  flameGeo.setAttribute('position', quad.attributes.position);
  flameGeo.setAttribute('aFlame', new InstancedBufferAttribute(flame, 4));
  flameGeo.instanceCount = DIYA.count;
  const flameMat = new ShaderMaterial({
    vertexShader: FLAME_VERT,
    fragmentShader: FLAME_FRAG,
    defines: { DIYA_STEPS: (DIYA.count + 2).toFixed(1) },
    uniforms: { uTime: U.uTime, uDiya: U.uDiya },
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
  const flames = new Mesh(flameGeo, flameMat);
  flames.renderOrder = 21;
  bowls.frustumCulled = flames.frustumCulled = false;
  lamps.add(bowls, flames);
  trash.push(bowls, bowlGeo, bowlMat, flameGeo, flameMat);

  /* ---- plan drawing for the process section (set later) */
  const extras = new Group();
  scene.add(extras);

  /* ---- state */
  const state = {
    cam: new Vector3(0, 1.5, 7.6),
    look: new Vector3(0, 1.5, 0),
    fov: 34,
    sx: 0,
    sy: 0,
    mood: 0,
    exposure: 1,
    doors: 0,
    rangoli: 0,
    mode: 'walk',
    shaft: 1,
    reflect: 1,
    bg: null,
    balance: [1, 1, 1], // white balance, as a camera would set it for lamplight
    diya: 0, // 0 to 1 lights the oil lamps on the doorstep one by one
  };
  const size = { w: 1, h: 1 };
  const cA = new Color(),
    cB = new Color();
  const mixCol = (target, a, b, t) => target.copy(cA.set(a)).lerp(cB.set(b), t);
  const names = MOODS.map((m) => m.id);

  function applyMood(m) {
    const i = Math.min(names.length - 2, Math.max(0, Math.floor(m)));
    let t = Math.min(1, Math.max(0, m - i));
    let a = names[i],
      b = names[i + 1];
    // until a time of day has streamed in, stay on the nearest one that has
    if (!light[a])
      a =
        names
          .slice(0, i + 1)
          .reverse()
          .find((n) => light[n]) ?? 'morning';
    if (!light[b]) {
      b = a;
    }
    for (const k of ['arch', 'furn']) {
      LM[k].uLA.value = light[a][k];
      LM[k].uLB.value = light[b][k];
      LM[k].uSA.value = meta[`${k}_${a}`];
      LM[k].uSB.value = meta[`${k}_${b}`];
    }
    U.uMix.value = t;
    const A = MOODS[i],
      B = MOODS[i + 1];
    const n = (k) => A[k] + (B[k] - A[k]) * t;
    mixCol(U.uEnvHi.value, A.envHi, B.envHi, t).multiplyScalar(n('envK'));
    mixCol(U.uEnvLo.value, A.envLo, B.envLo, t).multiplyScalar(n('envK'));
    mixCol(U.uEnvWin.value, A.envWin, B.envWin, t).multiplyScalar(n('envW'));
    mixCol(S.uZen.value, A.zen, B.zen, t).multiplyScalar(n('skyK'));
    mixCol(S.uHor.value, A.hor, B.hor, t).multiplyScalar(n('skyK'));
    mixCol(S.uGround.value, A.ground, B.ground, t).multiplyScalar(n('skyK'));
    mixCol(S.uSunCol.value, A.sunCol, B.sunCol, t).multiplyScalar(n('sunK'));
    S.uSunDir.value
      .set(...A.sunDir)
      .lerp(cV.set(...B.sunDir), t)
      .normalize();
    S.uStars.value = n('stars');
    S.uMoon.value = n('stars');
    U.uLamp.value = n('lamp');
    U.uGobo.value = n('gobo');
    haloMat.uniforms.uPower.value = n('lamp') * 0.62;
    shafts.living.m.uniforms.uPower.value = Math.max(0, 1 - Math.abs(m)) * 0.052 * (16 / shafts.living.n) * state.shaft;
    shafts.office.m.uniforms.uPower.value =
      Math.max(0, 1 - Math.abs(m - 1) * 1.4) * 0.04 * (16 / shafts.office.n) * state.shaft;
    dustMat.uniforms.uPower.value = Math.max(0, 1 - Math.abs(m) * 0.9) * 0.5 * state.shaft;
  }
  const cV = new Vector3();
  let buildK = 1;

  /**
   * The hour that can be shown when `wanted` is asked for. If its light is still downloading, stay at the latest one
   * that has arrived, then let time run on until it catches up.
   */
  let hour = 0,
    waiting = false;
  function settle(wanted, dt) {
    let goal = wanted;
    if (!light[names[Math.round(wanted)]]) {
      goal = Math.round(wanted) - 1;
      while (goal > 0 && !light[names[goal]]) goal -= 1;
      goal = Math.max(0, goal);
      waiting = true;
    }
    hour = waiting ? hour + (goal - hour) * (1 - Math.exp(-2.6 * dt)) : wanted;
    if (goal === wanted && Math.abs(goal - hour) < 0.02) waiting = false;
    return hour;
  }

  function visibility() {
    const y = -state.cam.z;
    if (state.mode === 'build') {
      show(
        ({ part, cls }) =>
          buildK > 0 &&
          (part === 'living' ||
            part === 'living_f' ||
            part === 'living_glow' ||
            part === 'floor_living' ||
            cls === 'cut'),
      );
      haloGeo.instanceCount = 4; // only this room's lamps
      sky.visible = false;
      halos.visible = U.uLamp.value > 0.02;
      dust.visible = false;
      shafts.living.mesh.visible = shafts.office.mesh.visible = false;
      return;
    }
    show(({ part, cls }) => {
      if (cls === 'cut') return false;
      if (part === 'facade' || part === 'floor_front') return y < 0.9;
      if (part.startsWith('door')) return y < 1.9;
      if (part.startsWith('living') || part === 'floor_living') return y < 7.6;
      if (part.startsWith('office')) return y < 14.2;
      return true;
    });
    haloGeo.instanceCount = pts.length / 4;
    sky.visible = true;
    halos.visible = U.uLamp.value > 0.02;
    dust.visible = y > -3 && y < 7.4 && dustMat.uniforms.uPower.value > 0.01;
    shafts.living.mesh.visible = y > -4 && y < 7.2 && shafts.living.m.uniforms.uPower.value > 0.001;
    shafts.office.mesh.visible = y > 5 && y < 14 && shafts.office.m.uniforms.uPower.value > 0.001;
  }

  function placeCamera() {
    camera.fov = state.fov;
    camera.aspect = size.w / size.h;
    camera.position.copy(state.cam);
    // keep verticals vertical: aim level, then shift the lens (as an architectural photographer would)
    cV.copy(state.look).sub(state.cam);
    const flat = Math.hypot(cV.x, cV.z) || 1;
    const pitch = state.level === false ? 0 : cV.y / flat;
    if (state.level === false) camera.lookAt(state.look);
    else camera.lookAt(state.look.x, state.cam.y, state.look.z);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    const e = camera.projectionMatrix.elements;
    e[8] -= 2 * state.sx;
    e[9] -= 2 * state.sy - pitch / Math.tan((state.fov * Math.PI) / 360);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  function render(time) {
    if (dead) return;
    renderer.info.reset();
    U.uTime.value = time;
    U.uExposure.value = state.exposure;
    U.uBalance.value.fromArray(state.balance);
    U.uDiya.value = state.mode === 'walk' ? state.diya : 0;
    lamps.visible = U.uDiya.value > 0;
    rang.value = state.rangoli;
    U.uBuild.value = state.mode === 'build' ? 1 : 0;
    const d = state.doors;
    pivots.door_l.g.rotation.y = d * 2.55;
    pivots.door_r.g.rotation.y = -d * 2.55;
    pivots.swing.g.rotation.x = Math.sin(time * 1.25) * 0.075;
    applyMood(state.mood);
    visibility();
    placeCamera();
    const floors = parts.filter((p) => p.cls === 'floor' && p.node.visible);
    F.uReflectOn.value = state.reflect;
    if (state.reflect > 0.5) {
      floors.forEach((p) => {
        p.node.visible = false;
      });
      const keep = [halos.visible, dust.visible, shafts.living.mesh.visible, shafts.office.mesh.visible];
      dust.visible = shafts.living.mesh.visible = shafts.office.mesh.visible = false;
      root.scale.y = -1;
      halos.scale.y = 1;
      sky.scale.y = -1;
      halos.visible = false;
      root.updateMatrixWorld(true);
      sky.updateMatrixWorld(true);
      F.uReflectOn.value = 0;
      renderer.setRenderTarget(reflectRT);
      renderer.setClearColor(0x000000, 1);
      renderer.clear();
      renderer.render(scene, camera);
      root.scale.y = 1;
      sky.scale.y = 1;
      root.updateMatrixWorld(true);
      sky.updateMatrixWorld(true);
      [halos.visible, dust.visible, shafts.living.mesh.visible, shafts.office.mesh.visible] = keep;
      floors.forEach((p) => {
        p.node.visible = true;
      });
      F.uReflectOn.value = 1;
      renderer.setRenderTarget(null);
    }
    renderer.setClearColor(state.bg ?? 0x000000, 1);
    renderer.clear();
    renderer.render(scene, camera);
  }

  function resize(w, h, ratio = dpr) {
    size.w = Math.max(1, w);
    size.h = Math.max(1, h);
    renderer.setPixelRatio(ratio);
    renderer.setSize(size.w, size.h, false);
    const k = (low ? 0.4 : 0.5) * ratio;
    reflectRT.setSize(Math.max(2, Math.round(size.w * k)), Math.max(2, Math.round(size.h * k)));
  }

  return {
    state,
    size,
    camera,
    renderer,
    scene,
    extras,
    uniforms: U,
    parts,
    pivots,
    render,
    resize,
    settle,
    /** Stream the remaining times of day, nearest first. */
    async loadMoods(order = ['noon', 'evening', 'night'], onEach) {
      for (const m of order) {
        await loadLight(m);
        onEach?.(m);
      }
    },
    hasMood: (id) => Boolean(light[id]),
    paint(room, hex) {
      tints[room]?.value.set(hex);
    },
    paintTarget: (room) => tints[room]?.value,
    fabric(hex) {
      fabric.value.set(hex);
    },
    fabricTarget: () => fabric.value,
    /** Screen position (CSS px) of a model-space point with the current camera. */
    project(x, y, z, out = {}) {
      cV.copy(at(x, y, z))
        .applyMatrix4(camera.matrixWorldInverse)
        .applyMatrix4(camera.projectionMatrix);
      out.x = (cV.x * 0.5 + 0.5) * size.w;
      out.y = (-cV.y * 0.5 + 0.5) * size.h;
      out.z = cV.z;
      return out;
    },
    /** In the drawing-to-room model, keep the room hidden until there is something to show. */
    setBuildVisible(k) {
      buildK = k;
    },
    compile: () => renderer.compileAsync(scene, camera).catch(() => {}),
    dispose() {
      if (dead) return;
      dead = true;
      parts.forEach((p) => p.node.geometry.dispose());
      mats.forEach((m) => m.dispose());
      trash.forEach((t) => t.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
