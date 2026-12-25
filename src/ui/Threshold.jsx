/* eslint-disable react-refresh/only-export-components */
import { createContext, forwardRef, useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import { useHref, useLocation, useNavigate } from 'react-router-dom';
import { useScroller } from '../lib/scroll';
import { calm } from '../lib/ticker';

/*
 * Moving between pages means walking through a doorway. Three painted arches rise to cover the old
 * page, the route changes behind them, and the new page opens from the inside out.
 * A project window can also be stepped through: its photo grows until it is the next page's hero.
 */
const PAINTS = ['#ecccc0', '#7a2f50', '#2a0f26'];
const Ctx = createContext({ go: () => {}, stepInto: () => {} });
export const useThreshold = () => useContext(Ctx);

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t) => 1 - (1 - t) ** 4;
const nextFrame = () =>
  new Promise((r) => {
    requestAnimationFrame(() => requestAnimationFrame(r));
  });
const animate = (ms, fn) =>
  new Promise((done) => {
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / ms);
      fn(t);
      if (t < 1) requestAnimationFrame(step);
      else done();
    };
    requestAnimationFrame(step);
  });

/** An arched opening centred on (cx), standing on the bottom edge; k = 0 closed, 1 past the screen edges. */
function archPath(k, cx, w, h) {
  const r = k * Math.max(w, h * 0.62) * 1.12,
    top = h - k * (h * 1.2 + r * 0.5),
    y = top + r;
  return `M${cx - r} ${h + 4}V${y}A${r} ${r} 0 0 1 ${cx + r} ${y}V${h + 4}Z`;
}

export function ThresholdProvider({ children }) {
  const layer = useRef(null);
  const busy = useRef(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const scroller = useScroller();
  const wait = useRef(null);

  // resolves once the new route has rendered
  useEffect(() => {
    wait.current?.();
    wait.current = null;
  }, [pathname]);
  const swap = useCallback(
    async (to, state) => {
      const same = new URL(to, window.location.origin).pathname === window.location.pathname;
      const rendered = same
        ? Promise.resolve()
        : new Promise((r) => {
            wait.current = r;
            setTimeout(r, 6000); // only if something goes wrong: the doorway stays shut until the page is there
          });
      navigate(to, { state });
      await rendered;
      const hash = new URL(to, window.location.origin).hash.slice(1);
      scroller.to(0, { immediate: true });
      window.scrollTo(0, 0);
      await nextFrame();
      if (hash) {
        scroller.to(hash, { immediate: true });
        await nextFrame();
      }
    },
    [navigate, scroller],
  );

  const focusMain = () => {
    const m = document.getElementById('main');
    if (m) {
      m.tabIndex = -1;
      m.focus({ preventScroll: true });
    }
  };

  const go = useCallback(
    async (to, { x, state } = {}) => {
      if (busy.current) return;
      if (calm() || !layer.current) {
        await swap(to, state);
        focusMain();
        return;
      }
      busy.current = true;
      const svg = layer.current,
        w = window.innerWidth,
        h = window.innerHeight,
        cx = x ?? w / 2,
        paths = [...svg.children];
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      svg.classList.add('is-on');
      await animate(620, (t) =>
        paths.forEach((p, i) =>
          p.setAttribute('d', archPath(easeInOut(Math.min(1, Math.max(0, t * 1.34 - i * 0.17))), cx, w, h)),
        ),
      );
      await swap(to, state);
      const mid = w / 2,
        full = `M-4 -4H${w + 4}V${h + 4}H-4Z`;
      await animate(820, (t) =>
        paths.forEach((p, i) =>
          p.setAttribute(
            'd',
            `${full}${archPath(easeOut(Math.min(1, Math.max(0, t * 1.36 - (2 - i) * 0.16))), mid, w, h)}`,
          ),
        ),
      );
      paths.forEach((p) => p.setAttribute('d', ''));
      svg.classList.remove('is-on');
      busy.current = false;
      focusMain();
    },
    [swap],
  );

  /** Walk through a photo: `door` is the element whose <img> becomes the next page's hero. */
  const stepInto = useCallback(
    async (to, door, view) => {
      const img = door?.querySelector('img');
      if (busy.current) return;
      if (calm() || !img) {
        go(to);
        return;
      }
      busy.current = true;
      const r = door.getBoundingClientRect(),
        w = window.innerWidth,
        h = window.innerHeight;
      const ghost = document.createElement('div');
      ghost.className = 'step-ghost';
      const pic = img.cloneNode();
      pic.removeAttribute('sizes');
      pic.removeAttribute('srcset');
      pic.removeAttribute('loading');
      pic.src = img.currentSrc || img.src;
      ghost.append(pic);
      document.body.append(ghost);
      await pic.decode?.().catch(() => {});
      view?.zoom(0.35, 5);
      const rad = parseFloat(getComputedStyle(door).getPropertyValue('--arch')) || 0;
      const place = (k) => {
        const l = r.left * (1 - k),
          t = r.top * (1 - k),
          rw = r.width + (w - r.width) * k,
          rh = r.height + (h - r.height) * k,
          c = (rw / 2) * rad * (1 - k) ** 1.6;
        ghost.style.clipPath = `inset(${t}px ${w - l - rw}px ${h - t - rh}px ${l}px round ${c}px ${c}px 0 0)`;
        // keep the photo framed exactly as it was in the window, then let it open out to the full screen
        const s0 = Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight),
          s1 = Math.max(w / img.naturalWidth, h / img.naturalHeight),
          s = s0 * 1.08 * (1 - k) + s1 * k;
        pic.style.width = `${img.naturalWidth * s}px`;
        pic.style.height = `${img.naturalHeight * s}px`;
        pic.style.transform = `translate(${l + rw / 2 - (img.naturalWidth * s) / 2}px, ${t + rh / 2 - (img.naturalHeight * s) / 2}px)`;
      };
      place(0);
      await animate(900, (t) => place(easeInOut(t)));
      await swap(to, { fromDoor: true });
      await new Promise((res) => {
        setTimeout(res, 120);
      });
      ghost.classList.add('is-gone');
      setTimeout(() => ghost.remove(), 700);
      busy.current = false;
      focusMain();
    },
    [go, swap],
  );

  const api = useMemo(() => ({ go, stepInto }), [go, stepInto]);
  return (
    <Ctx.Provider value={api}>
      {children}
      <svg ref={layer} className="threshold" aria-hidden="true" preserveAspectRatio="none">
        {PAINTS.map((c) => (
          <path key={c} fill={c} fillRule="evenodd" />
        ))}
      </svg>
    </Ctx.Provider>
  );
}

const plain = (e) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/** A normal link (real href, works without JavaScript) that walks through the doorway when clicked. */
export const TLink = forwardRef(function TLink({ to, state, onClick, door, children, ...rest }, ref) {
  const href = useHref(to);
  const { go, stepInto } = useThreshold();
  const { pathname } = useLocation();
  const scroller = useScroller();
  return (
    <a
      ref={ref}
      href={href}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || !plain(e)) return;
        e.preventDefault();
        const [path, hash] = to.split('#');
        if ((path || pathname) === pathname) {
          scroller.to(hash || 0);
          return;
        }
        const el = door?.(e);
        if (el) stepInto(to, el.node, el.view);
        else go(to, { x: e.clientX || undefined, state });
      }}
      {...rest}
    >
      {children}
    </a>
  );
});
