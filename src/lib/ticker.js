/** One animation loop for the whole site. Callbacks run in `order`, lowest first. */
const list = [];
let raf = 0,
  last = 0;

function loop(now) {
  const dt = Math.min(0.1, last ? (now - last) / 1000 : 0.016);
  last = now;
  for (const item of [...list]) item.fn(now / 1000, dt, now);
  raf = list.length ? requestAnimationFrame(loop) : 0;
}

export function onTick(fn, order = 0) {
  const item = { fn, order };
  list.push(item);
  list.sort((a, b) => a.order - b.order);
  if (!raf) {
    last = 0;
    raf = requestAnimationFrame(loop);
  }
  return () => {
    const i = list.indexOf(item);
    if (i >= 0) list.splice(i, 1);
    if (!list.length && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
/** Frame-rate independent easing toward a target. */
export const damp = (a, b, speed, dt) => lerp(a, b, 1 - Math.exp(-speed * dt));
export const smooth = (t) => {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
};
export const span = (v, a, b) => clamp((v - a) / (b - a));
export const calm = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
