import { clamp } from './ticker';

/** How far the phone is tilted from the way it is usually held, -0.5..0.5. `live` once a reading arrives. */
export const tilt = { x: 0, y: 0, live: false };
let started = false,
  rest = null;

/**
 * Lets people look around by tilting an Android phone. iPhones ask for permission first, which is not
 * worth interrupting anyone for, so there the view follows scrolling alone.
 */
export function listenForTilt() {
  if (started || typeof window === 'undefined' || typeof DeviceOrientationEvent === 'undefined') return;
  if (typeof DeviceOrientationEvent.requestPermission === 'function' || !window.matchMedia('(pointer: coarse)').matches)
    return;
  started = true;
  window.addEventListener(
    'deviceorientation',
    (e) => {
      if (e.gamma === null || e.beta === null) return;
      const wide = window.innerWidth > window.innerHeight,
        x = wide ? e.beta : e.gamma,
        y = wide ? e.gamma : e.beta;
      if (!rest || Math.abs(x - rest.x) > 60) rest = { x, y };
      rest.x += (x - rest.x) * 0.008;
      rest.y += (y - rest.y) * 0.008; // settle into however the phone is being held
      tilt.x = clamp((x - rest.x) / 32, -0.5, 0.5);
      tilt.y = clamp((y - rest.y) / 32, -0.5, 0.5);
      tilt.live = true;
    },
    { passive: true },
  );
}
