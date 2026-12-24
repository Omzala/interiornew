import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { DoorLink } from './Button';
import { Chat, Phone } from './icons';
import { studio, telHref } from '../data/site';

const FIELD = 'input, textarea, select, [contenteditable="true"]';

/** Phone-only quick actions. Steps aside for the keyboard and wherever a page has its own bottom controls. */
export default function MobileDock() {
  const { pathname } = useLocation();
  const [typing, setTyping] = useState(false);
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
  if (off) return null;
  return (
    <div className={`dock${typing ? ' is-away' : ''}`} role="group" aria-label="Quick contact">
      <DoorLink to="/consultation" tone="kesar">
        Book a consultation
      </DoorLink>
      <a href={studio.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp">
        <Chat size={20} />
      </a>
      <a href={telHref(studio.phone)} aria-label="Call the studio">
        <Phone size={20} />
      </a>
    </div>
  );
}
