import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { TLink } from './Threshold';
import { DoorLink } from './Button';
import { Chat, Mail, Mark, Phone } from './icons';
import { prettyPhone, studio, telHref } from '../data/site';
import { useScroller } from '../lib/scroll';

const links = [
  { to: '/projects', label: 'Work' },
  { to: '/services', label: 'Services' },
  { to: '/#process', label: 'Process' },
  { to: '/#studio', label: 'Studio' },
  { to: '/#questions', label: 'Questions' },
];

export default function Header() {
  const { pathname } = useLocation();
  const ref = useRef(null);
  const menuRef = useRef(null);
  const burger = useRef(null);
  const [open, setOpen] = useState(false);
  const [shownFor, setShownFor] = useState(pathname);
  const scroller = useScroller();
  if (shownFor !== pathname) {
    setShownFor(pathname);
    setOpen(false);
  }

  // Take the colour of whatever section is behind the bar.
  useEffect(() => {
    const el = ref.current;
    let under = document.querySelector('main [data-tone]');
    const wear = () => {
      if (!under) return;
      el.dataset.tone = under.dataset.tone;
      el.style.setProperty('--hd', under.dataset.ground ?? '');
    };
    wear();
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            under = e.target;
            wear();
          }
        }),
      { rootMargin: '-38px 0px -92% 0px' },
    );
    const mo = new MutationObserver(wear); // sections can change colour while you are in them
    mo.observe(document.getElementById('main'), {
      subtree: true,
      attributes: true,
      attributeFilter: ['data-tone', 'data-ground'],
    });
    const t = setTimeout(
      () => document.querySelectorAll('main [data-tone], footer[data-tone]').forEach((n) => io.observe(n)),
      60,
    );
    return () => {
      clearTimeout(t);
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname]);

  // Step aside while reading down, come back when scrolling up.
  useEffect(() => {
    let last = window.scrollY;
    const on = () => {
      const y = window.scrollY,
        el = ref.current;
      if (!el) return;
      el.classList.toggle('is-top', y < 24);
      if (Math.abs(y - last) > 6) {
        el.classList.toggle('is-away', y > last && y > 260);
        last = y;
      }
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    scroller.lock(true);
    const node = menuRef.current,
      back = burger.current;
    const first = node?.querySelector('a');
    const t = setTimeout(() => first?.focus({ preventScroll: true }), 350);
    const key = (e) => {
      if (e.key === 'Escape') setOpen(false);
      if (e.key !== 'Tab') return;
      const items = [back, ...node.querySelectorAll('a, button')];
      const i = items.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) {
        e.preventDefault();
        items.at(-1).focus();
      } else if (!e.shiftKey && i === items.length - 1) {
        e.preventDefault();
        items[0].focus();
      }
    };
    window.addEventListener('keydown', key);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', key);
      scroller.lock(false);
      if (node?.contains(document.activeElement)) back?.focus({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- scroller is a stable set of helpers
  }, [open]);

  return (
    <>
      <header ref={ref} className={`hd is-top${open ? ' is-open' : ''}`} data-tone="light">
        <TLink to="/" className="hd-logo" aria-label="Anvee Interiors, home" onClick={() => setOpen(false)}>
          <Mark size={25} />
          <span className="hd-word">
            Anvee <span>Interiors</span>
          </span>
        </TLink>
        <nav className="hd-nav" aria-label="Main">
          {links.map((l) => (
            <TLink key={l.to} to={l.to} aria-current={pathname.startsWith(l.to) ? 'page' : undefined}>
              {l.label}
            </TLink>
          ))}
        </nav>
        {pathname === '/consultation' ? (
          <a className="hd-tel" href={telHref(studio.phone)}>
            <Phone size={18} />
            <span>{prettyPhone(studio.phone)}</span>
          </a>
        ) : (
          <DoorLink to="/consultation" tone="auto" className="hd-cta">
            Book a consultation
          </DoorLink>
        )}
        <button
          ref={burger}
          type="button"
          className="hd-burger"
          aria-expanded={open}
          aria-controls="menu"
          onClick={() => setOpen((o) => !o)}
        >
          <span className="hd-burger-text">{open ? 'Close' : 'Menu'}</span>
          <span className="hd-burger-ico" aria-hidden="true">
            <i />
            <i />
          </span>
        </button>
      </header>

      <div id="menu" ref={menuRef} className={`mn${open ? ' is-open' : ''}`} inert={!open} data-lenis-prevent>
        <div className="mn-room">
          <nav className="mn-links" aria-label="Menu">
            {[{ to: '/', label: 'Home' }, ...links].map((l, i) => (
              <TLink key={l.to} to={l.to} style={{ '--i': i }} onClick={() => setOpen(false)}>
                {l.label}
              </TLink>
            ))}
          </nav>
          <div className="mn-foot">
            <DoorLink to="/consultation" tone="kesar" onClick={() => setOpen(false)}>
              Book a consultation
            </DoorLink>
            <div className="mn-contact">
              <a href={telHref(studio.phone)}>
                <Phone size={18} />
                {prettyPhone(studio.phone)}
              </a>
              <a href={studio.whatsapp} target="_blank" rel="noopener noreferrer">
                <Chat size={18} />
                WhatsApp
              </a>
              <a href={`mailto:${studio.email}`}>
                <Mail size={18} />
                {studio.email}
              </a>
            </div>
          </div>
        </div>
        <span className="mn-leaf mn-leaf--l" aria-hidden="true">
          <b />
        </span>
        <span className="mn-leaf mn-leaf--r" aria-hidden="true">
          <b />
        </span>
      </div>
    </>
  );
}
