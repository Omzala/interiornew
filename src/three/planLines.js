/*
 * The drawing the room grows out of: a measured plan of the living room, drawn as ink ribbons on the
 * floor. Each line knows how far along the pen is, so the whole plan can be drawn by one number.
 */
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, ShaderMaterial } from 'three';

const TAU = Math.PI * 2;
const arc = (cx, cy, r, a0, a1, n = 28, ry = r) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + r * Math.cos(a), cy + ry * Math.sin(a)];
  });
const box = (cx, cy, w, d, rot = 0) =>
  [
    [-w, -d],
    [w, -d],
    [w, d],
    [-w, d],
    [-w, -d],
  ].map(([a, b]) => [
    cx + (a * Math.cos(rot) - b * Math.sin(rot)) / 2,
    cy + (a * Math.sin(rot) + b * Math.cos(rot)) / 2,
  ]);
const X0 = -5.4,
  X1 = 2.6,
  Y0 = 0.62,
  Y1 = 7,
  T = 0.2;

/** [points, start, length of the pen stroke, weight] */
const lines = () => {
  const L = [];
  const add = (pts, at, dur = 0.25, w = 0.022) => L.push([pts, at, dur, w]);
  // walls: outer and inner face, broken at the openings
  add(
    [
      [X0, Y0],
      [X0, Y1],
      [-1.1, Y1],
    ],
    0,
    0.3,
    0.05,
  );
  add(
    [
      [X0 - T, Y0],
      [X0 - T, Y1 + 0.4],
      [-1.1, Y1 + 0.4],
      [-1.1, Y1],
    ],
    0.05,
    0.3,
    0.05,
  );
  add(
    [
      [1.1, Y1],
      [X1, Y1],
      [X1, 5.9],
    ],
    0.2,
    0.15,
    0.05,
  );
  add(
    [
      [1.1, Y1],
      [1.1, Y1 + 0.4],
      [X1 + T, Y1 + 0.4],
      [X1 + T, 5.9],
      [X1, 5.9],
    ],
    0.22,
    0.15,
    0.05,
  );
  add(
    [
      [X1, 4.4],
      [X1, 3.2],
      [X1 + T, 3.2],
      [X1 + T, 4.4],
      [X1, 4.4],
    ],
    0.3,
    0.1,
    0.05,
  );
  add(
    [
      [X1, 1.7],
      [X1, Y0],
      [1.1, Y0],
    ],
    0.32,
    0.1,
    0.05,
  );
  add(
    [
      [X1 + T, 1.7],
      [X1 + T, 0.1],
      [1.1, 0.1],
      [1.1, Y0],
    ],
    0.33,
    0.1,
    0.05,
  );
  add(
    [
      [X0, Y0],
      [-1.1, Y0],
      [-1.1, 0.1],
      [X0 - T, 0.1],
      [X0 - T, Y0],
    ],
    0.3,
    0.14,
    0.05,
  );
  add(
    [
      [X1, 1.7],
      [X1 + T, 1.7],
    ],
    0.35,
    0.04,
    0.05,
  );
  // windows and front door swing
  for (const c of [2.45, 5.15]) {
    add(
      [
        [X1 + 0.07, c - 0.75],
        [X1 + 0.07, c + 0.75],
      ],
      0.4,
      0.08,
    );
    add(
      [
        [X1 + 0.13, c - 0.75],
        [X1 + 0.13, c + 0.75],
      ],
      0.42,
      0.08,
    );
  }
  add([...arc(-1.1, Y0, 1.1, 0, Math.PI / 2), [-1.1, Y0]], 0.42, 0.14);
  add([...arc(1.1, Y0, 1.1, Math.PI, Math.PI / 2), [1.1, Y0]], 0.44, 0.14);
  // sofa
  add(box(-3.3, 6.42, 2.55, 0.96), 0.5, 0.14);
  add(
    [
      [-4.36, 5.94],
      [-4.36, 6.72],
      [-2.24, 6.72],
      [-2.24, 5.94],
    ],
    0.54,
    0.1,
  );
  add(
    [
      [-3.66, 5.94],
      [-3.66, 6.72],
    ],
    0.58,
    0.05,
  );
  add(
    [
      [-2.94, 5.94],
      [-2.94, 6.72],
    ],
    0.59,
    0.05,
  );
  // daybed, round table, chairs, rug
  add(box(-4.78, 4.15, 0.74, 1.86), 0.56, 0.12);
  add(
    [
      [-5.15, 3.42],
      [-4.41, 3.42],
    ],
    0.6,
    0.04,
  );
  add(
    [
      [-5.15, 4.88],
      [-4.41, 4.88],
    ],
    0.61,
    0.04,
  );
  add(arc(-3.2, 4.55, 0.62, 0, TAU, 40), 0.58, 0.12);
  add(arc(-3.2, 4.5, 1.95, 0, TAU, 72, 1.75), 0.62, 0.2, 0.014);
  for (const [cx, cy, a] of [
    [-2.05, 3.35, 3.58],
    [-3.35, 2.75, 2.97],
  ]) {
    add(arc(cx, cy, 0.5, a - 0.35, a + 3.5, 26), 0.66, 0.1);
    add(arc(cx, cy, 0.36, 0, TAU, 28), 0.68, 0.1, 0.014);
  }
  // plants, lamp, screen
  for (const [cx, cy, r] of [
    [-4.98, 6.45, 0.3],
    [1.78, 6.1, 0.42],
  ]) {
    add(arc(cx, cy, r, 0, TAU, 30), 0.72, 0.08);
    for (let i = 0; i < 7; i++)
      add(
        [
          [cx, cy],
          [cx + r * 0.86 * Math.cos(i * 0.9), cy + r * 0.86 * Math.sin(i * 0.9)],
        ],
        0.76 + i * 0.008,
        0.04,
        0.012,
      );
  }
  add(arc(-1.72, 6.55, 0.2, 0, TAU, 22), 0.76, 0.05);
  for (let i = 0; i < 7; i++) add(box(-1.36, 5.62 + i * 0.2, 0.09, 0.05), 0.78 + i * 0.008, 0.03, 0.014);
  // dimension lines
  add(
    [
      [X0, -0.45],
      [X1, -0.45],
    ],
    0.82,
    0.12,
    0.014,
  );
  for (const x of [X0, X1])
    add(
      [
        [x - 0.1, -0.55],
        [x + 0.1, -0.35],
      ],
      0.9,
      0.03,
      0.02,
    );
  add(
    [
      [-6.25, Y0],
      [-6.25, Y1],
    ],
    0.86,
    0.12,
    0.014,
  );
  for (const y of [Y0, Y1])
    add(
      [
        [-6.35, y - 0.1],
        [-6.15, y + 0.1],
      ],
      0.94,
      0.03,
      0.02,
    );
  return L;
};

