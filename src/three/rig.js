/*
 * Where the camera stands as you walk. Each stop has a wide (landscape) and a tall (portrait) framing;
 * anything in between is blended by the window's shape. Units: metres, x east, y into the house, z up.
 *   cam, look   positions     fov  vertical field of view     sx, sy  lens shift (share of the frame)
 *   mood        0 morning, 1 afternoon, 2 evening, 3 night    ex  exposure
 */
const K = (p, wide, tall, common) => ({ p, wide: { ...common, ...wide }, tall: { ...common, ...tall } });

export const WALK = [
  // the doorstep
  K(
    0,
    { cam: [0, -7.9, 1.5], look: [0, 0, 1.5], fov: 34.5, sx: 0.165, sy: -0.055 },
    { cam: [0, -9.6, 1.5], look: [0, 0, 1.5], fov: 56, sx: 0, sy: -0.165 },
    { mood: 0, ex: 1.12 },
  ),
  K(
    0.045,
    { cam: [0, -7.4, 1.5], look: [0, 0, 1.5], fov: 34.5, sx: 0.16, sy: -0.052 },
    { cam: [0, -9.0, 1.5], look: [0, 0, 1.5], fov: 56, sx: 0, sy: -0.16 },
    { mood: 0, ex: 1.12 },
  ),
  K(
    0.15,
    { cam: [0, -1.9, 1.5], look: [0, 4, 1.5], fov: 40, sx: 0.03, sy: -0.02 },
    { cam: [0, -2.4, 1.5], look: [0, 4, 1.5], fov: 56, sx: 0, sy: -0.05 },
    { mood: 0, ex: 1.16 },
  ),
  // living room, morning
  K(
    0.225,
    { cam: [0.75, 0.95, 1.5], look: [-2.2, 5.9, 1.3], fov: 47, sx: 0.02, sy: 0 },
    { cam: [0.7, 0.9, 1.5], look: [-2.4, 6.1, 1.2], fov: 62, sx: 0, sy: 0.1 },
    { mood: 0, ex: 1.46 },
  ),
  K(
    0.3,
    { cam: [1.2, 1.35, 1.48], look: [-2.75, 5.35, 1.22], fov: 47, sx: 0.055, sy: 0 },
    { cam: [0.95, 1.1, 1.46], look: [-3.0, 5.7, 1.05], fov: 63, sx: 0, sy: 0.13 },
    { mood: 0.06, ex: 1.52 },
  ),
  K(
    0.37,
    { cam: [1.0, 2.35, 1.46], look: [-2.9, 5.9, 1.2], fov: 47, sx: 0.05, sy: 0 },
    { cam: [0.9, 1.8, 1.45], look: [-2.9, 6.0, 1.05], fov: 62, sx: 0, sy: 0.12 },
    { mood: 0.18, ex: 1.5 },
  ),
  K(
    0.425,
    { cam: [0.1, 5.3, 1.5], look: [0, 11, 1.5], fov: 46, sx: 0, sy: 0 },
    { cam: [0.05, 5.0, 1.5], look: [0, 11, 1.5], fov: 60, sx: 0, sy: 0.04 },
    { mood: 0.75, ex: 1.32 },
  ),
  // reception, afternoon
  K(
    0.49,
    { cam: [-1.0, 8.35, 1.5], look: [2.9, 12.2, 1.32], fov: 48, sx: -0.05, sy: 0 },
    { cam: [-1.1, 7.95, 1.52], look: [2.5, 12.1, 1.2], fov: 62, sx: 0, sy: 0.13 },
    { mood: 1, ex: 1.36 },
  ),
  K(
    0.56,
    { cam: [-0.75, 9.25, 1.48], look: [3.2, 12.0, 1.3], fov: 48, sx: -0.055, sy: 0 },
    { cam: [-1.0, 8.6, 1.5], look: [2.7, 12.3, 1.18], fov: 62, sx: 0, sy: 0.13 },
    { mood: 1.06, ex: 1.36 },
  ),
  K(
    0.62,
    { cam: [-0.05, 12.0, 1.5], look: [0, 18, 1.5], fov: 46, sx: 0, sy: 0 },
    { cam: [0, 11.6, 1.5], look: [0, 18, 1.5], fov: 60, sx: 0, sy: 0.04 },
    { mood: 1.8, ex: 1.36 },
  ),
  // cafe, late sun and lamps on
  K(
    0.69,
    { cam: [0.85, 14.75, 1.5], look: [-3.3, 18.1, 1.38], fov: 48, sx: 0.045, sy: 0 },
    { cam: [0.8, 14.5, 1.5], look: [-3.0, 18.5, 1.25], fov: 63, sx: 0, sy: 0.13 },
    { mood: 2.1, ex: 1.46 },
  ),
  K(
    0.765,
    { cam: [0.95, 15.75, 1.46], look: [-3.3, 18.7, 1.36], fov: 48, sx: 0.05, sy: 0 },
    { cam: [0.9, 15.2, 1.46], look: [-3.0, 19.0, 1.22], fov: 62, sx: 0, sy: 0.13 },
    { mood: 2.25, ex: 1.5 },
  ),
  K(
    0.83,
    { cam: [0, 18.8, 1.5], look: [0, 24, 1.6], fov: 48, sx: 0, sy: 0 },
    { cam: [0, 18.4, 1.5], look: [0, 24, 1.6], fov: 60, sx: 0, sy: 0.05 },
    { mood: 2.3, ex: 1.5 },
  ),
  // terrace and the swing
  K(
    0.91,
    { cam: [0, 20.3, 1.42], look: [0, 24, 1.62], fov: 49, sx: 0.09, sy: 0 },
    { cam: [0, 19.9, 1.42], look: [0, 24, 1.5], fov: 60, sx: 0, sy: 0.14 },
    { mood: 2.35, ex: 1.5 },
  ),
  K(
    1,
    { cam: [0, 20.75, 1.42], look: [0, 24, 1.64], fov: 48, sx: 0.1, sy: 0 },
    { cam: [0, 20.1, 1.42], look: [0, 24, 1.5], fov: 60, sx: 0, sy: 0.17 },
    { mood: 2.35, ex: 1.5 },
  ),
];

