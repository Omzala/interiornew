import { useCallback, useEffect, useRef, useState } from 'react';
import Doorway from './Doorway';
import { ArrowLeft, ArrowRight, Close } from './icons';
import { useScroller } from '../lib/scroll';
import { calm } from '../lib/ticker';

/** Full-screen photo viewer. Opens out of the photo you pressed; arrows, keyboard and swipe move through the project. */
export default function Viewer({ images, title, start, from, onClose }) {
  const dialog = useRef(null),
    stage = useRef(null),
    touch = useRef(null);
  const [i, setI] = useState(start);
  const scroller = useScroller();
  const im = images[i],
    ratio = im.width / im.height;

  const go = useCallback(
    (d) => {
      setI((n) => (n + d + images.length) % images.length);
      if (!calm())
        stage.current?.animate(
          [
            { opacity: 0, transform: `translateX(${d * 60}px)` },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 420, easing: 'cubic-bezier(.22,.9,.24,1)' },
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

  return (
    <dialog
      ref={dialog}
      className="vw"
      aria-label={`${title}, photographs`}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) dialog.current.close();
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1);
        if (e.key === 'ArrowLeft') go(-1);
      }}
      onPointerDown={(e) => {
        if (e.pointerType !== 'mouse') touch.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        const t = touch.current;
        touch.current = null;
        if (!t) return;
        const dx = e.clientX - t.x;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(e.clientY - t.y) * 1.4) go(dx < 0 ? 1 : -1);
      }}
    >
      <div className="vw-stage" ref={stage} style={{ '--ratio': ratio }}>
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