export function createPlan() {
  const pos = [],
    pen = [],
    idx = [];
  for (const [pts, at, dur, w] of lines()) {
    const len = [0];
    for (let i = 1; i < pts.length; i++)
      len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = len.at(-1) || 1;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(pts.length - 1, i + 1)],
        p = pts[i];
      const d1 = i ? [p[0] - a[0], p[1] - a[1]] : null,
        d2 = i < pts.length - 1 ? [b[0] - p[0], b[1] - p[1]] : null;
      const nrm = (v) => {
        const l = Math.hypot(...v) || 1;
        return [-v[1] / l, v[0] / l];
      };
      const n1 = d1 ? nrm(d1) : nrm(d2),
        n2 = d2 ? nrm(d2) : n1;
      let m = [n1[0] + n2[0], n1[1] + n2[1]];
      const ml = Math.hypot(...m) || 1;
      m = [m[0] / ml, m[1] / ml];
      const k = Math.min(2.2, 1 / Math.max(0.35, m[0] * n1[0] + m[1] * n1[1])) * w * 0.5;
      const t = at + (dur * len[i]) / total;
      const base = pos.length / 3;
      pos.push(p[0] + m[0] * k, 0.012, -(p[1] + m[1] * k), p[0] - m[0] * k, 0.012, -(p[1] - m[1] * k));
      pen.push(t, t);
      if (i < pts.length - 1) idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('aPen', new BufferAttribute(new Float32Array(pen), 1));
  g.setIndex(idx);
  const m = new ShaderMaterial({
    vertexShader:
      'attribute float aPen; varying float vPen; void main(){ vPen = aPen; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }',
    fragmentShader:
      'varying float vPen; uniform float uDraw, uFade; uniform vec3 uInk, uTip; void main(){ if(vPen > uDraw) discard; float tip = smoothstep(uDraw - .035, uDraw, vPen)*step(uDraw, .999); gl_FragColor = vec4(mix(uInk, uTip, tip), uFade); }',
    uniforms: {
      uDraw: { value: 0 },
      uFade: { value: 1 },
      uInk: { value: new Color('#3a1431').convertLinearToSRGB() },
      uTip: { value: new Color('#f0a63c').convertLinearToSRGB() },
    },
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 8;
  return {
    mesh,
    set(draw, fade) {
      m.uniforms.uDraw.value = draw;
      m.uniforms.uFade.value = fade;
      mesh.visible = fade > 0.01 && draw > 0;
    },
    dispose() {
      g.dispose();
      m.dispose();
    },
  };
}
/** Places for the two measurements, in model space. */
export const DIMENSIONS = [
  { at: [-1.4, -0.45, 0], text: '8.0 m' },
  { at: [-6.25, 3.8, 0], text: '6.4 m' },
];