/** Plan view, then the model from above, then inside the finished room. */
export const BUILD = [
  K(
    0,
    { cam: [-1.4, 3.8, 21], look: [-1.4, 3.86, 0], fov: 26, sx: -0.17, sy: 0 },
    { cam: [-1.75, 3.5, 23], look: [-1.75, 3.56, 0], fov: 53, sx: 0, sy: 0.17 },
    { mood: 1, ex: 1.25 },
  ),
  K(
    0.2,
    { cam: [-1.4, 3.8, 20], look: [-1.4, 3.86, 0], fov: 26, sx: -0.17, sy: 0 },
    { cam: [-1.75, 3.5, 22], look: [-1.75, 3.56, 0], fov: 54, sx: 0, sy: 0.17 },
    { mood: 1, ex: 1.25 },
  ),
  K(
    0.42,
    { cam: [6.6, -5.6, 9.6], look: [-1.45, 3.9, 0.7], fov: 43, sx: -0.185, sy: 0 },
    { cam: [7.0, -7.0, 12.4], look: [-1.4, 3.9, 0.5], fov: 70, sx: 0, sy: 0.17 },
    { mood: 1, ex: 1.25 },
  ),
  K(
    0.66,
    { cam: [7.4, -4.5, 7.6], look: [-1.45, 4.0, 0.9], fov: 43.5, sx: -0.18, sy: 0 },
    { cam: [8.2, -5.4, 10.6], look: [-1.4, 4.0, 0.7], fov: 70, sx: 0, sy: 0.17 },
    { mood: 1.05, ex: 1.25 },
  ),
  K(
    0.84,
    { cam: [6.9, -4.7, 6.4], look: [-1.45, 4.05, 1.0], fov: 43.5, sx: -0.18, sy: 0 },
    { cam: [7.6, -5.6, 9.2], look: [-1.4, 4.0, 0.8], fov: 68, sx: 0, sy: 0.17 },
    { mood: 2, ex: 1.5 },
  ),
  K(
    0.91,
    { cam: [6.6, -4.4, 5.9], look: [-1.5, 4.1, 1.05], fov: 43.5, sx: -0.175, sy: 0 },
    { cam: [7.2, -5.2, 8.4], look: [-1.5, 4.1, 0.85], fov: 68, sx: 0, sy: 0.17 },
    { mood: 2, ex: 1.5 },
  ),
  K(
    1,
    { cam: [2.2, 0.0, 1.75], look: [-2.75, 5.35, 1.22], fov: 44, sx: -0.1, sy: 0 },
    { cam: [1.9, -0.4, 1.8], look: [-3.0, 5.6, 1.05], fov: 60, sx: 0, sy: 0.17 },
    { mood: 2, ex: 1.5 },
  ),
];

