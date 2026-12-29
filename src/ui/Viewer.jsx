import { useCallback, useEffect, useRef, useState } from 'react';
import Doorway from './Doorway';
import { ArrowLeft, ArrowRight, Close } from './icons';
import { useScroller } from '../lib/scroll';
import { calm, clamp } from '../lib/ticker';

const EASE = 'cubic-bezier(.22,.9,.24,1)';

/**
 * Full-screen photo viewer. Opens out of the photo you pressed. Arrows, keyboard and swipe move through the
 * project; pinch, double tap or double click looks closer.
 */
export default function Viewer({ images, title, start, from, onClose }) {
  const dialog = useRef(null),
    stage = useRef(null),
    sheet = useRef(null);
  const zoom = useRef({ s: 1, x: 0, y: 0 });
  const hand = useRef({ fingers: new Map(), start: null, spread: 0, lastTap: 0, moved: false });
  const [i, setI] = useState(start);
  const scroller = useScroller();
  const im = images[i],
    ratio = im.width / im.height;

  const paint = (smooth) => {
    const { s, x, y } = zoom.current,
      el = sheet.current;
    el.style.transition = smooth ? `transform .35s ${EASE}` : 'none';
    el.style.transform = s === 1 ? '' : `translate(${x}px, ${y}px) scale(${s})`;
    el.classList.toggle('is-close', s > 1.02);
  };
  /** Scale around a point on the screen, without letting the photo leave its frame. */
  const zoomTo = (s, cx, cy, dx = 0, dy = 0) => {
    const z = zoom.current,
      r = stage.current.getBoundingClientRect(),
      to = clamp(s, 1, 4),
      k = to / z.s;
    z.x = clamp(cx - r.left - (cx - r.left - z.x) * k + dx, r.width * (1 - to), 0);
    z.y = clamp(cy - r.top - (cy - r.top - z.y) * k + dy, r.height * (1 - to), 0);
    z.s = to;
  };

  const go = useCallback(
    (d) => {
      zoom.current = { s: 1, x: 0, y: 0 };
      paint(false);
      setI((n) => (n + d + images.length) % images.length);
      if (!calm())
        stage.current?.animate(
          [
            { opacity: 0, transform: `translateX(${d * 60}px)` },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 420, easing: EASE },
        );
    },
    [images.length],
  );

  useEffect(() => {
    const d = dialog.current;
    if (!d.open) d.showModal();
    scroller.lock(true);
    const a = from?.getBoundingClientRect(),
      b = stage.current.getBoundingClientRect();
    if (a && !calm())
      stage.current.animate(
        [
          {
            transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width}, ${a.height / b.height})`,
          },
          { transform: 'none' },
        ],
        { duration: 560, easing: 'cubic-bezier(.3,.7,.1,1)' },
      );
    return () => {
      scroller.lock(false);
      from?.focus({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- open once
  }, []);

  const spreadOf = (f) => {
    const [a, b] = [...f.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  const down = (e) => {
    if (e.target.closest('.vw-bar')) return;
    const h = hand.current;
    h.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (h.fingers.size === 1) {
      h.start = { x: e.clientX, y: e.clientY };
      h.moved = false;
    }
    if (h.fingers.size === 2) h.spread = spreadOf(h.fingers);
  };
  const move = (e) => {
    const h = hand.current,
      f = h.fingers.get(e.pointerId);
    if (!f) return;
    const dx = e.clientX - f.x,
      dy = e.clientY - f.y;
    h.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (Math.hypot(e.clientX - h.start.x, e.clientY - h.start.y) > 8) h.moved = true;
    if (h.fingers.size === 2) {
      const now = spreadOf(h.fingers);
      zoomTo((zoom.current.s * now.d) / h.spread.d, now.x, now.y, now.x - h.spread.x, now.y - h.spread.y);
      h.spread = now;
      h.start = null;
      paint(false);
    } else if (zoom.current.s > 1) {
      zoomTo(zoom.current.s, e.clientX, e.clientY, dx, dy);
      paint(false);
    }
    h.start ??= { x: e.clientX, y: e.clientY, pinched: true };
  };
  const up = (e) => {
    const h = hand.current;
    if (!h.fingers.delete(e.pointerId) || h.fingers.size) return;
    const s = h.start,
      far = s ? { x: e.clientX - s.x, y: e.clientY - s.y } : { x: 0, y: 0 };
    if (zoom.current.s < 1.05 && zoom.current.s !== 1) {
      zoom.current = { s: 1, x: 0, y: 0 };
      paint(true);
    }
    if (h.moved) {
      if (zoom.current.s === 1 && !s?.pinched && e.pointerType !== 'mouse')
        if (Math.abs(far.x) > 48 && Math.abs(far.x) > Math.abs(far.y) * 1.4) go(far.x < 0 ? 1 : -1);
      return;
    }
    if (!stage.current.contains(e.target)) return;
    const now = performance.now();
    if (now - h.lastTap < 320) {
      zoomTo(zoom.current.s > 1 ? 1 : 2.5, e.clientX, e.clientY);
      paint(true);
      h.lastTap = 0;
    } else h.lastTap = now;
  };

  return (
    <dialog
      ref={dialog}
      className="vw"
      aria-label={`${title}, photographs`}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget && !hand.current.moved) dialog.current.close();
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1);
        if (e.key === 'ArrowLeft') go(-1);
      }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <div className="vw-stage" ref={stage} style={{ '--ratio': ratio }}>
        <div className="vw-zoom" ref={sheet}>
          <Doorway
            key={im.src}
            src={im.src}
            alt={im.caption}
            arch={0}
            thick={0}
            amp={0.03}
            over={1.03}
            priority
            sizes="96vw"
          />
        </div>
      </div>
      <div className="vw-bar">
        <p aria-live="polite">
          <strong>{im.caption}</strong>
          <span>
            {i + 1} of {images.length}
          </span>
        </p>
        <div>
          <button type="button" onClick={() => go(-1)} aria-label="Previous photo">
            <ArrowLeft size={22} />
          </button>
          <button type="button" onClick={() => go(1)} aria-label="Next photo">
            <ArrowRight size={22} />
          </button>
          <button type="button" onClick={() => dialog.current.close()} aria-label="Close">
            <Close size={22} />
          </button>
        </div>
      </div>
    </dialog>
  );
}
