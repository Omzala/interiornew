import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { DoorLink } from './Button';
import { Chat, Phone } from './icons';
import { studio, telHref } from '../data/site';

const FIELD = 'input, textarea, select, [contenteditable="true"]';
const OWN = 'main a[href="/consultation"], main form, footer a[href="/consultation"]';

/** Phone-only quick actions. Steps aside for the keyboard and whenever the page's own booking button is on screen. */
export default function MobileDock() {
  const { pathname } = useLocation();
  const [typing, setTyping] = useState(false);
  const [doubled, setDoubled] = useState(true);
  const off = pathname === '/consultation';
  useEffect(() => {
    const inn = (e) => setTyping(Boolean(e.target.matches?.(FIELD)));
    const out = (e) => {
      if (!e.relatedTarget?.matches?.(FIELD)) setTyping(false);
    };
    document.addEventListener('focusin', inn);
    document.addEventListener('focusout', out);
    return () => {
      document.removeEventListener('focusin', inn);
      document.removeEventListener('focusout', out);
    };
  }, []);
  useEffect(() => {
    const seen = new Set();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
      setDoubled(seen.size > 0);
    });
    const t = setTimeout(() => {
      // inside the 3D house the room cards come and go, and the walk itself decides when this bar shows
      const walking = document.documentElement.classList.contains('house-on');
      const own = [...document.querySelectorAll(OWN)].filter((n) => !(walking && n.closest('[data-stop]')));
      own.forEach((n) => io.observe(n));
      if (!own.length) setDoubled(false);
    }, 60);
    return () => {
      clearTimeout(t);
      io.disconnect();
    };
  }, [pathname]);
  if (off) return null;
  return (
    <div className={`dock${typing || doubled ? ' is-away' : ''}`} role="group" aria-label="Quick contact">
      <DoorLink to="/consultation">Book a consultation</DoorLink>
      <a href={studio.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp">
        <Chat size={20} />
      </a>
      <a href={telHref(studio.phone)} aria-label="Call the studio">
        <Phone size={20} />
      </a>
    </div>
  );
}