export const FRONT = {
  wide: { cam: [0, -8.6, 1.5], look: [0, 0, 1.5], fov: 34.5, sx: 0.2, sy: -0.03, mood: 2.35, ex: 1.5 },
  tall: { cam: [0, -9.8, 1.5], look: [0, 0, 1.5], fov: 56, sx: 0, sy: 0.17, mood: 2.35, ex: 1.5 },
};

const KEYS = ['fov', 'sx', 'sy', 'mood', 'ex'];
const mix = (a, b, t) => a + (b - a) * t;

/** Smooth, overshoot-free interpolation (monotone cubic) for one channel. */
function channel(track, get, p) {
  const n = track.length;
  let i = 0;
  while (i < n - 2 && p > track[i + 1].p) i += 1;
  const x0 = track[i].p,
    x1 = track[i + 1].p,
    h = x1 - x0,
    y0 = get(track[i]),
    y1 = get(track[i + 1]),
    d = (y1 - y0) / h;
  const slope = (j) => {
    if (j <= 0 || j >= n - 1) return 0;
    const a = (get(track[j]) - get(track[j - 1])) / (track[j].p - track[j - 1].p),
      b = (get(track[j + 1]) - get(track[j])) / (track[j + 1].p - track[j].p);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const m0 = Math.max(-3 * Math.abs(d), Math.min(3 * Math.abs(d), slope(i))),
    m1 = Math.max(-3 * Math.abs(d), Math.min(3 * Math.abs(d), slope(i + 1)));
  const t = Math.min(1, Math.max(0, (p - x0) / h)),
    t2 = t * t,
    t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * m1;
}

/** How portrait the window is: 0 = landscape framing, 1 = portrait framing. */
export const tallness = (aspect) => {
  const t = Math.min(1, Math.max(0, (1.28 - aspect) / (1.28 - 0.66)));
  return t * t * (3 - 2 * t);
};

export function pose(track, p, aspect, out = { cam: [0, 0, 0], look: [0, 0, 0] }) {
  const k = tallness(aspect);
  const read = (f) =>
    mix(k < 1 ? channel(track, (s) => f(s.wide), p) : 0, k > 0 ? channel(track, (s) => f(s.tall), p) : 0, k);
  for (let a = 0; a < 3; a++) {
    out.cam[a] = read((s) => s.cam[a]);
    out.look[a] = read((s) => s.look[a]);
  }
  for (const key of KEYS) out[key] = read((s) => s[key]);
  return out;
}
export function still(view, aspect, out = { cam: [0, 0, 0], look: [0, 0, 0] }) {
  const k = tallness(aspect),
    { wide: w, tall: t } = view;
  for (let a = 0; a < 3; a++) {
    out.cam[a] = mix(w.cam[a], t.cam[a], k);
    out.look[a] = mix(w.look[a], t.look[a], k);
  }
  for (const key of KEYS) out[key] = mix(w[key], t[key], k);
  return out;
}
