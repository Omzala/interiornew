/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useRef } from 'react';
import Lenis from 'lenis';
import { calm, onTick } from './ticker';

const Ctx = createContext({ current: null });

/** Eased wheel scrolling on desktop. Touch scrolling stays native, and calm-motion visitors get none of it. */
export function SmoothScroll({ children }) {
  const lenis = useRef(null);
  useEffect(() => {
    if (calm() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;
    const l = new Lenis({ lerp: 0.11, wheelMultiplier: 1, autoRaf: false, anchors: false });
    lenis.current = l;
    const off = onTick((_, __, ms) => l.raf(ms), -10);
    return () => {
      off();
      l.destroy();
      lenis.current = null;
    };
  }, []);
  return <Ctx.Provider value={lenis}>{children}</Ctx.Provider>;
}

export const useScroller = () => {
  const lenis = useContext(Ctx);
  return {
    to(target, { offset = 0, ...how } = {}) {
      const el = typeof target === 'string' ? document.getElementById(target) : target;
      const y = target === 0 ? 0 : el ? el.getBoundingClientRect().top + window.scrollY + offset : null;
      if (y !== null) this.toY(y, how);
    },
    toY(y, { immediate = false, duration = 1.4 } = {}) {
      if (lenis.current) {
        lenis.current.resize(); // it measures the page with a delay, which is too late right after a page change
        lenis.current.scrollTo(y, { immediate, duration, force: true });
      } else window.scrollTo({ top: y, behavior: immediate || calm() ? 'auto' : 'smooth' });
    },
    lock(on) {
      if (lenis.current) {
        if (on) lenis.current.stop();
        else lenis.current.start();
      }
      document.documentElement.classList.toggle('is-locked', on);
    },
  };
};
